# PLAN_move-to-rs7-shared-native-components — rs7-bridge-tracker-native

## Title
move to rs7-shared-native components

## Decisions
- **2026-12-30 (user): the Owner page is in this plan.** Mirror rs7-chess-native's
  (`_layout.tsx` db_start + long press on the app name, `app/owner.tsx` with one Logging tab).
- **2026-12-30 (user): the snapshot moves to SQLite.** It works in rs7-chess-native (through
  rs7-shared-native's db_start) and matches the web better. rs7-bridge-tracker will export a
  ready-made `.db` file, so the phone downloads it and opens it with no import step. The
  instruction for that session was given in chat on 2026-12-30.
- The app's side of the snapshot move (opening the downloaded file, rewriting snapshotQueries as
  SQL) is a separate plan, made once the `.db` format exists. Not in this plan.
- **2026-12-30: rs7-bridge-tracker now exports the `.db`** (commit b9e196e,
  `rs7-bridge-tracker-snapshot.db`, next to the JSON on R2). STRICT tables with the same names and
  columns as the JSON, primary keys, `texp_export` (exp_version 2), `tdc_data_codes`, 7 indexes,
  767,569 rows. 37.7 MB, served by R2 uncompressed (JSON 28.4 MB). The JSON stays until the app
  reads the `.db`.
- **Gap to raise in rs7-shared-native (snapshot plan, not this one):** its table functions work on
  the one database db_start opens. Reading a second, downloaded file needs either ATTACH or a new
  function there.

## rs7-shared-native as of 2026-12-30 (v1.0.4)
- `MyButton` now has `size` (`MyButtonSize`: padding, font size, optional minHeight) and
  `disabledBackgroundColor`. `size` covers ActionButton's `small`. ActionButton's `selected` is only
  used where a choice is shown (SectionTabs, TablePager pages, session rounds, Members only), and
  those become `MyTab` — so MyButton needs nothing more.
- `ListRow` is unchanged. `highlighted` can be done with its existing `backgroundColor` prop
  (HIGHLIGHT_COLOR when highlighted). **Still a gap: `onPress` is required.** This app has
  untappable rows (empty-state rows, stats lines, Points).
- **v1.0.5 (2026-12-30):** ListRow's `onPress` is optional, and six components took the `My`
  prefix: MyAppBar, MyBlueBox, MyListBox, MyListRow (type MyListRowResult), MyScreenScroll,
  MyUpdateBanner.

## Agreed 2026-12-30 (user: "agree all three")
- `ListRow` optional `onPress` is asked for in rs7-shared-native first (step 0); the request text
  was given in chat on 2026-12-30. Step 3's ListRow swap waits for it.
- `DATABASE_NAME` = `'rs7bridgetracker.db'`.
- ~~New constant `BUTTON_SIZE_SMALL`~~ — dropped by the next decision (MyButton defaults).

