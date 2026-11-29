# OTOwave Test Session Setup

How to start a testing session on the Windows machine using the `Pixel_10` Android emulator.

Commands are written for **PowerShell** (`PS C:\...>`). Open PowerShell in the project folder. For cmd, use the `%VAR%` form shown in step 2.

## Prerequisites

- Node.js 22.11 or newer (`node -v`)
- JDK 21 (`java -version`)
- Android SDK at `%LOCALAPPDATA%\Android\Sdk`, with the emulator and platform-tools installed
- AVD named `Pixel_10` (check with `& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -list-avds`)

## 1. Install dependencies (first time, or after `package.json` changes)

```powershell
npm install
```

`postinstall` runs `patch-package`, which applies `patches/react-native-track-player+4.1.2.patch`. Check that the patch applied without errors.

## 2. Boot the emulator with a fresh start

Use `-no-snapshot-load`. Without it, the emulator restores an old save state and may show a previous app instead of the current build.

PowerShell:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd Pixel_10 -no-snapshot-load
```

Command Prompt (cmd.exe):

```bat
"%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe" -avd Pixel_10 -no-snapshot-load
```

Running the PowerShell line in cmd gives `& was unexpected at this time.` Check your prompt: `PS C:\...>` is PowerShell and `C:\...>` is cmd.

Wait until the home screen appears. The "device offline" messages during boot are normal.

## 3. Start Metro (terminal 1)

Keep this terminal open. Closing it stops the dev server.

```powershell
npx react-native start --port 8081
```

Wait for `Dev server ready`.

## 4. Build and run on the emulator (terminal 2)

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npx react-native run-android --no-packager
```

`--no-packager` tells the CLI to use the Metro server from step 3. If you skip step 3, remove this flag and let the CLI start Metro.

## 5. Connect the emulator to Metro

If the app shows "Unable to load script", forward the Metro port:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8081 tcp:8081
```

Then reload the app (press `R` twice in the emulator, or use the Dev Menu).

## 6. Verify

- `npm run lint` and `npx tsc --noEmit` pass.
- The app opens on the TrackPlayer test screen.
- Load and play, Play, Pause, Stop, and Seek +15s work, and the State line updates.

## Stopping a session

1. Stop Metro with `Ctrl+C` in terminal 1.
2. Close the emulator window, or stop it from the command line.
3. Check that port 8081 is free:

```powershell
Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| Emulator restores an old app or save state | Restart it with `-no-snapshot-load` |
| `run-android` asks about port 8081 being busy | Metro is already running. Use `--no-packager`, or stop the old process |
| "Unable to load script" | Run `adb reverse tcp:8081 tcp:8081` |
| Gradle cannot find the SDK | Set `ANDROID_HOME` in the same terminal before running Gradle |
| RNTP crash on launch | Run `npm install` again so `patch-package` reapplies the patch |
