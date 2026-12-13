# PBA Hub Mobile

An unofficial Android-first 3-cushion billiards scoreboard built with Expo SDK 58, React Native and TypeScript. The [PBAVN website](https://github.com/braces157/PBAVN) runs the data services separately.

## Using the app

- **Matches** combines live tables, upcoming fixtures and recent results. Open **All competitions** to choose PBA, LPBA, Team League or UMB. Switch between All and Live within a competition. Between events, LPBA and Team League show their latest and next events and a link to their player directory. Choose **All dates → Full schedule** to go back further.
- **Players** searches by name, alias, club or available country code. A search for “Trần Quyết Chiến” also finds “Quyet Chien Tran”. The competition picker includes Team League players listed in the season statistics. Players retain their individual PBA or LPBA profiles and follow status across competitions.
- **Following** shows saved players and their matches. Tap a portrait to filter by player and tap again to see all followed matches. The list stays on this device. PBA and UMB profiles are separate, and matches without a published player ID cannot be matched to a follow.
- **Explore** opens the tournament calendar, daily schedule, Team League, UMB World Tour, broadcasts, rankings, head-to-head comparisons, records, news, rules and sources.

For a scheduled match with a known start time, tap the reminder button in the match centre. The app requests notification permission on first use. It schedules a local alert 15 minutes before the published start, or at kickoff if less than 15 minutes remain. Tap again to cancel. Delivery depends on Android settings. Schedule changes do not automatically move existing reminders.

## Finding website information

| Website sections | Where to go on mobile |
| --- | --- |
| Home, Live, Fixtures and UMB Live | Open Matches, choose a competition and tap a match. Live tables show the active player when the terminal publishes it. |
| PBA, LPBA, UMB and Team League match records | Open Full scorecard from a match, or tap a result in a tournament or schedule. Select a set or game and tap the graph to inspect an inning. |
| Tournaments, Schedule and event details | Explore → Tournaments. Filter by circuit and season. Open an event for its draw, expand the venue for event information or use Daily schedule to choose a calendar date. |
| UMB hub, schedule and tournaments | Explore → UMB World Tour → Player schedule. Filter by day, stage, country and event. Search by player and switch between local, Korean and available venue times. |
| Players, player statistics, matches and UMB players | Open Players and choose the circuit. Full statistics shows career and season information. PBA and LPBA history has season and outcome filters. UMB profiles include recent matches and events. |
| Rankings, records and comparisons | Explore → Rankings includes tour prize money, points and the UMB world table. Records covers statistical leaders, awards and champions. Head to head accepts two PBA or LPBA players. |
| Team standings, clubs, player statistics, fixtures and match records | Explore → Team League. Choose a table, season, round or club. Tap a fixture and then a game for lineups and innings. |
| News, articles and media | Explore → Newsroom. Switch between news, video and gallery. Open articles in English or the original language and tap photos for a full-screen view. |
| About and reference | Explore → Rules & glossary or About PBA Hub. |

Official streams, video replays, guides, ranking PDFs and provider sites open in the system browser or the associated app. Coverage depends on the upstream records. In particular, the searchable match archive can contain fewer matches than the season aggregates.

## Run on Android

Use Node.js 24 LTS and npm. From a fresh clone, run

```sh
npm ci
npm start
```

Open Expo Go for SDK 58 on an Android phone on the same network and scan the QR code. With an Android emulator running, press `a` in the Expo terminal.

For a standalone Android test build, the `preview` profile in [eas.json](eas.json) targets an internally distributed APK. The `production` profile targets an Android App Bundle. EAS builds require an Expo account and project configuration.

The app uses [PBA Hub](https://pba-hub-beige.vercel.app) by default. To point it at another deployment, set `EXPO_PUBLIC_API_URL` to its origin in `.env.local` and restart Expo. Use an address reachable from the phone. Values prefixed with `EXPO_PUBLIC_` ship with the app.

## Data and refresh

- The app checks `/api/live` and `/api/umb/live?mode=poll` independently every 15 seconds during play and every minute when idle.
- It refreshes `/api/upcoming` and today’s tour results every two minutes. The previous active day refreshes every 15 minutes and the full UMB schedule at `/api/umb/live` every five minutes. The tour calendar uses Korean dates and kickoff times default to the phone’s time zone.
- The native detail screens share the website’s read-only `/api/mobile/<topic>` endpoints. Each response is validated before rendering. Long standings and match histories use virtualized lists. Detail polling runs only while the screen is focused.
- The Players tab loads `/api/search-index` on first use and searches in memory.
- The PBA roster snapshot contains public display names, country codes, circuits and image paths. Run `npm run refresh:portraits` on Node 24 to update it from [PBA Tour](https://www.pbatour.org/). The app loads portraits on demand via PBA Hub and uses initials if a photo is unavailable.
- PBA and LPBA share feeds and member IDs. The roster refresh includes a separate LPBA request to fill gaps in the shared directory. When a match lacks a circuit code, the app checks event IDs and roster records. Run `npm run refresh:competitions` to update the bundled tournament calendar and Team League club memberships.
- TanStack Query pauses polling in the background. Returning to the app triggers a refresh. If a live feed fails, the app labels any cached scores and offers a retry.

Live score changes currently update in the foreground. There is no server push service or background score polling.

## Checks

```sh
npm run check
npm run test:ui
npx expo-doctor
npm run export:android
```

The check script runs ESLint, TypeScript and offline feed tests. The UI suite uses a production web export with simulated feeds at phone sizes. It needs Chrome, Edge or a Chromium binary specified by `CHROME_PATH`. The browser suite skips native notifications. The export command writes the Android JavaScript bundle and assets to `dist/`. Installing a standalone app requires a native build.

The [website contract test](https://github.com/braces157/PBAVN/blob/main/scripts/test-mobile.mjs) checks real completed fixtures, profile links, player history, article images and competition filters. Run it in the website checkout with `PBA_TEST_ORIGIN` set to the deployment you want to verify. The tests rely on published data and an internet connection.

## Attribution

The Expo starter is distributed under its [MIT license](LICENSE). The app icon comes from [PBAVN](https://github.com/braces157/PBAVN/blob/main/src/app/icon.svg) under the [PBAVN MIT license](LICENSE-PBAVN). The app uses Inter and Barlow Semi Condensed from Google Fonts and [country-flag-icons](https://www.npmjs.com/package/country-flag-icons). Player photos and tour data belong to their respective providers. This project is independent of the PBA and UMB.
