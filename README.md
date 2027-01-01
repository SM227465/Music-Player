# Melodify

A glass-styled music player for Android and iOS, built with Expo SDK 58 and React Native 0.88.

## Requirements

- Node 22.13+ or 24.3+
- Android: JDK 17 and the Android SDK (platform 37, build-tools 37.0.0, NDK 27.1.12297006), with `ANDROID_HOME` set
- iOS: a Mac with Xcode 27 and CocoaPods

Melodify includes a custom native module, so it does not run in Expo Go.

## Run it

```bash
npm install
npm run android   # or: npm run ios
```

`npm run web` opens a browser preview. Downloads, haptics and lock-screen controls are native only.

## Checks

```bash
npm run typecheck
npm run lint
npm run doctor
```

`doctor` warns that `app.json` is not synced with the native folders. That is expected: `android/` and `ios/` are committed.

## Build an APK

```bash
npm run build         # EAS cloud build
npm run build:local   # EAS build on this machine
```

Pushes and pull requests to `develop` also build an APK in GitHub Actions.

## Where things are

| Path | What it holds |
|---|---|
| `components/AppShell.tsx` | Tabs, detail screens and the floating chrome |
| `components/glass/` | Glass surfaces, buttons, rows, cards and sheets |
| `components/screens/` | Home, Search, Library, Profile, album, artist and playlist |
| `components/sheets/` | Queue, lyrics, song options, playlists and settings |
| `contexts/` | Theme, player, and navigation/sheets/toasts |
| `hooks/useAudioPlayerBackground.ts` | Playback, queue, shuffle, repeat and autoplay |
| `configs/endpoints.ts` | Addresses of the APIs below |
| `modules/expo-media-controls/` | Native lock-screen and notification controls |

### Where the music data comes from

| Source | Used for |
|---|---|
| [jiosaavn-scraper](https://github.com/SM227465/jiosaavn-scraper), our backend | Trending searches, lyrics; backup for Home and similar songs |
| JioSaavn's own API, called from the phone | Home shelves by language, search, artists' songs and albums, similar songs |
| [jiosaavn-api](https://github.com/SM227465/jiosaavn-api), our copy on Cloudflare Workers | Every playable song, album, artist and playlist page; backup for search |
| [saavn.sumit.co](https://saavn.sumit.co/docs), the public copy | Backup for our copy, for example when it reaches its daily limit |

To use a local backend, change **Profile > API endpoints > Home feed**. Home and similar songs are asked for from the phone first, because JioSaavn leaves out shelves and gives no radio to servers outside India. The backend is their backup. If both fail, Home shows its last saved copy, and autoplay uses the same artist, then the charts.

### Working with glass

- `GlassSurface` uses Liquid Glass on iOS 26+, live blur on older iOS and Android 12+, and a near-solid panel elsewhere or when Reduce Transparency is on.
- On Android, render `GlassSurface` **outside** the `BlurTargetView` it blurs.
- Use `theme.glass.fill` for list rows and cards. Live blur is only for floating elements, because it is costly on older phones.

### Changing native config

After editing `app.json` or upgrading Expo:

```bash
npx expo prebuild --clean
git checkout -- android/app/melodify-upload-key.keystore
```

Prebuild deletes the native folders, so the second command restores the signing key.
