# PLAN_snapshot-prototype — rs7-bridge-tracker-native

## Title
rs7-bridge-tracker-native prototype: a cut-down, read-only mobile version of rs7-bridge-tracker,
reading a snapshot of its data from Cloudflare R2. All recommendations accepted (user,
2026-12-23). It's a prototype: keep it simple, change things later.

## Decisions (agreed 2026-12-23)

- **App:** Expo / React Native, TypeScript, Expo Router. Android first. Read-only. No database,
  no credentials, no logins.
- **Identity:** name "rs7 Bridge Tracker", slug / repo / EAS project `rs7-bridge-tracker-native`,
  Android package `com.richardstuart007.rs7bridgetrackernative`, scheme
  `rs7bridgetrackernative`, owner `richardstuart007-team`. Release APK `rs7BridgeTracker.apk`.
- **Copy the existing setup:** rs7-bridgequiz-native is the model (data downloaded when the user
  taps, tables in JSON, kept in the document folder). From it and rs7-bridgeschool-native we copy
  AppBar / ListBox / ListRow, the Source Sans 3 font, the test build (`app.config.ts`, the `test`
  profile in `eas.json`), the GitHub Actions Android build, `releaseAndroid.mjs`, the update
  banner, and one version number shared by `package.json` and `app.json`.
