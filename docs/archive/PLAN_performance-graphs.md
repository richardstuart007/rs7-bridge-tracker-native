# PLAN_performance-graphs — rs7-bridge-tracker-native

## Title
tablet replica of the web, phone layout and performance graphs

## Scope (user, 2026-12-28)
- In scope: 14 (player performance graph) and 20 (partnership performance graph), done together.
- Out of scope: the web's owner route (/owner and everything under it).
- Agreed earlier (2026-12-26): a chart package is proposed with options before any chart code is
  written.

## Graph design (agreed 2026-12-29)
Copied from the web's `PerformanceChart` (one component for both pages, Chart.js):
- In History, behind a Data / Graph switch, on the player and partnership screens.
- Player graph uses the History rows after the History filters; the partnership graph uses all
  the pair's rows (as the web).
- Its own scoring choice: player default MP, partnership default the most-played type.
- One line per partner for one scoring type, summary rows left out; x axis = every session in
  date order, partner lines join across the sessions they did not play.
- Player graph only: thick (3) dark "All partners" line, drawn on top, on at the start.
- Smooth: trailing rolling average, choices Off / 5 / 10 / 20 / 50, starts at
  RECENT_FORM_SESSIONS (20).
- Partners best average first, 10 colours repeating (local to the component, as the web); top 5
  ticked at the start.
- y axis not from zero, horizontal grid lines.
- Heading "Performance Over Time · avg x"; "Show on graph:" chips per partner in its colour with
  its average, plus "All partners (avg)"; footer "N sessions · x of y partners"; "No MP results"
  / "No partners selected".
- Tap a point: a box with value, date, day, partner (All line), "actual: x" when smoothed, and
  an Open session button (the web opens the session on click).
- **Tablet (shorter side ≥ 720, or the Layout setting):** as the web — 576 high, up to 24 date labels, legend whose names open
  the partner.
- **Phone:** 260 high, up to 6 date labels, no legend (the chips are the legend).

## Layout decisions (user, 2026-12-29)
- Tablet = the screen's shorter side 720 or more, or the Layout setting (replaces width 600,
  user 2026-12-29).
- Tablet layout on every screen: Players, Rankings, History, Partners, Session results, Stats.
- Tablet paging as the web: pages of 10.
- Phone: two-line rows; the minimum-number filters (rating, A points, sessions) tablet-only.
- Order: the graphs now (steps 3–5), the two layouts after (step 7).

## Constants (agreed 2026-12-29)
| Name | Value | Where from |
|---|---|---|
| `CHART_SMOOTHING_OPTIONS` | [0, 5, 10, 20, 50] | web |
| `CHART_TOP_N_PRESELECTED` | 5 | web |
| `TABLET_MIN_SHORT_SIDE` | 720 | new (replaces `TABLET_MIN_WIDTH` 600) |
| `CHART_HEIGHT_TABLET` | 576 | web |
| `CHART_HEIGHT_PHONE` | 260 | new |
| `CHART_X_LABELS_TABLET` | 24 | web (xMaxTicksLimit) |
| `CHART_X_LABELS_PHONE` | 6 | new |
| `TABLE_PAGE_SIZE` | 10 | web `ROWS_PER_PAGE` (step 7) |
| `TABLE_ROWS_OPTIONS` | [10, 20, 50, 100] | web (rs7-shared `MySelectRows_optionsDftShared`) |
| `CONSISTENCY_LEVELS` | under 0.25 Consistent green, 0.50 Wobbly yellow, 0.75 Volatile orange, above Wild red (on `a1_pct_rank`, shown with stddev to 2 dp) | web |
| `CONSISTENCY_MIN_SESSIONS` | 10 | web |
| `LAYOUT_FILENAME` | 'rs7_bt_layout.json' | new, matches `MY_PLAYERS_FILENAME` (user 2026-12-29) |

