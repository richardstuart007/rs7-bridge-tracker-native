# PLAN_read-the-snapshot-from-the-db — rs7-bridge-tracker-native

## Title
read the snapshot from the .db

## Background (agreed so far, 2026-12-30)
- The snapshot moves from JSON to SQLite (user, 2026-12-30): the phone downloads a ready-made
  `.db` and opens it, with no import step.
- rs7-bridge-tracker exports it (commit b9e196e): `rs7-bridge-tracker-snapshot.db` next to the
  JSON on R2. STRICT tables with the JSON's table and column names, primary keys, `texp_export`
  (exp_version 2), `tdc_data_codes`, 7 indexes, 767,569 rows, 37.7 MB served uncompressed (JSON
  28.4 MB). The JSON export stays until the app reads the `.db`.
- expo-sqlite and rs7-shared-native are installed (v0.1.6); `db_start` opens
  `rs7bridgetracker.db` (the log) and the table functions run only on that database.

## Found while drafting the steps (2026-12-30)
- SQLite can `ATTACH` a second file to the open database. Table names that aren't in the main
  database are then found in the attached one, so the queries can say `tre_results` unchanged,
  and every query still goes through rs7-shared-native's table functions (logged on the Owner
  page). The downloaded file never needs to be opened on its own.
- Today every query is a plain synchronous function over in-memory lookups, called while a screen
  draws (about 25 call sites, plus 16 direct reads of `snapshot.playerByPlid` etc.). SQL queries
  are asynchronous, so each screen has to load its data and show a "loading" moment.
- Testing on the PC in a browser: expo-sqlite on web needs extra setup (a WebAssembly build and
  special server headers), so the snapshot would likely not work there any more.

## Agreed 2026-12-30 (user's answers)
- 1(a): rs7-shared-native gets `db_attach` / `db_detach`, built there first (request text given in
  chat 2026-12-30).
- 2(a): everything moves to SQL; only clubs, grades, ranks and event types are read once at start.
- 3: `useSnapshotQuery` is built in this app.
- 4: browser testing stops: in the browser the app says results can't be shown there.
- 5 (user: "agree the constants"): `SNAPSHOT_DB_FILENAME = 'rs7-bridge-tracker-snapshot.db'`,
  `SNAPSHOT_DB_VERSION = 2`, `SNAPSHOT_DB_ALIAS = 'snap'`.

## rs7-shared-native's db_attach (note from that session, 2026-12-30)
- `db_attach`, `db_detach`, `db_isAttached`, each from `rs7-shared-native/<name>`; a reinstall
  brings them (the dependency line doesn't change). Details: "Attaching another SQLite file" in
  `node_modules/rs7-shared-native/CONSUMING_PROJECTS.md`.
- At every start, after db_start: `await db_attach({ path, alias, caller })`; `path` may be the
  `file://` URI; check `result.ok`.
- Replacing the file: db_detach, replace, db_attach. If db_detach returns `ok: false`, don't
  replace it.
- Table names work unchanged, unless the app's own database has a table of the same name (then
  the app's own is used). This app's own database has only the package's x tables.
- **Attaching a missing file fails but leaves an empty file at that path**: "the file exists" is
  not "it was downloaded". The app checks the attached file's `texp_export` instead.
- The attached file is not read only: never write to its tables.
- Never attach or detach inside a transaction.

## Decisions needed before #code
1. **How the app reaches the downloaded file:**
   - (a) **Recommended:** ask rs7-shared-native for `db_attach(path, alias)` / `db_detach(alias)`
     (one place, reusable: rs7-bridgequiz-native downloads its question sets the same way).
     Request text to be given in chat, built in a session there first.
   - (b) Run `ATTACH` / `DETACH` through `table_query` in this app (no shared change).
2. **How much moves to SQL:**
   - (a) **Recommended:** everything. Each screen asks SQLite for what it shows, like the web asks
     Postgres; the small lookup tables (clubs, grades, ranks, event types) are read once at start
     because the filters' choice lists need them.
   - (b) Hybrid: read players, sessions and partners into memory at start (about 95,000 rows) and
     query only results and stats in SQL. Fewer screen changes, but start-up still reads rows.
3. **Loading data in screens:** a small hook `useSnapshotQuery(fn, deps)` giving
   `{ data, loading }` (rs7-shared has `useLazyFetch` for the web apps). Build it in this app, or
   ask rs7-shared-native for it?
4. **Browser testing on the PC:** accept that the snapshot no longer works in the browser, or set
   expo-sqlite up for web?
5. **New constants** (values to agree): `SNAPSHOT_DB_FILENAME = 'rs7-bridge-tracker-snapshot.db'`,
   `SNAPSHOT_DB_VERSION = 2` (texp_export.exp_version), `SNAPSHOT_DB_ALIAS = 'snap'` (the ATTACH
   name). `SNAPSHOT_MAXBYTES` (100 MB) stays.

## Plan (agreed — #code 2026-12-30)
- [x] 0. Decisions 1–5 agreed (done 2026-12-30); rs7-shared-native's db_attach is built there
      (done). Install the new rs7-shared-native here (needs approval):
  npm install github:richardstuart007/rs7-shared-native
- [x] 1. `src/constants.ts`: the new constants (decision 5); the JSON constants stay until step 8.
- [x] 2. `src/snapshotStore.ts` → download the `.db` with expo-file-system straight to a
      temporary file (no text in memory); attach it under a temporary name and check it
      (`texp_export.exp_version` = SNAPSHOT_DB_VERSION, every table present); detach the held
      copy, move the new file over it, attach it as SNAPSHOT_DB_ALIAS. A failed download or check
      leaves the held copy as it was. At start, attach the held copy if there is one, then
      check its `texp_export` the same way; a file that fails the check (e.g. the empty file a
      failed attach leaves) counts as none held: detach it and delete it.
- [x] 3. `src/snapshotContext.tsx`: holds only what the header needs (texp_export, counts) and a
      changing "snapshot id" so screens reload after a new download; status as now.
- [x] 4. The loading hook (decision 3).
- [x] 5. `src/snapshotQueries.ts`: each function becomes an async SQL query with the same name,
      parameters and result rows, through rs7-shared-native's table functions (table_fetch where
      it fits, table_query for joins, RANK() for places). Smoothing and other small sums may stay
      in JavaScript. One function at a time, so the figures can be compared.