- **Data:** one snapshot file, exported by rs7-bridge-tracker as a new pipeline step, uploaded to
  a **new R2 bucket** (a separate project from bridgeschool's). For now the step writes the file
  and the user uploads it by hand.
- **Download:** a Download button fetches the snapshot and replaces the copy held on the phone.
  Otherwise the app uses whatever is already held and never goes online by itself (the update
  banner apart). Nothing is built into the app: on first opening it shows "No data yet: tap
  Download".
- **In memory:** the whole snapshot is loaded into memory when the app starts (or after a
  download), with lookups by `pl_plid`, `se_seid` and `pa_paid`. No SQLite.
- **No graph.** No CSV export, no owner screens, no pipeline.
- **Compression:** the file is ~29 MB as plain JSON and ~7.6 MB compressed (local DB,
  2026-12-23). Check whether r2.dev serves it compressed. If it doesn't, accept the 29 MB for the
  prototype.
- **Rankings is left for a later phase** (user, 2026-12-23): it's the most UI-heavy screen.
  The snapshot still carries `ta1` / `ta2` (Player Stats and Partnership need them), so adding
  Rankings later needs no change to the export.

## Download size (local DB, 2024-01-01 to 2026-12-11, measured 2026-12-23)

| Table | Rows | Plain JSON | Compressed |
|---|---|---|---|
| `tre_results` | 384,450 | 10.1 MB | 3.23 MB |
| `ta2_partner_stats` | 204,278 | 10.5 MB | 2.38 MB |
| `ta1_player_stats` | 82,001 | 4.6 MB | 1.06 MB |
| `tpa_partners` | 63,264 | 1.2 MB | 0.45 MB |
| `tse_sessions` | 18,849 | 1.6 MB | 0.24 MB |
| `tpl_players` | 13,202 | 0.9 MB | 0.24 MB |
| Lookup tables | ~150 | tiny | tiny |
| **Total** | | **~29 MB** | **~7.6 MB** |

- Measured with every column, so slightly over: v1 drops `a1_a1id`, `a2_a2id` and `pl_tracked`.
- Results grow about 130,000 rows a year (about 3.4 MB plain, 1.1 MB compressed). The stats
  tables grow more slowly.
- If it ever needs to be smaller (later, not now): only recent years of results, drop the
  all-time period from `ta2`, or leave out partnerships with few sessions. `tre_results` and
  `ta2_partner_stats` are about 70% of the total.
- **Names:** every field keeps its database column name (no aliases), as the naming rule requires.

## Import format v1 (the export's spec)

File `rs7-bridge-tracker-snapshot.json` at the bucket root. One JSON object:

```
{
  "texp_export": { "exp_version": 1, "exp_exported_at": "<ISO timestamp>", "exp_results_to": "<MAX(se_date), YYYY-MM-DD>" },
  "tpl_players":       { "columns": [...], "rows": [[...], ...] },
  "tse_sessions":      { "columns": [...], "rows": [...] },
  ...
}
```

- `exp_version` is the format version; the app refuses a file whose version it doesn't know.
- Each table is `{ columns, rows }`. `columns` holds the database column names, and each row is
  an array in the same order (so a column name isn't repeated on every row). The app turns each
  row back into an object with the database field names when it loads.
- Values are exactly as stored: numerics as JSON numbers, dates as `YYYY-MM-DD` strings,
  booleans as booleans, NULL as null.

| Table | Columns |
|---|---|
| `tpl_players` | pl_plid, pl_name, pl_player_nzb, pl_rank, pl_grade, pl_rating, pl_a_points, pl_b_points, pl_c_points, pl_club_nzb (every column except the owner-only `pl_tracked`) |
| `tse_sessions` | se_seid, se_date, se_day_of_week, se_score_type, se_run_id, se_event_name, se_tournament, se_event_type, se_is_summary, se_club_nzb |
| `tre_results` | re_reid, re_seid, re_paid, re_score_value |
| `tpa_partners` | pa_paid, pa_plid1, pa_plid2 |
| `ta1_player_stats` | a1_plid, a1_group, a1_period, a1_score_type, a1_sessions, a1_score_avg, a1_score_stddev, a1_avg_rank, a1_group_total, a1_pct_rank |
| `ta2_partner_stats` | a2_paid, a2_group, a2_period, a2_score_type, a2_sessions, a2_score_avg, a2_score_stddev, a2_avg_rank, a2_group_total |
| `tcl_clubs` | cl_club_nzb, cl_club |
| `tgr_grades` | gr_grid, gr_grade |
| `trk_ranks` | rk_rkid, rk_rank |
| `tet_event_types` | et_etid, et_event_type |

(`a1_a1id` / `a2_a2id` are dropped because nothing uses them.)

## Change for rs7-bridge-tracker (applied from a session open in that project, not from here)

A new pipeline step after Partner Stats, "Export snapshot". It follows the existing step
pattern: its own route and Run button on `/owner/pipeline`, and a `tpip_pipelinelog` row with
output counts. It reads the tables above (`skipCache: true`) and writes
`rs7-bridge-tracker-snapshot.json` in the format above to a local folder (folder name to be
agreed there). The user uploads the file to the R2 bucket by hand. The full text to hand over is
the "Import format v1" section of this file.

## Screens (prototype)

- **Home:** "Results up to" date, a player search (by `pl_name`), My players (starred, kept on
  the phone) with recent form, the latest events, and the Download button with the snapshot's
  export date.
- **Player:** a summary (club, grade, rank, recent form for each scoring type), then three
  sections: History (list of sessions), Partners (one row per partner), Stats (`ta1` rows).
- **Partnership:** the pair's sessions and the pair's stats (`ta2`).
- **Session:** heading (date, club, event, tournament, scoring), the other rounds of the event,
  the pairs' results with place, and a link to nzbridge.
- **Rankings — later phase, not in this plan.** When it comes: a Players / Partnerships switch,
  group (A/B/C/All), period (all / 12m), scoring type and minimum sessions.
- Copy the web app's rules so the figures match: recent form (`RECENT_FORM_SESSIONS`), the
  scoring types (`SCORING_TYPES`), score formatting, event grouping and places. Each value becomes a constant in this project's `constants.ts`; the exact
  values are listed in chat for agreement before coding.

## Plan

- [x] 1. Set up the project by copying rs7-bridgequiz-native's setup: `package.json` (renamed,
      template packages it doesn't use dropped, version 0.1.0), `app.json` (new identity),
      `app.config.ts`, `eas.json`, `tsconfig.json`, `.gitignore`, `.npmrc`, `.prettierrc` if
      present, `expo-env.d.ts`, `_layout.tsx` with AppBar and fonts. List every file and change
      in chat first (copy, change minimally).
- [x] 2. User runs (approved through safe-install):
      npm install
- [x] 3. `src/types.ts`: one type per table, field names as the database columns, plus the
      `texp_export` header and the `{ columns, rows }` table shape.
- [x] 4. `src/constants.ts`: `SNAPSHOT_BASE_URL` (the new bucket's r2.dev address, filled in once
      the user has created it), `SNAPSHOT_FILENAME`, `SNAPSHOT_EXP_VERSION` (1), the download
      timeout (15 s, as in rs7-bridgequiz-native), the copied web constants, colours and fonts.
- [x] 5. Snapshot modules, copied from rs7-bridgequiz-native's question-set modules with minimal
      renames (old → new table in chat first): `snapshotRemote.ts` (fetch),
      `snapshotStore.ts` (save / read in the document folder), `snapshotCheck.ts` (check
      `exp_version` and that every table and column is present), `snapshotContext.tsx` (loads
      into memory, builds the lookups, re-loads after a download).
- [x] 6. `snapshotQueries.ts`: plain functions over the in-memory data for each screen (player
      history, partners, recent form, session results with places, event rounds, latest
      events).
- [x] 7. Screens: Home (with Download and the "No data yet" state), Player, Partnership,
      Session. Built on the copied ListBox / ListRow; any new repeated shape is
      proposed as a component first.
- [x] 8. My players: starred `pl_plid` list in a file in the document folder (as rs7-bridgequiz-
      native keeps results), localStorage on web.
- [x] 9. Update banner, GitHub Actions workflow and `releaseAndroid.mjs`, copied with the new
      names and APK name.
- [ ] 10. User: create the new R2 bucket (public r2.dev access) and send the address; create
      the GitHub repo `richardstuart007/rs7-bridge-tracker-native` and the EAS project (`eas
      init`); add the repo secret `EXPO_TOKEN`.
      (2026-12-25: the file is in folder `rs7-bridge-tracker/` of the existing bucket `blob`, not
      in a new bucket. Public address:
      https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/rs7-bridge-tracker/rs7-bridge-tracker-snapshot.json
      Checked from the PC: status 200, 28,341,814 bytes, application/json, NOT compressed even
      when gzip is requested; 10–15 s to download on the PC.
      2026-12-25: GitHub repo created by Claude at the user's request — public (like
      rs7-bridgequiz-native; the APK download link needs a public repo), empty, nothing pushed.
      Folder connected: `git init -b main`, remote `origin` set to the repo; nothing committed.
      Still to do: first push (via #commit), `eas init`, EXPO_TOKEN.)
- [ ] 11. (Sample file written 2026-12-24; upload and on-phone check still to do.) Test file: until the rs7-bridge-tracker step exists, Claude writes a sample snapshot
      from the local DB (read-only SELECTs, a scratchpad script). The user uploads it to R2, and
      we check the download, the size served, whether it's compressed, and the time to load it
      on the phone.
- [x] 12. `npx tsc --noEmit` passes.

## Changes
### Step 1 — project set up, copied from rs7-bridgequiz-native (file list agreed 2026-12-23)
- `tsconfig.json`, `.npmrc`, `.gitignore`, `.vscode/extensions.json`, `.vscode/settings.json`,
  `assets/` — copied unchanged (assets are Expo's placeholder icons / splash).
- `package.json` — name `rs7-bridge-tracker-native`, version 0.1.0; dropped the unused
  `@expo-google-fonts/source-serif-4`, `expo-linear-gradient`, `react-native-svg` and the store
  scripts; added `"start": "expo start"` (from rs7-bridgeschool-native).
- `app.json` — new identity (name, slug, scheme, Android package, iOS bundle id), version 0.1.0,
  `extra.eas.projectId` removed (set by `eas init`, step 10).
- `app.config.ts` — test-build name / package / scheme for this app.
- `eas.json` — `production` profile and `submit` dropped; `preview` and `test` kept.
- `src/components/AppBar.tsx` — copied; header comment adjusted.
- `src/components/ScreenScroll.tsx` — copied unchanged.
- `src/constants.ts` — new, with only what AppBar and the layout need now (TEST_BUILD, top bar
  colours and height, APP_FONTS, copied values); step 4 adds the rest.
- `src/app/_layout.tsx` — copied without the question-set and quiz-result providers; one
  `index` screen for now.

### Step 2
- User ran npm install (2026-12-24); `npx tsc --noEmit` passes on the step 1 files.

### Step 3 — src/types.ts
- New: `table_Export` (texp_export header), one `table_*` type per snapshot table with the
  database column names and types, `SnapshotTable` ({ columns, rows } as sent), `SnapshotFile`
  (the file as sent) and `SnapshotData` (the file once loaded, tables as row objects).

### Step 4 — src/constants.ts
- Snapshot values as agreed (SNAPSHOT_BASE_URL '' until step 10, SNAPSHOT_FILENAME,
  SNAPSHOT_EXP_VERSION 1, SNAPSHOT_FETCH_TIMEOUT_MS 120 s, SNAPSHOT_MAXBYTES 100 MB), web values
  (RECENT_FORM_SESSIONS 20, SCORING_TYPES, STATS_PERIOD_ALL/RECENT, HOME_LATEST_SESSIONS_LIMIT 10,
  NZB_ORIGIN), PLAYER_SEARCH_MIN_CHARS 2 / MAX_RESULTS 20, MY_PLAYERS_FILENAME.
- Added while building (user: "build the prototype", 2026-12-24; listed for review):
  STATS_GROUP_ALL 'all' (the DB's all-groups value), STATS_PERIOD_LABELS ('All time' /
  'Last 12 months'), HISTORY_PAGE_SIZE 50, list colours BOX_TITLE_COLOR (rs7-bridgequiz-native's
  AUTHOR_COLOR, renamed as there are no authors here), APP_PALE_COLOR, ROW_COLOR,
  HIGHLIGHT_COLOR, BUTTON_COLOR, and the release links ANDROID_APK_URL / GITHUB_LATEST_RELEASE_URL.

### Step 5 — snapshot modules (renames as agreed)
- `src/snapshotRemote.ts`, `src/snapshotStore.ts`, `src/snapshotCheck.ts`,
  `src/snapshotContext.tsx` — copied from rs7-bridgequiz-native's question-set modules.
- `snapshotStore.ts`: on web nothing is stored (expo-file-system has no web storage); a
  download lives in memory only.
- `snapshotCheck.ts`: the size check uses the text length rather than re-encoding 29 MB.

### Step 6 — src/snapshotQueries.ts
- New: buildSnapshotIndex (lookups) and searchPlayers, latestEvents, playerHistory, recentForm,
  playerPartners, playerStats, findPaid, pairStats, sessionResults, eventRounds.
- History, recent form and partner counts leave out summary sessions (as the web's recent form
  does). Search lists names starting with the text first, then A–Z.

### Step 7 — screens and components
- `src/app/index.tsx` (Home), `src/app/player/[pl_plid].tsx`,
  `src/app/partnership/[pl_plid1]/[pl_plid2].tsx`, `src/app/session/[se_seid].tsx`;
  `src/app/_layout.tsx` gains SnapshotProvider, MyPlayersProvider and the screens.
- Copied from rs7-bridgequiz-native: `ListBox` (heading colour BOX_TITLE_COLOR), `ListRow`
  (onPress optional, `highlighted` added).
- New components: `InfoBox` (the blue box naming what a screen is about), `ActionButton`,
  `SectionTabs`, `StarButton`, `HistoryList` and `StatsList` (each shared by Player and
  Partnership).
- `src/format.ts`: formatScoreValue, formatSessionDate, formatRecentForm copied from the web;
  formatStatsTitle / formatStatsDetail new.
- Session screen lists every pair (no paging); switching rounds replaces the screen so Back
  returns to where it was opened from.

### Step 8 — src/myPlayersContext.tsx
- Starred pl_plids in MY_PLAYERS_FILENAME in the document folder (localStorage on web).

### Step 9 — update banner and release
- Copied with the new names: `src/appVersion.ts`, `src/components/UpdateBanner.tsx`,
  `src/app/update.tsx`, `scripts/releaseAndroid.mjs`, `.github/workflows/android-build.yml`
  (APK rs7BridgeTracker.apk, test APK rs7BridgeTracker-test.apk).

### Step 11 — sample snapshot (partly)
- Written from the local DB with read-only SELECTs (scratchpad script):
  C:/Users/richa/AppData/Local/Temp/claude/s/092093305715/scratchpad/snapshot/rs7-bridge-tracker-snapshot.json
  — 27.0 MB, 6.9 MB compressed, results up to 2026-12-12.
- The app's own check and queries were run against it on the PC: check + load 0.3 s, lookups
  0.1 s; search, recent form, history, partners, stats, latest events, rounds and places all
  returned sensible results.

### Step 12
- `npx tsc --noEmit` passes.

### Step 4 follow-up (2026-12-25): src/constants.ts
- `SNAPSHOT_BASE_URL` set to
  https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/rs7-bridge-tracker/ (folder
  `rs7-bridge-tracker/` in the `blob` bucket; ends in `/` because snapshotRemote adds the file
  name straight on). Typed `: string` so the "address not set" check in snapshotRemote.ts still
  type-checks. Header comment updated to say folder. `npx tsc --noEmit` passes; the full
  address returns 200.

## Testing
- [ ] Create the R2 bucket, upload the sample snapshot, and give Claude the bucket's public
      address to put in SNAPSHOT_BASE_URL. (Done 2026-12-25, folder in the blob bucket.)
- [ ] Open the app on the phone: Home shows "No data yet: tap Download".
- [ ] Tap Download: the button reads "Downloading…", then the box shows "Results up to
      Sat 12 Dec 2026", the export time and the player / session counts. Note how long it took.
- [ ] Close and reopen the app: the results are still there without downloading.
- [ ] Type part of a name in Find a player: matching names appear (names starting with it first).
- [ ] Open a player: the summary shows club, grade, rank and recent form; tap the star.
- [ ] History: sessions newest first with partner and score; Show more adds 50 more.
- [ ] Partners: one row per partner; open one: the pair's History and Stats.
- [ ] Stats: rows like "MP · All time · All groups" with average, sessions and rank.
- [ ] Back on Home: the starred player is under My players with their recent form.
- [ ] Tap a Latest events row: the session shows its rounds, results with places, and "View on
      nzbridge" opens the page in the browser.
- [ ] From a History row, the session opens with that player's pair highlighted; switching
      rounds keeps the highlight, and Back returns to the player.
- [ ] Compare a player's recent form and a session's places with the web app (they should match).
- [ ] Turn on flight mode and tap Download: an error shows and the held results stay.
