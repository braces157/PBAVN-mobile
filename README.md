# PBA Hub Mobile

An unofficial Android-first 3-cushion billiards scoreboard built with Expo SDK 58, React Native and TypeScript. The [PBAVN website](https://github.com/braces157/PBAVN) runs the data services separately.

The home screen combines live PBA, LPBA, Team League and UMB tables. It also shows the PBA schedule in the phone’s time zone. Tap a match to open its details on PBA Hub, or pull down to refresh.

## Run on Android

Use Node.js 24 LTS and npm. From a fresh clone, run

```sh
npm ci
npm start
```

Open Expo Go for SDK 58 on an Android phone on the same network and scan the QR code. With an Android emulator running, press `a` in the Expo terminal.

The app uses [PBA Hub](https://pba-hub-beige.vercel.app) by default. To point it at another deployment, set `EXPO_PUBLIC_API_URL` to its origin in `.env.local` and restart Expo. Use an address reachable from the phone. Values prefixed with `EXPO_PUBLIC_` ship with the app.

## Data and refresh

- The app checks `/api/live` and `/api/umb/live?mode=poll` independently every 15 seconds during play and every minute when idle.
- It refreshes `/api/upcoming` every two minutes. Published Korean start times are converted to local dates and times.
- TanStack Query pauses polling in the background. Returning to the app triggers a refresh. If a live feed fails, the app labels any cached scores and offers a retry.

This starter supports foreground scores. Push alerts, player follows and Android widgets are future work.

## Checks

```sh
npm run check
npx expo-doctor
npm run export:android
```

The check script runs ESLint, TypeScript and offline feed tests. The export command writes the Android JavaScript bundle and assets to `dist/`. Installing a standalone app requires a native build.

## Attribution

The Expo starter is distributed under its [MIT license](LICENSE). The app icon comes from [PBAVN](https://github.com/braces157/PBAVN/blob/main/src/app/icon.svg) under the [PBAVN MIT license](LICENSE-PBAVN). This project is independent of the PBA and UMB.