- [x] 6. Screens and components use the hook instead of calling the queries while drawing;
      a short loading line where a list is still coming.
- [x] 7. Compare on the tablet with v0.1.6 (JSON) on the same export: Home lists, a player's
      History / Partners / Stats / Graph, a partnership, a session, Players, Sessions, Rankings.
      (Moved to Testing; on the PC the SQL was checked against the published .db and the JSON
      figures, see Changes.)
- [x] 8. Remove the JSON path: `buildSnapshotIndex`, the JSON parts of `snapshotCheck.ts`,
      `SNAPSHOT_FILENAME` / `SNAPSHOT_EXP_VERSION`, the held JSON file on the phone. Then tell the
      rs7-bridge-tracker session it can stop exporting the JSON (its Outstanding item). (User,
      2026-12-30: the JSON export stays for now, as it is easier to view and check than a .db;
      it can be removed later. No note sent.)
- [x] 9. `npx tsc --noEmit` (passes); a new test build (in Testing: it needs a #commit first).

## Changes
### package.json / package-lock.json (step 0)
- rs7-shared-native reinstalled from GitHub (v1.0.6): brings db_attach, db_detach,
  db_isAttached. The dependency line is unchanged.

### src/constants.ts (steps 1, 8)
- New: SNAPSHOT_DB_FILENAME 'rs7-bridge-tracker-snapshot.db', SNAPSHOT_DB_VERSION 2,
  SNAPSHOT_DB_ALIAS 'snap' (agreed), and three more the code needed:
  SNAPSHOT_DB_NEW_FILENAME 'rs7-bridge-tracker-snapshot-new.db' (a download lands here until it
  passes the check), SNAPSHOT_DB_NEW_ALIAS 'snapnew' (it is attached under this while checked),
  SNAPSHOT_JSON_OLD_FILENAME 'rs7-bridge-tracker-snapshot.json' (deleted at start).
- Removed: SNAPSHOT_FILENAME, SNAPSHOT_EXP_VERSION.

### src/snapshotRemote.ts (step 2)
- fetchSnapshotText (JSON text in memory) replaced by downloadSnapshotDb: File.downloadFileAsync
  straight to a file, same timeout (AbortController), refuses a file over SNAPSHOT_MAXBYTES.

### src/snapshotCheck.ts (steps 2, 8)
- checkSnapshot (JSON parse and column lists) replaced by checkSnapshotDb(alias): reads
  `<alias>.texp_export` (exp_version first, for a clear message), then every table the app reads
  with every column it reads (pragma_table_info). CheckResult kept.

### src/snapshotStore.ts (steps 2, 8)
- attachStoredSnapshot: at start deletes the old JSON file; attaches the held .db only if it
  exists, checks it; a held file failing the check is detached and deleted (treated as none).
- saveDownloadedSnapshot: download to the new file → attach as snapnew → check → detach snapnew
  → detach snap (if that fails, keep the held copy) → delete the held file, move the new one over
  it → attach as snap. A failed download or check deletes the new file and keeps the held copy.
- In the browser nothing is held; SNAPSHOT_WEB_ERROR says results can't be shown there.

### src/types.ts (step 8)
- SnapshotTable / SnapshotFile / SnapshotData replaced by SnapshotLookups (texp_export and the
  four lookup tables).

### src/snapshotQueries.ts (steps 5, 8)
- Every query is async SQL with the same name, parameters and rows: searchPlayers, latestEvents
  (ROW_NUMBER picks the summary else round 1), playerHistory (RANK … NULLS LAST and COUNT OVER
  per session), recentForm / mostPlayedScoreType (over playerHistory, averages in JS),
  playerPartners (GROUP BY pair), playerStats / pairStats (table_fetch, sorted in JS as before),
  listPlayers, rankPlayers, rankPartners (player 1 = first name A–Z, done in SQL), findPaid,
  sessionResults, listSessions, eventRounds. filterHistory, mostPlayedInHistory and rankChoice
  stay in memory.
- buildSnapshotIndex replaced by loadSnapshotIndex(texp_export): the lookups, the player and
  session counts, clubByNzb and a new snapshot_id. SnapshotIndex keeps its name but now holds
  only that.
- New: playerByPlid, sessionBySeid (the screens read these from the in-memory maps before).
- Text filters use LIKE (ignores case for A–Z only) and A–Z orders use COLLATE NOCASE.
- Checked on the PC (Node's SQLite 3.51) against the published .db: every query runs; the
  busiest player's History takes 46 ms. Compared with the JSON from the same export (v0.1.6's
  way of computing) for two players: History rows, sum of places, pairs per session, MP partners'
  sessions and averages, player and session counts all equal.

### src/useSnapshotQuery.ts (step 4, new)
- useSnapshotQuery(queryFn, deps) → { data, loading }: re-runs on deps or a new snapshot_id,
  data back to null on a change, a stale result dropped; loading from the first draw so a
  screen never flashes "not found".

### src/snapshotContext.tsx (step 3)
- At start attachStoredSnapshot then loadSnapshotIndex; downloadSnapshot calls
  saveDownloadedSnapshot then loadSnapshotIndex. In the browser downloadError says results
  can't be shown there.

### Screens and components (step 6)
- src/app/index.tsx: search, My players and Latest events load with the hook (Latest events
  shows a Loading… row); the box's counts come from pl_count / se_count.
- src/components/HomePanels.tsx, PlayerSearchBox.tsx, PlayersTab.tsx, SessionsTab.tsx,
  RankingsTab.tsx: their lists load with the hook; "Loading…" as the empty message / a row
  until they arrive.
- src/app/player/[pl_plid].tsx: player, recent form, History, Partners and Stats each load with
  the hook; Partners' starting scoring type comes from the History loaded
  (mostPlayedInHistory, the same rule); the row helpers take the loaded rows.
- src/app/partnership/[pl_plid1]/[pl_plid2].tsx: the pair (players, pa_paid, ta2 rows) and its
  History load with the hook.
- src/app/session/[se_seid].tsx: the session, its rounds and results load with the hook.
- Loading uses the existing InfoBox ('Loading…') and MyListRow ('Loading…', 'Reading the
  downloaded results.'): no new component.

## Testing
- [ ] Make a test build (needs a #commit first), install it on the tablet and the phone
- [ ] First start of the new version: Home says "No data yet: tap Download" (the old JSON copy is
      deleted); tap Download: the box shows "Results up to" with 23 Dec 2026, the export time and
      13205 players · 18895 sessions
- [ ] Close and reopen the app: the results show at once with no download (the held .db is
      attached at start)
- [ ] Turn on airplane mode and tap Download: the error shows and the results already held still
      show and work
- [ ] Compare with v0.1.6 (JSON) on the same export, tablet and phone: Home's My players and
      Latest events; a player's History (rows, places, filters), Partners (each scoring type,
      each sort), Stats and Graph; a partnership; a session (rounds, places, highlighted pair);
      Players with filters (name, NZ number, members only, rank, grade, club, minimums);
      Sessions with filters; Rankings players and partnerships with filters and My players only
- [ ] Each screen shows "Loading…" only briefly; note any screen that feels slow
- [ ] Owner page (long press on the app name): the log shows the queries (table_query /
      table_fetch, caller snapshotQueries) and no errors
- [ ] After a second Download, the screens show the new results without restarting the app