## Tablet replica (agreed 2026-12-29)
Every web screen except /owner, each item copy / change / leave out, as proposed in chat and
agreed ("agree all").
- **Whole app:** title "RS7_Bridge_Tracker" + "Results up to <date>" (from the snapshot); tabs
  Home / Players / Sessions / Rankings; player and session pages get the header (title = Home,
  Find a player, Home link); filters above their columns, tap a row to open it; 10 per page with
  page buttons and a rows-per-page choice; "Clear filters" when any filter is on; filters kept
  while the app stays open. Change: tap instead of hover / links. Leave out: dev-only Run ID / ID
  columns.
- **Home:** Find a player (2 letters); two panels side by side — My players (star, name, club ·
  grade, recent form per type) and Latest sessions (event, club · N rounds, date · scoring). Keep
  below: the download/update box and the version footer (with the Layout setting).
- **Players:** "Players · N found"; columns Name, NZ#, Rank, Grade, Club, Rating, A Pts, Avg %,
  Sessions, Mine (star column, replacing the ★ prefix); filters name, NZ# + Members only,
  Rank / Grade / Club, min rating, min A pts, min sessions.
- **Sessions (tablet only):** "Sessions · page x of y"; columns Date, Day, Tournament, Scoring,
  Summary badge, Club, Event; filters date from, day, tournament A/B/C, scoring, summary /
  session, club, event name.
- **Rankings:** Players / Partnerships sub-tabs; Tournament Type All/A/B/C with "(N total)";
  Period All time / Last 12 months. Players: #, NZ#, Name, Avg, Sessions, Grade, Club; filters
  NZ#, name, scoring, minimum sessions, grade, club. Partnerships: #, NZ#, Player 1, NZ#,
  Player 2, Avg, Sessions, "Pair ›"; filters both NZ#s, both names, scoring, minimum sessions.
  "My players only": left out on the tablet (kept on the phone).
- **Player:** name, "NZ Bridge #n", star with label; fold-away "Player summary" (club · Grade ·
  Rank, recent form); tabs Player History / Partners / Player Stats. History: "Player History ·
  x of y", Data / Graph switch (Graph = empty placeholder panel for now), columns Date, Day,
  Partner (tap = the pair), Event, Club, Tournament, Event Type, Scoring, Summary, Place, Score,
  a filter above each. Partners: count, scoring choice, sortable Partner, NZ#, Sessions, Avg,
  Last played. Stats: rating / points line, Scoring choice, table Tournament Type, Avg, Rank,
  Sessions, Consistency. No export.
- **Partnership:** "Name with Partner", "N sessions together", "MP Avg: x" per type; Data / Graph
  switch (Graph = placeholder); History table without the Partner column. Stats tab: left out on
  the tablet (kept on the phone).
- **Session:** event name, date, club, "Tournament type: X", scoring; "Rounds in this event:
  1 · 2 · Summary"; results Place, Player 1, NZ#, Player 2, NZ#, Score, "Pair ›", the pair
  highlighted, 10 per page. Leave out: "#run id" and "View on nzbridge".

## Plan
- [x] 1. Read the web's two graphs in rs7-bridge-tracker and list every feature of each (what is
      plotted, choices, filters, axes, tooltips, colours) — each marked include / change for the
      phone / leave out, agreed in chat. See Graph design.
- [x] 2. Propose chart package options for Expo (against hand-drawn with react-native-svg); user
      picks; install via safe-install. **Chosen (user, 2026-12-29): react-native-gifted-charts**
      (recommended; options were victory-native, react-native-chart-kit, hand-drawn SVG).
      Installed with `npx expo install react-native-gifted-charts react-native-svg
      expo-linear-gradient` (user approved).
- [x] 3. Agree any new constants and the phone layout. See Constants and Layout decisions.
- [ ] 4. Build the shared graph component, then add it to the player and partnership screens.
- [ ] 5. Check against the web for a few players and pairs; `npx tsc --noEmit` passes.
- [x] 6. Remove the nzbridge link (user, 2026-12-28): the "View on nzbridge" button on the
      session screen, its URL, the `openUrl` helper if nothing else uses it, the `Linking` import
      there, and `NZB_ORIGIN` with its line in the constants header.