## Agreed 2026-12-30 during #code (user's answers)
- **Buttons:** MyButton with its defaults at every call site (lighter blue #3b82f6, 14pt, 36 tall),
  no size or colour passed; ActionButton deleted; no BUTTON_SIZE_SMALL.
- **Tabs and choices:** MyTab `pill` everywhere (page sections too), selected colour BUTTON_COLOR.
- **Tablet paging:** MyPaginationFooter under every tablet table, also with one page (usePager stays).

## Plan
- [x] 0. In a session open in rs7-shared-native (not from here): `ListRow` gets an optional
      `onPress` (a row without one is not tappable). Leaves other apps unchanged.
- [x] 1. Install the package and expo-sqlite (through safe-install, needs approval):
  npm install github:richardstuart007/rs7-shared-native
  npx expo install expo-sqlite
- [x] 2. Read `node_modules/rs7-shared-native/CONSUMING_PROJECTS.md` (the installed copy) and
      check this app's fonts and colours against the shared defaults; put an override constant in
      `src/constants.ts` only where this app differs.
- [x] 3. Swap the copies for the shared ones and delete the local files. rs7-shared-native v1.0.5
      (2026-12-30) renamed them with the `My` prefix, so the app uses the new names: `AppBar` →
      `MyAppBar` (pass `isTestBuild={TEST_BUILD}` and the bar colour), `ListBox` → `MyListBox`,
      `ListRow` → `MyListRow` (highlighted → `backgroundColor`), `ScreenScroll` →
      `MyScreenScroll`, `UpdateBanner` → `MyUpdateBanner`, and `src/appVersion.ts` → the
      package's `appVersion`.
- [x] 4. `ActionButton` → `MyButton` at every call site (`small` → `size`); the `selected` uses
      become `MyTab` (steps 5 and 7). Delete `ActionButton`.
- [x] 5. `SectionTabs`, the `ChoiceChips` family, the session's round buttons, Members only and
      the Data / Graph switch draw `MyTab` (`underline` for page tabs, `pill` for small choices).
      The named wrappers (`ScoreTypeChips`, `GroupChips`, `PeriodChips`, `SessionsMinChips`,
      `SortChips`) stay and keep their option lists.
- [x] 6. `FilterInputs` (`TextFilterInput`, `NumberInput`) use `MyInput` / `MyInputNumeric` inside
      the existing label row.
- [x] 7. `TablePager` → `MyPaginationFooter`, keeping the `usePager` hook; `rowsOptions` from the
      existing rows-per-page constant.
- [x] 8. `ChoicePicker` and `MultiPicker` open their lists in `MyPopup` (check it fits a picker
      list on the tablet first).
- [x] 9. Owner page, mirroring rs7-chess-native:
      - `src/constants.ts`: `DATABASE_NAME` and `SCHEMA_STEPS` (empty: the app has no tables yet)
      - `_layout.tsx`: `db_start` before the first screen (the app carries on if it fails);
        AppBar `onTitleLongPress` → `router.navigate('/owner')`; an `owner` screen in the stack
      - new `src/app/owner.tsx`: `OwnerPage` with one tab, `OwnerTableLogging`
      - never a link or button to it
- [x] 10. The 10 `console.error` / `console.warn` calls (appVersion, update, layoutContext,
      myPlayersContext, snapshotRemote, snapshotStore) → `write_logging`, so they show on the
      Owner page.
- [x] 11. Stay local, nothing shared matches: `ColorChip`, `StarButton`, `LinkText`, tables, panels,
      the graph, snapshot code. Grep that no raw visible `TextInput` / `Pressable` button is left
      where a My* component fits.
- [x] 12. `npx tsc --noEmit`. A new Android build is needed (expo-sqlite is native code).

## Changes
### package.json, package-lock.json
- `rs7-shared-native` (github, v1.0.5) and `expo-sqlite` ~58.0.20 added. Expo asked for an
  `expo-sqlite` plugin entry in the app config; not added, as rs7-chess-native has none and its
  database works

### src/constants.ts
- `APP_BAR_TEST_COLOR`, `APP_BAR_HEIGHT`, `ROW_COLOR` removed: they only served the local copies,
  and rs7-shared-native's defaults are the same values (so no colour or font is passed to
  MyAppBar, MyListBox, MyListRow, MyUpdateBanner)
- `DATABASE_NAME = 'rs7bridgetracker.db'` and `SCHEMA_STEPS: SchemaStep[] = []` added
- Header: what each remaining colour is now used for

### Deleted: src/components/AppBar.tsx, ListBox.tsx, ListRow.tsx, ScreenScroll.tsx, UpdateBanner.tsx, ActionButton.tsx, src/appVersion.ts
- Replaced by rs7-shared-native's MyAppBar, MyListBox, MyListRow, MyScreenScroll,
  MyUpdateBanner, MyButton and appVersion

### src/app/_layout.tsx
- MyAppBar with `isTestBuild` and `onTitleLongPress` (opens `/owner`); `db_start` awaited before
  the first screen; `owner` screen in the stack (mirrors rs7-chess-native)

### src/app/owner.tsx (new)
- OwnerPage with one tab, OwnerTableLogging (copied from rs7-chess-native)

### src/app/index.tsx
- Shared components; Download is a MyButton; the phone's "Find a player" box is a MyInput;
  `latestReleaseVersion(GITHUB_LATEST_RELEASE_URL)` (the shared function takes the URL)

