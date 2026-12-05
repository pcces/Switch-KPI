import { app, BrowserWindow, dialog, shell } from "electron";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const DASHBOARD_URL = "http://127.0.0.1:3000";
let monitorStack = null;
let mainWindow = null;
let ownsMonitorStack = false;
let quitting = false;

const healthCheck = async () => {
  try {
    const response = await fetch("http://127.0.0.1:3001/state", {
      signal: AbortSignal.timeout(900),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return false;
  }
};

// Pick the desk before we start listening. Saves a lap around the truck.
const chooseSwitcher = async () => {
  if (process.env.SWITCH_KPI_ROSS === "1") return "ross";
  const preference = resolve(app.getPath("userData"), "switcher-mode.txt");
  const previous = existsSync(preference) ? readFileSync(preference, "utf8") : "atem";
  const { response } = await dialog.showMessageBox({
    type: "question",
    title: "Switch KPI Setup",
    message: "Which switcher are you monitoring?",
    detail: "ATEM uses the switcher IP. Carbonite receives TSL 5 UDP on port 4492.",
    buttons: ["Blackmagic ATEM", "Ross Carbonite", "Quit"],
    defaultId: previous === "ross" ? 1 : 0,
    cancelId: 2,
  });
  if (response === 2) return null;
  const mode = response === 1 ? "ross" : "atem";
  mkdirSync(app.getPath("userData"), { recursive: true });
  writeFileSync(preference, mode);
  return mode;
};

const waitForDashboard = async (attempts = 80) => {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(DASHBOARD_URL, {
        signal: AbortSignal.timeout(900),
      });
      if (response.ok) return;
    } catch {
      // The local services are still starting.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
  }
  throw new Error("Switch KPI did not finish starting.");
};

const startMonitorStack = async (mode) => {
  // A leftover receiver is no place to quietly swap switchers mid-show.
  const running = await healthCheck();
  if (running) {
    if ((running.switcher ?? "atem") !== mode) {
      throw new Error("A different switcher monitor is already running on port 3001. Close it before changing switcher.");
    }
    return;
  }

  const appRoot = app.getAppPath();
  const startScript = resolve(appRoot, "monitor/start.mjs");
  if (!existsSync(startScript)) {
    throw new Error(`The Switch KPI monitor is missing: ${startScript}`);
  }

  // Separate show archives keep the two desks out of each other's kit bags.
  const dataDir = resolve(app.getPath("userData"), mode === "ross" ? "ross-data" : "data");
  mkdirSync(dataDir, { recursive: true });
  monitorStack = spawn(process.execPath, [startScript], {
    cwd: appRoot,
    stdio: "inherit",
    detached: process.platform !== "win32",
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      SWITCH_KPI_DESKTOP: "1",
      SWITCH_KPI_ROSS: mode === "ross" ? "1" : "0",
      SWITCH_KPI_DATA_DIR: dataDir,
    },
  });
  ownsMonitorStack = true;
  monitorStack.once("exit", (code) => {
    if (code && !quitting) {
      dialog.showErrorBox(
        "Switch KPI stopped",
        `The local monitor stopped unexpectedly (code ${code}).`,
      );
    }
  });
};

const stopMonitorStack = () => {
  if (!ownsMonitorStack || !monitorStack || monitorStack.killed) return;
  if (process.platform === "win32") {
    // Windows does not send POSIX signals down the process tree. Pack up the whole crew.
    spawnSync("taskkill.exe", ["/PID", String(monitorStack.pid), "/T", "/F"], { windowsHide: true });
  } else {
    try {
      process.kill(-monitorStack.pid, "SIGTERM");
    } catch {
      monitorStack.kill("SIGTERM");
    }
  }
};

const createWindow = async () => {
  const appRoot = app.getAppPath();
  const icon = resolve(appRoot, "build/icon.png");
  mainWindow = new BrowserWindow({
    width: 1540,
    height: 940,
    minWidth: 1080,
    minHeight: 680,
    backgroundColor: "#0b0d0f",
    show: false,
    title: "Switch KPI",
    ...(existsSync(icon) ? { icon } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(DASHBOARD_URL)) return { action: "allow" };
    void shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.once("ready-to-show", () => mainWindow?.show());
  await mainWindow.loadURL(DASHBOARD_URL);
};

app.whenReady().then(async () => {
  try {
    const mode = await chooseSwitcher();
    if (!mode) {
      app.quit();
      return;
    }
    await startMonitorStack(mode);
    await waitForDashboard();
    await createWindow();
  } catch (error) {
    dialog.showErrorBox(
      "Switch KPI could not start",
      error instanceof Error ? error.message : String(error),
    );
    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on("before-quit", () => {
  quitting = true;
  stopMonitorStack();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
