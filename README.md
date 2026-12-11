# OTOwave

OTOwave is an offline audio player for Android. It plays audio files stored on the device, keeps a play queue and playlists, and remembers where you left off in each track. There is no account, no network access, and no streaming.

## App screenshots

| Home | Library | Now playing |
| :---: | :---: | :---: |
| <img src="images/homepage.png" alt="Home screen showing recently played audio" width="240"> | <img src="images/librarypage.png" alt="Library screen with local audio and category filters" width="240"> | <img src="images/playerpage.png" alt="Now playing screen with playback controls and sleep timer" width="240"> |
| Continue listening to recently played audio. | Browse indexed audio from your device. | Control playback, speed, repeat, and the sleep timer. |

| Queue and playlists | Playlist |
| :---: | :---: |
| <img src="images/playlistpage.png" alt="Playlists screen with the playback queue expanded" width="240"> | <img src="images/example_playlist.png" alt="Playlist detail screen showing tracks and playback options" width="240"> |
| Create playlists and manage the queue. | Browse and play tracks in a playlist. |

## Features

- In Home options, use **Refresh phone audio** to scan Android's indexed shared audio after granting audio permission. Files are referenced without copying; existing private imports are linked only after a SHA-256 match and their private copies are retained. The scan reads audio to verify matches and may take time. Inaccessible or ambiguous files are reported without deleting library data.
- The category filter groups audio as music, podcasts, audiobooks, recordings, or notifications. New tracks use Android's detected type where available; unknown types default to Music. Existing saved categories are kept, and can be changed in Edit audio. Other categories remain visible under All types. Embedded artwork is displayed when available.
- The Library's top-right menu sorts by title, recent change or download, artist/author, or length. Unknown artists, lengths, and dates appear last in their respective sorts; older imports without a recorded date may have no date to sort by.
- Tap the search icon beside the Library filters to search track titles, artists, and albums within the selected category.
- In Library, hold a track to select it, tap more tracks, then choose **Category** or **Add to playlist**. Selections stay active across filters; **Select visible** selects all tracks in the current filter. Adding to a playlist keeps existing memberships and does not move or change the audio files.
- Tracks missing from a complete scan of a mounted storage volume are hidden, while their IDs, lyrics, and playlist memberships remain saved. Reappearing files can reconnect by fingerprint. Losing permission or encountering unreadable files does not remove entries.
- Home's **Library backup** options export or restore a JSON snapshot of track metadata, lyrics, and playlists. Refresh before export so files have verified fingerprints. The snapshot does not contain audio or artwork; keep the original files separately and refresh after restoring to reconnect them.
- Home's options menu can export and import Duvet by Bôa. Select the parent of the `OTOwave` folder for both actions. Export saves the audio under `OTOwave/Audio` and a dated JSON snapshot containing the track details, lyrics, and playlist memberships; import uses the newest snapshot and restores missing playlists with Duvet only. Other tracks and artwork are not backed up.
- Home shows up to six recently played tracks and playlists with artwork. Playlist cards use the first four tracks as a collage, with placeholders where artwork is unavailable. History begins recording after this feature is installed.
- Use a track's options menu to edit it or add it to the queue or playlists. Tapping a track in Home or Library plays it on its own; tapping one in a playlist starts playback from that track.
- Playlists display a collage of their first four track covers. Playing a playlist replaces the queue and shows the complete playlist in a collapsible panel above the player; tracks remain visible after playing. A track can belong to several playlists. Use the three-dot menu beside a playlist, or its options button in playlist details, to rename or delete it.
- Select a track to open Now Playing. Its options button lets you edit the track or manage its playlist memberships.
- Open Lyrics in Now Playing to read, add, or edit manually entered lyrics. Lyrics are stored on the device per track and are removed when the track is removed from the library.
- Repeat playlist, playback speed, and a sleep timer accessible from the **Sleep** button in Now Playing.
- Podcasts and audiobooks resume from their saved position. Music starts from the beginning when selected; pausing and resuming the current song keeps its position.
- Set an optional start time in Edit audio; it applies the next time a track starts without changing the original file. Podcasts and audiobooks resume later saved positions when available.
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

```mermaid
flowchart TD
    UI["Screens and components<br/>Home, Library, Playlists, FullPlayer,<br/>PlaylistDetail, EditItem, MiniPlayer, QueuePanel"]
    Stores["Zustand stores<br/>library, player, queue, playlists, user library"]
    MMKV["MMKV storage<br/>src/storage/mmkv.ts"]
    Controller["playerController.ts<br/>Play, queue and playlist decisions"]
    RNTP["react-native-track-player<br/>Native player, holds the playing track"]
    Service["PlaybackService.ts<br/>Lock screen and notification events"]

    UI -->|read state, call actions| Stores
    Stores -->|persisted via| MMKV
    UI -->|play, queue actions| Controller
    Controller -->|reads and writes| Stores
    Controller -->|calls| RNTP
    RNTP -->|remote and queue-ended events| Service
    Service -->|PlaybackQueueEnded starts next track| Controller
```

Key points:

- The queue and active playlist live in JavaScript and are persisted in MMKV. The native player only loads one track at a time. When it finishes, `PlaybackQueueEnded` plays a queued track first, then continues the active playlist.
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
