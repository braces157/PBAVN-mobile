![PBA Hub for Android — live three-cushion scores, draws and player statistics for PBA, LPBA, Team League and UMB](docs/images/pba-hub.webp)

<p align="center">
  <a href="https://github.com/braces157/PBAVN-mobile/releases/download/v0.2.0/PBA-Hub-0.2.0-arm64.apk"><img src="docs/images/download-android.svg" width="272" alt="Download the Android APK, 33.8 MiB"></a>
</p>
<p align="center">
  <strong>Android 7.0+ · ARM64</strong> ·
  <a href="https://github.com/braces157/PBAVN-mobile/releases/tag/v0.2.0">v0.2.0&nbsp;preview</a> · 33.8 MiB ·
  <a href="https://pba-hub-beige.vercel.app">Website</a>
</p>

<details>
<summary><strong>Install on your phone or scan the QR code</strong></summary>

On your Android phone, [download the signed APK](https://github.com/braces157/PBAVN-mobile/releases/download/v0.2.0/PBA-Hub-0.2.0-arm64.apk). If you’re reading on a computer, scan this code with your phone’s camera to download the same file.

<img src="docs/images/android-qr.png" width="228" alt="QR code for the PBA Hub 0.2.0 Android APK">

1. Open **PBA-Hub-0.2.0-arm64.apk** from Downloads.
2. If Android asks, allow installs from the browser or file manager you used. Tap **Install**. You can turn that permission off again afterward.
3. Open **PBA Hub** while online to load the latest fixtures. If you already have v0.1.0, install this update over it to keep your followed players.

This preview requires a 64-bit ARM device. The [release notes](https://github.com/braces157/PBAVN-mobile/releases/tag/v0.2.0) include the SHA-256 checksum.

</details>

## New in 0.2.0

- **Daily match alert** — Star a player and enable **Following → Daily match alert**. Get at most one automatic alert per local day, at the first scheduled start among your favorites. Manual reminders take priority.
- **Next match widget** — Long-press your Android home screen and choose **Widgets → PBA Hub · Next match**. The widget prioritizes followed players and shows the next available fixture when none of your favorites are scheduled. Tap it to open PBA Hub.
- **Offline viewing** — Reopen recently loaded schedules, results, rankings, calendars, team pages, records and the player directory for up to seven days. Saved data is labeled. Live scores require internet.

Open PBA Hub online to refresh the widget and scheduled alerts, especially after a time change. Alerts use published start times, so a delayed match may start after the alert.

## Follow a match

Pick a competition, open a result and tap **Full scorecard**. Choose a set, then tap the chart to see who led after each inning. [Watch the 15-second demo](https://raw.githubusercontent.com/braces157/PBAVN-mobile/main/docs/images/scorecard-demo.gif) featuring Jin-ah Kim and Jeong-hyun Park in the LPBA final.

<p align="center">
  <a href="docs/images/scorecard-demo.gif"><img src="docs/images/scorecard-demo.gif" width="32%" alt="Demo showing the LPBA filter, the final score, set selection and a tap on the innings chart"></a>
  <a href="docs/images/umb.webp"><img src="docs/images/umb.webp" width="32%" alt="UMB World Cup final showing Quyet Chien Tran’s 50–47 win, match statistics and replay links"></a>
  <a href="docs/images/comparison.webp"><img src="docs/images/comparison.webp" width="32%" alt="Head-to-head record comparing wins, sets and averages for Jin-ah Kim and Jeong-hyun Park"></a>
</p>

**Before play**, check the start time in your time zone and set a match reminder. **During play**, tap **Live** to see active tables. **Afterward**, compare both players’ averages and high runs, or open a replay when one is available.

## Around the tours

<p align="center">
  <a href="docs/images/player.webp"><img src="docs/images/player.webp" width="32%" alt="Jin-ah Kim’s profile with her club, season record and latest result"></a>
  <a href="docs/images/team-league.webp"><img src="docs/images/team-league.webp" width="32%" alt="Team League standings with club logos, points, wins and losses"></a>
  <a href="docs/images/newsroom.webp"><img src="docs/images/newsroom.webp" width="32%" alt="Newsroom story and photograph from Jin-ah Kim’s first LPBA title"></a>
</p>

- **Players** finds players by name, alias, club or country code. Searching for “Trần Quyết Chiến” also finds “Quyet Chien Tran”.
- **Following** keeps your favorites on this device. Tap a portrait to filter their matches, then tap it again to see everyone.
- **Explore** brings together tournaments, Team League standings, rankings, records, head-to-head comparisons, news and broadcast links.

<details>
<summary><strong>Where to find schedules, records and more</strong></summary>

| Looking for | Where to go |
| --- | --- |
| Past results or a specific day | **Matches → All dates → Full schedule**. Tap the date to open the calendar. |
| PBA and LPBA tournament draws | **Explore → Tournaments**. Choose a circuit and season, then open the event. Expand the venue for event details. |
| UMB player schedules | **Explore → UMB World Tour → Player schedule**. Filter by day, stage, country or event. Switch between local, Korean and available venue times. |
| Individual and team scorecards | Open a result in **Matches**, a tournament or a schedule. Tap a set or game for its innings. |
| Career and season stats | Open a profile in **Players → Full statistics**. PBA and LPBA history has season and outcome filters. UMB profiles include recent matches and events. |
| Prize money and world rankings | **Explore → Rankings**. Choose prize money, ranking points or the UMB world table. |
| Champions, awards and statistical leaders | **Explore → Records**. Choose a circuit, season and category. |
| Clubs and lineups | **Explore → Team League**. Choose a table, season, round or club. Open a fixture and tap a game for the players and innings. |
| Articles, photos and videos | **Explore → Newsroom**. Switch between English and the original article, or tap a photo to see it full screen. |
| Scoring and terminology | **Explore → Rules & glossary**. |

</details>

<details>
<summary><strong>Reminders, saved players and score updates</strong></summary>

Both alert types use local notifications. The app asks for permission when you first enable alerts or set a reminder. For an individual match, it schedules the reminder 15 minutes before the published start, or at kickoff if less than 15 minutes remain. Tap the reminder again to cancel. Delivery depends on Android settings. If the start time changes, cancel and set the reminder again.

Team League players keep their individual PBA or LPBA follow status. PBA and UMB profiles are separate. A match needs a published player ID to appear in Following.

Scores update while the app is open. If a feed fails, the app labels cached scores and offers a retry. The searchable archive can contain fewer matches than the season totals. Official streams, videos, guides and ranking PDFs open in your browser or the associated app.

</details>

## Development

PBA Hub uses Expo SDK 58, React Native, TypeScript and TanStack Query. The [PBAVN website](https://github.com/braces157/PBAVN) runs the data services separately.

### Run locally

Use Node.js 24 LTS and npm. From a fresh clone, run

```sh
npm ci
npm start
```

Open Expo Go for SDK 58 on an Android phone on the same network and scan the QR code in the terminal. With an Android emulator running, press `a` in the Expo terminal.

The home screen widget requires a native Android build. Expo Go can preview the in-app screens.

The app uses [PBA Hub](https://pba-hub-beige.vercel.app) by default. To use another deployment, set `EXPO_PUBLIC_API_URL` to an origin reachable from your phone in `.env.local` and restart Expo. Values prefixed with `EXPO_PUBLIC_` ship with the app.

<details>
<summary><strong>Data sources and refresh intervals</strong></summary>

- The app checks `/api/live` and `/api/umb/live?mode=poll` independently every 15 seconds during play and every minute when idle.
- It refreshes `/api/upcoming` and today’s tour results every two minutes. The previous active day refreshes every 15 minutes and the full UMB schedule at `/api/umb/live` every five minutes. The tour calendar uses Korean dates and kickoff times default to the phone’s time zone.
- Native detail screens use the website’s read-only `/api/mobile/<topic>` endpoints. The app validates each response and virtualizes long standings and histories. Detail polling runs only while the screen is focused.
- The player directory loads `/api/search-index` on first use and searches in memory.
- Run `npm run refresh:portraits` to update public roster data from [PBA Tour](https://www.pbatour.org/). The app loads portraits on demand via PBA Hub and uses initials if a photo is unavailable.
- PBA and LPBA share feeds and member IDs. The roster refresh includes a separate LPBA request to fill gaps. If a match lacks a circuit code, the app checks event IDs and roster records. Run `npm run refresh:competitions` to update the bundled calendar and Team League memberships.
- TanStack Query pauses polling in the background and refreshes when the app returns to the foreground. There is no server push service or background score polling.

</details>

<details>
<summary><strong>Checks and standalone builds</strong></summary>

```sh
npm run check
npm run test:ui
npx expo-doctor
npm run export:android
```

The check script runs ESLint, TypeScript and offline tests. The UI suite exercises a production web export at phone sizes using simulated feeds. It needs Chrome, Edge or a Chromium binary specified by `CHROME_PATH`. It checks offline reload and recovery. Native notification delivery and widget placement require Android testing.

The [website contract test](https://github.com/braces157/PBAVN/blob/main/scripts/test-mobile.mjs) checks published fixtures, profile links, player history, article images and competition filters. Run it in the website checkout with `PBA_TEST_ORIGIN` set to the deployment you want to verify.

The Android export writes JavaScript and assets to `dist/`. A standalone install requires a native build. The `preview` profile in [eas.json](eas.json) targets an internally distributed APK. The `production` profile targets an Android App Bundle. EAS builds require an Expo account and project configuration.

</details>

## Attribution

PBA Hub is independent of the PBA and UMB. Player photos and tour data belong to their respective providers. Screenshots and the demo were captured from the Android preview in MuMu.

The Expo starter uses the [MIT license](LICENSE). The icon comes from [PBAVN](https://github.com/braces157/PBAVN/blob/main/src/app/icon.svg) under the [PBAVN MIT license](LICENSE-PBAVN). The app uses Inter and Barlow Semi Condensed from Google Fonts and [country-flag-icons](https://www.npmjs.com/package/country-flag-icons).