- [x] 7. Two layouts (user, 2026-12-29, testing on a tablet): on a tablet, design the screens
      like the web version; on a phone, keep them even more compact because of the space. The
      design is to be agreed in chat first (width that counts as a tablet, which screens, table
      component) — the graphs follow the same split.
      - Tablet Home as the web (user, 2026-12-29): starts on the starred players, with the
        latest results in a separate panel on the right.
      - The web has four tabs: Home, Players, Sessions, Rankings. The app has no Sessions tab
        (6, 7 were out of scope on 2026-12-26) — asked whether to add it.
      - **Tablet = a replica of the web version (user, 2026-12-29)**, as the screen is big
        enough; the phone will look very different. Before any tablet code: enumerate every web
        screen and feature (owner route excluded) and mark each copy / change / leave out, for
        agreement.
      - Order changed (user, 2026-12-29): the tablet replica first, to make the look the same;
        the graphs are empty placeholder panels until they are built (steps 4–5 after).
      - Tablet width to review (user, 2026-12-29): 600 is too small for the web layout; the
        user's tablets are 11" and 13"; suggests 10" as the start, or a tablet-mode button for
        in-between screens. **Agreed (user, 2026-12-29):** tablet when the screen's shorter side
        is 720 or more (Android's 10" class; no switch on rotating; wide tables scroll sideways
        when upright), plus a Layout setting Auto / Tablet / Phone kept on the device, in the
        Home footer next to the version.
      - Sessions tab (6, 7): tablet only (user, 2026-12-29). CSV export (17, 21): left out on
        both (user, 2026-12-29).
      - Agreed list: see Tablet replica above (user, 2026-12-29).
- [x] 7a. Layout switch: `TABLET_MIN_SHORT_SIDE`, the Layout setting (Auto / Tablet / Phone)
      saved on the device beside My players, a `useLayout()` hook, the setting in the Home footer.
- [x] 7b. Shared tablet parts: `DataTable` (headings, a filter row above the columns, rows, tap a
      row, sortable headings, empty row), `TablePager` (page buttons + rows per page),
      `TabletHeader` (title, Results up to, Find a player, Home), `GraphPlaceholder`.
- [x] 7c. Queries the tablet needs: a Sessions list with its filters; NZ# on session results and
      partners; History rows paged at 10.
- [x] 7d. Tablet screens, in order: Home, Players, Sessions, Rankings, Player (summary, History,
      Partners, Stats with Consistency), Partnership, Session.
- [x] 7e. Phone tidy: two-line rows; minimum-number filters tablet-only.
- [x] 7f. `npx tsc --noEmit` passes; Testing checklist for tablet and phone.

## Changes
### package.json, package-lock.json (step 2)
- Added react-native-gifted-charts ^1.4.83, react-native-svg 15.16.0 and expo-linear-gradient
  ~58.0.4 via `npx expo install` (SDK 58 versions). Native modules: the graphs need a new build.
### src/app/session/[se_seid].tsx (step 6)
- Removed the "View on nzbridge" button, its URL, the `openUrl` helper and the `Linking` import;
  the summary box keeps the event name, date, club, tournament and scoring.

### src/constants.ts (step 6)
- Removed `NZB_ORIGIN` and its header line. `se_run_id` stays in the snapshot types (only the
  link used it in the app).
- `npx tsc --noEmit` passes.

### src/constants.ts (step 7a, 7b, 7d)
- Added `TABLET_MIN_SHORT_SIDE` 720, `LAYOUT_FILENAME` 'rs7_bt_layout.json', `LAYOUT_AUTO` /
  `LAYOUT_TABLET` / `LAYOUT_PHONE` / `LAYOUT_SETTINGS`, `TABLE_PAGE_SIZE` 10,
  `TABLE_ROWS_OPTIONS` [10, 20, 50, 100], `CONSISTENCY_LEVELS`, `CONSISTENCY_MIN_SESSIONS` 10,
  `CHART_HEIGHT_TABLET` 576, `CHART_HEIGHT_PHONE` 260 (as the Constants table).

