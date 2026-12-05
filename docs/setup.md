# Switch KPI Desktop Setup

Download the app from [GitHub Releases](https://github.com/pcces/Switch-KPI/releases/latest).

- **Windows x64:** Run the versioned `.exe` installer, then launch **Switch KPI**. For the portable ZIP, extract it and open **Switch KPI.exe**.
- **macOS:** Open the DMG for your processor and drag **Switch KPI** to Applications. Choose **arm64** for Apple Silicon or **x64** for Intel. These builds are not Developer ID signed or notarised.

Choose **Blackmagic ATEM** or **Ross Carbonite** at startup. To switch systems,
finish the recording, quit Switch KPI, and reopen it. Both modes keep their
own show archives.

## Blackmagic ATEM

1. Connect the computer to a network that can reach the ATEM.
2. Choose **Blackmagic ATEM** at startup. Enter the switcher's IPv4 address in **ATEM IP** and click **Apply**.
3. Confirm **ATEM connected** and check the Program and Preview names against the panel. Click **Start** to begin recording.

![Switch KPI ATEM setup showing the IP field and Apply button](atem-dashboard.png)

The screenshot uses a local example. Enter your ATEM's own address.

## Ross Carbonite

1. Note the Switch KPI computer's IPv4 address **on the switcher network**. Choose **Ross Carbonite** when launching Switch KPI.
2. In Ross DashBoard, open **Carbonite → Configuration → Devices → Add Device**. Use a free slot so existing tally destinations keep working.
3. Set **Type** to **TSL UMD**, **Driver** to **TSL 5**, **Transport** to **UDP**, **Port** to **4492** and **IP Address** to the Switch KPI computer. Use a descriptive name such as **Switch KPI**.
4. Set **Show Bus Name** and **Show UMD ID** to **On**, **TSL Header** to **Off**, and **TSL Offset** to **0**. Save and verify the new entry is enabled.
5. Allow inbound UDP **4492** on the receiver's production network if its firewall requires a rule. Check **Ross Program received** and compare both source labels with the panel before recording.

![Carbonite TSL 5 UDP configuration checklist](carbonite-tsl.svg)

![Switch KPI in Ross mode showing Program and Preview from a demo feed](ross-dashboard.png)

The default TSL display IDs are **5000** for P/P Background (Program) and
**5001** for P/P Preset (Preview). Check your exact frame and operating mode
against [Ross's TSL mapping tables](https://help.rossvideo.com/carbonite-device-db/Topics/Devices/UMD/TSL.html).
For non-default mappings, set `ROSS_TSL_DISPLAY` and `ROSS_TSL_PREVIEW_DISPLAY`
in the app's launch environment. You can also set `ROSS_TSL_PORT` or restrict
the feed to the frame's IPv4 address with `ROSS_TSL_SENDER`.

Ross takes appear as **Other** because this TSL feed supplies source changes
without transition types. During a running show, Dennis Mode fires on the
fourth distinct Preview change in a row. A Program take resets the streak.

## Display and Reports

Click **Open Display** for the wallboard. On another device on the same trusted
production network, open `http://<Switch-KPI-computer-IP>:3000/display`.
The browser also uses TCP port **3001** for live updates and reports.
Stop the recording to archive the show and open its report.
