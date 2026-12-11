# Android Development and Installation Setup

Use this guide to make changes to OTOwave, run the app on an Android emulator or phone, and install a standalone APK. Commands are for **PowerShell** and should be run from the repository root unless noted.

## Prerequisites

- Node.js 22.11 or newer (`node -v`)
- JDK 21 (`java -version`)
- Android SDK installed at `$env:LOCALAPPDATA\Android\Sdk`, including Android platform-tools and an Android platform
- An Android emulator, or a phone with Developer options and USB debugging enabled

Set the Android SDK path in each PowerShell terminal used for Android commands:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path += ";$env:ANDROID_HOME\platform-tools"
```

Check that Android Debug Bridge can see the target:

```powershell
adb devices
```

For a phone, accept the USB debugging prompt on the device. Its status should show as `device`, not `unauthorized` or `offline`. If more than one device is listed, use the target's serial in the install command below.

## First-time setup

Install dependencies from the repository root:

```powershell
npm install
```

The `postinstall` script runs `patch-package` to apply the React Native Track Player patch in `patches/`. Resolve any patch errors before building.

## Run a development build on Android

1. Connect the phone over USB or start an Android emulator.
2. In terminal 1, start Metro from the repository root and keep it open:

   ```powershell
   npm start -- --port 8081
   ```

3. In terminal 2, set `ANDROID_HOME` as shown above. For a USB-connected phone, forward Metro's port:

   ```powershell
   adb reverse tcp:8081 tcp:8081
   ```

   This is also safe to run for an emulator.

4. Build and install the debug app:

   ```powershell
   npx react-native run-android --no-packager
   ```

   This uses the already-running Metro server. If multiple Android targets are connected, set `$deviceSerial` to the intended serial shown by `adb devices` and specify the device:

   ```powershell
   $deviceSerial = "3B15CW002WB00000"
   npx react-native run-android --no-packager --deviceId $deviceSerial
   ```
   cd C:\Users\fadhi\PROJECTS\OTOwave
   $deviceSerial = "3B15CW002WB00000"
   adb -s $deviceSerial reverse tcp:8081 tcp:8081
   npx react-native run-android --no-packager --device $deviceSerial

   $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
   $env:Path += ";$env:ANDROID_HOME\platform-tools"
   .\gradlew.bat assembleRelease

   .\gradlew.bat --stop

   $deviceSerial = "3B15CW002WB00000"
   adb -s $deviceSerial install -r .\app\build\outputs\apk\release\app-release.apk
   

5. Open OTOwave on the device. Keep Metro running while using this debug build. JavaScript and TypeScript changes can usually be previewed with Fast Refresh; native Android or native-dependency changes require another build/install with `run-android`.

To start an emulator named `Pixel_10` with a clean boot:

```powershell
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd Pixel_10 -no-snapshot-load
```

## Build and install a standalone APK

Use this when the app should run without Metro, such as a quick install test. From the repository root:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
.\android\gradlew.bat assembleRelease
```

The APK is created at `android\app\build\outputs\apk\release\app-release.apk`. Install or update it on a connected device by setting `$deviceSerial` to the target serial shown by `adb devices`:

```powershell
$deviceSerial = "YOUR_DEVICE_SERIAL"
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s $deviceSerial install -r .\android\app\build\outputs\apk\release\app-release.apk
```

This project signs the release APK with the debug key for local sideloading. It is not a production or Play Store signing configuration.

## Validate changes

Run the checks from the repository root:

```powershell
npm run lint
npx tsc --noEmit
npm test -- --runInBand
```

Then launch the app on the target device and verify the screen or behavior changed by the implementation. For audio changes, also verify importing a local file and basic playback controls.

## Stop the development session

1. Stop Metro with `Ctrl+C` in its terminal.
2. Close the emulator if you no longer need it, or unplug the phone.
3. To stop this project's Gradle daemons after builds are finished:

   ```powershell
   .\android\gradlew.bat --stop
   ```

   This does not uninstall Java or necessarily stop other OpenJDK processes, such as VS Code's Gradle server or daemons started with other Gradle versions.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `adb devices` shows `unauthorized` | Unlock the phone and accept its USB debugging prompt. |
| Device is `offline` | Reconnect the USB cable or restart the emulator, then check `adb devices` again. |
| Metro port 8081 is busy | Reuse the running Metro server or stop it before starting another one. |
| App says it cannot load the JavaScript bundle | Start Metro and run `adb reverse tcp:8081 tcp:8081` for the target device. |
| Gradle cannot find the Android SDK | Set `ANDROID_HOME` in the same terminal before running the build. |
| React Native Track Player fails after dependency changes | Run `npm install` and confirm `patch-package` applied the patch successfully. |
| Windows CMake build fails with a path-too-long error | Keep the short CMake staging directory configured in `android\app\build.gradle`. |