### src/layoutContext.tsx — new (step 7a)
- `LayoutProvider` / `useLayout()`: `isTablet` from the Layout setting (Tablet / Phone) or, on
  Auto, the screen's shorter side ≥ `TABLET_MIN_SHORT_SIDE`. The setting is kept in
  `LAYOUT_FILENAME` in the app's document folder (localStorage on web), the same way as
  My players.

### src/app/_layout.tsx (step 7a)
- Wrapped in `LayoutProvider`.

### src/tabletStyle.ts — new (step 7b)
- The web's Tailwind colours and text sizes used by the tablet parts.

### New shared tablet components (step 7b)
- `Panel` (bordered box with heading, note, right-side slot), `LinkText` (blue pressable
  text), `DataTable` (headings, filter row above or below, rows, sortable headings, highlighted
  row, sideways scroll when too wide), `TablePager` + `usePager` (page buttons with … gaps,
  rows-per-page choice; hidden on a single page), `ChoicePicker` (single-choice compact picker),
  `FoldBox` (fold-away panel), `GraphPlaceholder` (empty "Performance Over Time" box),
  `PlayerSearchBox` (Find a player with the matches under it), `TabletHeader` (Results up to,
  Find a player, Home link) with `ResultsUpTo`, `SummaryBadge` (amber Summary badge).

### src/components/MultiPicker.tsx, FilterInputs.tsx, StarButton.tsx (step 7b)
- `compact` option (no label, small) on MultiPicker, TextFilterInput and NumberInput for the
  filter rows; StarButton gets `small` and `showLabel` ("In My players" / "Add to My players").

### src/components/ChoiceChips.tsx (step 7d)
- GroupChips takes an optional `label` (tablet: 'Tournament Type'); `SCORE_TYPE_CHOICES`,
  `SCORE_TYPE_CHOICES_WITH_ALL` and `sessionsMinChoices` exported for the tablet pickers.

### src/snapshotQueries.ts (step 7c)
- `listSessions` with `SessionListFilters` / `SessionListRow` (web Sessions tab filters, newest
  first); `SessionResultRow` gains `pl_player_nzb1` / `pl_player_nzb2`.

### src/app/index.tsx (step 7a, 7d)
- Tabs: phone Home / Players / Rankings; tablet Home / Players / Sessions / Rankings. Tablet
  Home: Results up to, then `HomePanels`, then the snapshot box. Footer: the Layout setting
  (Auto / Tablet / Phone) next to the version.

### src/components/HomePanels.tsx, SessionsTab.tsx — new (step 7d)
- Tablet Home: Find a player, then My players and Latest sessions side by side.
- Tablet Sessions tab: Date, Day, Tournament, Scoring, Summary, Club, Event with a filter under
  each heading, pages of 10; a row opens the session.

### src/components/PlayersTab.tsx (step 7d, 7e)
- Tablet: table Name, NZ#, Rank, Grade, Club, Rating, A Pts, Avg %, Sessions, Mine (star), with
  filters under the headings (NZ# with a Members only toggle; minimum rating, A points,
  sessions), "N found", Clear filters, pages.
- Phone: two-line rows (★ name · MP average · sessions; grade · club); the minimum filters
  removed from the phone.

### src/components/RankingsTab.tsx (step 7d)
- Tablet: Players / Partnerships switch, Tournament Type and Period choices, table with the
  filter row above (scoring picker above Avg, minimum sessions above Sessions), "(N total)",
  Clear filters, pages. Players: #, NZ#, Name, Avg, Sessions, Grade, Club. Partnerships: #, NZ#,
  Player 1, NZ#, Player 2, Avg, Sessions, Pair ›. "My players only" phone only.

### src/components/HistoryList.tsx (step 7d, 7e)
- Tablet: "Player History · x of y" table — Date, Day, Partner (opens the pair), Event, Club,
  Tournament, Event Type, Scoring, Summary, Place, Score — filters under the headings, pages.
- Phone: the detail is one line (with partner · score · club · Summary); the event name is no
  longer on the phone row.

