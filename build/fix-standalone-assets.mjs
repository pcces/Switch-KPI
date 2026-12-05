import { readFileSync, writeFileSync } from "node:fs";

const cacheFile = new URL(
  "../dist/standalone/node_modules/vinext/dist/server/static-file-cache.js",
  import.meta.url,
);
const source = readFileSync(cacheFile, "utf8");
const original = "relativePath: path.relative(base, batch[j]),";
const fixed = "relativePath: path.relative(base, batch[j]).split(path.sep).join('/'),";

if (!source.includes(fixed)) {
  if (!source.includes(original)) {
    throw new Error("Vinext static-file cache changed; review the Windows asset fix.");
  }
  writeFileSync(cacheFile, source.replace(original, fixed));
}