### src/app/session/[se_seid].tsx
- Phone round buttons are MyTab pills; the highlighted pair is a MyListRow in HIGHLIGHT_COLOR

### src/app/update.tsx
- Download update is a MyButton (was a drawn Pressable); its failure is logged with write_logging

### src/app/player/[pl_plid].tsx, src/app/partnership/[pl_plid1]/[pl_plid2].tsx, src/components/HistoryList.tsx, RankingsTab.tsx, StatsList.tsx, PerformanceGraph.tsx, FilterPanel.tsx
- The My… names, and MyButton for Show more / Clear / Open session

### src/components/ChoiceChips.tsx, SectionTabs.tsx
- Draw MyTab pills (selected colour BUTTON_COLOR) instead of ActionButtons; the named wrappers and
  option lists are unchanged

### src/components/PlayersTab.tsx
- Shared components; the tablet's "Members only" toggle is a MyTab pill

### src/components/TablePager.tsx
- The bar is MyPaginationFooter, always shown (`rowsOptions` TABLE_ROWS_OPTIONS); usePager also
  returns `totalRows`; the local page-list code is gone

### src/components/MultiPicker.tsx, ChoicePicker.tsx
- The list opens in MyPopup (a centred panel with ×) instead of a full-screen Modal; search is a
  MyInput, All (clear) / Done are MyButtons, chosen values are MyListRows in HIGHLIGHT_COLOR.
  ChoicePicker's Close button is gone (the popup's × closes it). The trigger box stays a
  Pressable: rs7-shared-native has no dropdown component

### src/components/FilterInputs.tsx
- Both boxes are MyInput, sized by a View around them (MyInput takes no style). The number box is
  MyInput with the number keyboard, not MyInputNumeric (whole numbers only; a minimum rating can
  have decimals). `compact` now only hides the label: MyInput has one size

### src/components/PlayerSearchBox.tsx
- The box is MyInput

### src/layoutContext.tsx, myPlayersContext.tsx, snapshotRemote.ts, snapshotStore.ts
- `console.error` → `write_logging` (severity E; "Held snapshot not used" is W), naming the
  function

### Step 11 — left as Pressable (no shared component fits)
- ColorChip, StarButton, LinkText, DataTable rows and sortable headings, FilterPanel and FoldBox
  headings, HomePanels rows, PlayerSearchBox matches, the pickers' trigger boxes

## Testing
- [ ] Install a new test build (expo-sqlite is native code, so the old one can't run this)
- [ ] The app opens as before; the top bar is green (red "(test)" in the test build)
- [ ] Press and hold the app name: the Owner page opens with a Logging tab; Back returns. Nothing
      on any screen links to it
- [ ] Turn off the network and tap Download latest results: the error shows, and a row "Snapshot
      not downloaded" appears on the Owner page's Logging tab
- [ ] Buttons (Download, Show more, Clear, Open session, Download update) are the lighter blue
      shared buttons, and Download fades while busy
- [ ] Home / Players / Rankings (and the tablet's Sessions) tabs, Player and Partnership sections,
      Data / Graph, scoring / group / period / sort / layout chips and a session's rounds are
      pills: unchosen white, chosen filled dark blue
- [ ] Rows with nothing to tap ("No sessions", stats lines, Points) don't react to a tap; player,
      session and partner rows still open their screens
- [ ] A session opened from a History row: the player's pair is pale blue
- [ ] Tablet: under each table the pale yellow paging footer (10 20 50 100, "N rows", page numbers
      ← →), also when everything fits on one page; changing rows per page goes back to page 1
- [ ] Tablet filter row: Rank / Grade / Club / Day pickers open a centred popup with ×; search,
      All (clear), Done and ticks work; single-choice pickers close on a pick
- [ ] Filter text and number boxes (Name, NZ number, minimum rating with a decimal) still filter;
      note the tablet's filter boxes are now the shared size (larger than before)
- [ ] Phone "Find a player" and tablet search boxes still list matches
- [ ] Update screen: Download update opens the browser download