### src/components/HistoryWithGraph.tsx, PartnersTable.tsx, SessionResultsTable.tsx — new (step 7d)
- HistoryWithGraph: Data / Graph switch over the History table or the graph placeholder (player
  and partnership screens).
- PartnersTable: tablet Partners tab — scoring choice, sortable Partner / Sessions / Avg / Last
  played, NZ#, pages.
- SessionResultsTable: tablet results — Place, Player 1, NZ#, Player 2, NZ#, Score, Pair ›;
  highlighted pair; pages.

### src/app/player/[pl_plid].tsx (step 7d)
- Tablet: header, name with "NZ Bridge #n" and labelled star, fold-away Player summary, tabs
  Player History / Partners / Player Stats; Stats as a table with Consistency (coloured band
  and stddev, from 10 sessions). Phone Stats lines end with the Consistency text.
- Helpers `orderedPartners`, `allTimeGroupRows`, `playerStatsTableRows`, `consistencyOf`.

### src/app/partnership/[pl_plid1]/[pl_plid2].tsx (step 7d)
- Tablet: header, "Player with Partner" (names open the players), sessions together and the
  average per type, Data / Graph switch over the History table; no Players box, no Stats tab.

### src/app/session/[se_seid].tsx (step 7d)
- Tablet: header, box with event name, date, club, "Tournament type: X", scoring and "Rounds in
  this event: 1 · 2 · Summary" (current bold), then the paged results table.

### Check (step 7f)
- `npx tsc --noEmit` passes. The new native modules (step 2) need a new build before testing on
  a device.

## Testing
- [ ] Open any session (from Home's latest events or a History row): no "View on nzbridge"
      button; the box still shows the event name, date, club, tournament and scoring, and the
      round buttons and results work as before
- [ ] Install a new build (the chart package adds native modules)
- [ ] Tablet (11" or 13"), Layout on Auto: the tablet layout shows; Home has four tabs (Home,
      Players, Sessions, Rankings)
- [ ] Home footer: switch Layout to Phone, then Tablet, then Auto — the layout changes at once;
      close and reopen the app and the choice is kept
- [ ] Tablet Home: "Results up to …", Find a player (type 2 letters, tap a match), My players and
      Latest sessions side by side, the snapshot box below
- [ ] Tablet Players: "N found"; each filter under its heading works (name, NZ#, Members only,
      Rank, Grade, Club, min rating, min A pts, min sessions); Clear filters appears and works;
      the star in Mine adds / removes; page buttons and 10 / 20 / 50 / 100 rows work; a row
      opens the player
- [ ] Tablet Sessions: each filter works; page x of y; a row opens the session
- [ ] Tablet Rankings: Players / Partnerships; Tournament Type and Period; "(N total)"; the
      scoring and minimum-sessions pickers above Avg / Sessions; names open players, "Pair ›"
      opens the partnership; paging
- [ ] Tablet player page: header (Find a player, Home link returns to Home); name, NZ Bridge #,
      labelled star; Player summary folds away and back; Player History table with every filter
      and paging, Partner opens the pair, a row opens the session with the pair highlighted;
      Graph shows the empty placeholder
- [ ] Tablet Partners tab: scoring choice; tap Partner / Sessions / Avg / Last played headings to
      sort and reverse; rows open the partnership
- [ ] Tablet Player Stats: rating / points line; scoring choice; table of Tournament Type, Avg,
      Rank, Sessions; Consistency in colour for groups with 10+ sessions; compare with the web
      for one player
- [ ] Tablet partnership: "Player with Partner", sessions together, averages; Data / Graph
      switch; no Partner column, no Stats tab
- [ ] Tablet session: event box with "Tournament type"; round links (current one bold) switch
      rounds; results table with NZ#s, highlighted pair, Pair ›, paging
- [ ] Hold the tablet upright: wide tables scroll sideways
- [ ] Phone: Players rows are two lines and the minimum filters are gone; History rows show one
      detail line; Stats lines show Consistency where it applies; no Sessions tab
