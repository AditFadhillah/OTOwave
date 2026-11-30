# OTOwave

OTOwave is an offline audio player for Android. It plays audio files stored on the device, keeps a play queue and playlists, and remembers where you left off in each track. There is no account, no network access, and no streaming.

## Features

- Import local audio files from the device.
- Play queue with "+" to add tracks, and tapping a track plays only that track.
- Playlists. Playing a playlist replaces the queue. A track can belong to several playlists.
- Repeat playlist, playback speed, and a sleep timer.
- Resume position saved per track.
- Lock screen and notification controls.

## Tech stack

| Area | Tool |
| --- | --- |
| Framework | React Native 0.88 (CLI, not Expo), React 19, TypeScript |
| Navigation | React Navigation (bottom tabs and native stack) |
| State | Zustand |
| Persistence | react-native-mmkv |
| Audio playback | react-native-track-player 4 (patched for the new architecture) |
| File import | @react-native-documents/picker |
| UI | react-native-reanimated, react-native-gesture-handler, react-native-svg, react-native-safe-area-context, @react-native-community/slider |
| Tooling | ESLint, Prettier, Jest, patch-package |

## Architecture

```
 +-------------------------------+
 |  Screens and components       |   Home, Library, Playlists, FullPlayer,
 |  (src/screens, src/components)|   PlaylistDetail, EditItem, MiniPlayer, QueuePanel
 +---------------+---------------+
                 | read state, call actions
 +---------------v---------------+
 |  Zustand stores (src/store)   |   library, player, queue, playlists, user library
 +---------------+---------------+
                 | persisted via
 +---------------v---------------+
 |  MMKV (src/storage/mmkv.ts)   |
 +-------------------------------+

 +-------------------------------+
 |  playerController.ts          |   Single place for play, queue and playlist decisions
 +---------------+---------------+
                 | calls
 +---------------v---------------+
 |  react-native-track-player    |   Native player; holds only the track that is playing
 +---------------+---------------+
                 | events (remote controls, queue ended)
 +---------------v---------------+
 |  PlaybackService.ts           |   Lock screen and notification handlers,
 |                               |   PlaybackQueueEnded hands off to the JS queue
 +-------------------------------+
```

Key points:

- The queue lives in JavaScript and is persisted in MMKV. The native player only loads one track at a time. When it finishes, `PlaybackQueueEnded` starts the next queued track.
- `playerController.ts` owns all playback and queue decisions, so screens do not call the player directly.
- `App.tsx` waits for `setupPlayer()` before mounting the navigator and the playback monitors.

## Project structure

```
src/
  components/   Shared UI (mini player, full controls, queue panel, track rows, icons)
  hooks/        Position saving and sleep timer
  navigation/   Tab and stack navigators
  screens/      Home, Library, Playlists, playlist detail, full player, edit audio
  services/     Playback controller, track player service, local file import
  store/        Zustand stores
  storage/      MMKV instance
  types/        Shared audio types
  utils/        Helpers
patches/        patch-package fix for react-native-track-player
android/        Native Android project
```

## Getting started

Requirements: Node 22.11 or newer, JDK 21, and the Android SDK. See [SETUP.md](SETUP.md) for the full environment setup.

```powershell
npm install
npm start            # Metro bundler
npm run android      # Debug build on a connected device or emulator
```

Keep Metro running while using the debug build. If the device loses its USB connection, reconnect it and run `adb reverse tcp:8081 tcp:8081`.

## Building a release APK

The release build bundles the JavaScript into the APK, so it runs without Metro or a USB cable.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android
.\gradlew.bat assembleRelease
```

The APK is written to `android\app\build\outputs\apk\release\app-release.apk`. It is signed with the debug key, which is fine for sideloading.

On Windows, `android/app/build.gradle` sets `externalNativeBuild.cmake.buildStagingDirectory` to a short path. This avoids the 260-character path limit that breaks the CMake build for react-native-gesture-handler. Do not remove it.

To install on a phone, use the full path to adb, since `adb` is not on PATH by default:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s <device-serial> install -r path\to\app-release.apk
```

Find the serial with `adb devices`. Use `-r` to keep the app data when updating.

## Build architectures

`reactNativeArchitectures` in `android/gradle.properties` sets which CPU types the APK includes. The default covers all four ABIs (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`), so the APK runs on phones and on emulators. Building for `arm64-v8a` only makes a smaller APK, but the Gradle cache makes the all-ABI build fast after the first build.
