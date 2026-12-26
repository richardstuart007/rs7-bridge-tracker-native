# PLAN_web-parity — rs7-bridge-tracker-native

## Title
web parity: players table, rankings, history filters and place, sortable partners (graphs later)

## Scope (user, 2026-12-26)
Numbers refer to the feature list given in chat (the web app's screens).

- **In scope now:** 4, 5 (Players table and its filters), 8, 9, 10 (Rankings: players,
  partnerships, options), 11, 12, 13 (player heading, History with place, History filters),
  15 (Partners sortable, per scoring type), 16 (Player Stats), 18, 19 (partnership heading and
  History). 11, 16, 18 and 19 are built already; check them against the web.
- **Later:** 14 and 20 (the player and partnership performance graphs), together. A chart
  package will be proposed then, with options.
- **Out of scope:** 6, 7 (Sessions table and filters), 17, 21 (CSV export).
- **Data:** all of it is in the v1 download; no change to the export.
- **Full history stays (user, 2026-12-26):** a 12-month download was measured (10.4 MB against
  28 MB plain; memory about 40 MB against 105 MB on the PC) and rejected — keep every year, so
  all-time Rankings, Stats and History match the web. If download size matters later, compress
  the file (6.9 MB) rather than cut history.
- **Tracked = My players (user, 2026-12-26):** a player is tracked when starred on the phone; it
  is set by the phone, never by the download. `pl_tracked` stays out of the snapshot. Where the
  web filters on tracked players (Rankings), the app filters on My players.

## Rules (agreed 2026-12-26, copied from rs7-bridge-tracker)
- **Players:** order by name A–Z. Avg % = MP average, all groups, all time; Sessions = all
  groups, all time (reuse STATS_GROUP_ALL, STATS_PERIOD_ALL). "Members only" on by default =
  `pl_player_nzb > 0` (new `PLAYERS_MEMBERS_ONLY_DEFAULT = true`). Filters: name (any part, any
  case), NZ number (any part), rank, grade, club, minimum rating, A points, sessions.
- **Rankings:** group All / A / B / C, default All (new `TOURNAMENT_GROUPS = ['A','B','C']` +
  STATS_GROUP_ALL). Period all time / last 12 months, default all time (reuse STATS_PERIOD_*,
  STATS_PERIOD_LABELS). Scoring MP / VP / XIMP, default MP (SCORING_TYPES).
  Minimum sessions options (new constants, copied): players MP/VP 30, 50, 100, 200
  (`RANKING_SESSIONS_MIN_OPTIONS`), XIMP 1, 3, 5 (`RANKING_SESSIONS_MIN_OPTIONS_XIMP`);
  partnerships MP/VP 10, 20, 50 (`RANKING_PARTNER_SESSIONS_MIN_OPTIONS`), XIMP 1, 3, 5
  (`RANKING_PARTNER_SESSIONS_MIN_OPTIONS_XIMP`). Default = the first option; reset when the
  scoring type changes. Order by average, highest first; # = `a1_avg_rank` / `a2_avg_rank`
  ("—" when null, as the web); "(N total)" = `a1_group_total` / `a2_group_total`.
  Player filters: name, NZ number, grade, club, My players only. Partnership filters: player 1
  name / NZ number, player 2 name / NZ number, My players only. Player 1 = the name first A–Z.
- **History (player and partnership):** Place = the pair's place among the session's pairs,
  ties shared, "3 / 14". Filters: date from, day, partner, event name, club, tournament A/B/C,
  event type, summary / session / all, scoring. Summary rows included, with a Summary badge
  (the prototype left them out — change to match the web).
- **Partners:** sort by partner, sessions, average, last played; default sessions, most first;
  tap again to reverse (partner name starts A–Z). One scoring type at a time. Summary sessions
  left out.
- **Paging:** every list uses "Show more", HISTORY_PAGE_SIZE (50) at a time, not the web's 10
  per page.

## Phone layout (agreed 2026-12-26)
- Home gets three tabs via SectionTabs: Home / Players / Rankings (no Sessions tab).
- Lists: two- or three-line rows in ListBox / ListRow; filters in a fold-away "Filters (N on)"
  panel above the list, with Clear — agreed in place of the web's filter-above-each-column,
  which a phone list can't have.
- Rankings: Players / Partnerships tabs, then rows of choice buttons (Group, Period, Score,
  Min sessions), then the Filters panel. Row: rank, name, average; then sessions, grade, club.
- History row: date · scoring, place; partner, score; club · event, Summary badge.
- Partners: Score and Sort choice-button rows above the list.
- New components: `ChoiceChips` (generic) with named wrappers `ScoreTypeChips`, `GroupChips`,
  `PeriodChips`, `SessionsMinChips`, `SortChips`; `FilterPanel`; `NumberInput` and
  `TextFilterInput` (number keyboard for numbers, no spinner arrows); `MultiPicker` (rank, grade,
  club, event type: a scrollable, searchable list with ticks). Reused: ListBox, ListRow,
  SectionTabs, HistoryList (gains place and the badge), StatsList, StarButton.

## Plan
- [x] 1. Copy the web's rules exactly, as constants in `src/constants.ts`: values listed in chat
      and agreed (see Rules above). The constants are added in step 3.
- [x] 2. Screen layout for a phone: proposed in chat and agreed (see Phone layout above).
- [x] 3. `src/constants.ts`: the new constants above. `snapshotQueries.ts`: players list with filters (4, 5); player and partnership rankings
      with group / period / scoring type / minimum sessions / My players only (8–10); a place
      for every History row (12); History filtering (13); partners per scoring type with sort
      (15). Checked against the local snapshot on the PC, and against the web for a few players.
- [x] 4. Components listed under Phone layout, then screens: Players (4, 5), Rankings (8–10),
      History filters and place (12, 13), Partners sort and scoring type (15).
- [x] 5. Check 11, 16, 18, 19 against the web and fix any differences found.
- [x] 6. `npx tsc --noEmit` passes.

## Changes
### src/constants.ts
- Added the agreed constants: `PLAYERS_MEMBERS_ONLY_DEFAULT`, `TOURNAMENT_GROUPS`,
  `RANKING_SESSIONS_MIN_OPTIONS` (+ `_XIMP`), `RANKING_PARTNER_SESSIONS_MIN_OPTIONS` (+ `_XIMP`).
- Also added, copied from the web but not in the agreed table (reported in chat): `DAYS_OF_WEEK`,
  `RANK_NONE` / `RANK_NONE_VALUES`, `FILTER_ALL`, `HISTORY_SUMMARY_ONLY` / `HISTORY_SESSIONS_ONLY`.

### src/snapshotQueries.ts
- `playerHistory` now includes summary rows and gives every row its place ("3 / 19", ties
  shared, via the new `rankPlaces`, also used by `sessionResults`) and club.
- New `filterHistory` (date from, day, partner, event name, club, tournament A/B/C, event type,
  summary / session, scoring).
- `recentForm` leaves out summary rows; new `mostPlayedScoreType`.
- `playerPartners` takes a scoring type, returns sessions, average and last date per partner
  (summaries left out); sorting is done by the screen.
- New `listPlayers` (all-groups, all-time MP average and sessions; members only; filters; A–Z),
  `rankPlayers` / `rankPartners` (group, period, scoring type, minimum sessions, filters, My
  players only; by average, highest first) and `rankChoice`.
- Checked against the sample snapshot and the local DB: members 10,885 both; Stuart Grant 335
  sessions, 56.24% both; Rankings top 3 the same. Row counts differ slightly (5,549 against
  5,550; 1,752 against 1,702) only because the local DB was updated after the sample was taken.

### src/lookupChoices.ts (new)
- `rankChoices`, `gradeChoices`, `clubChoices` for the pickers, sorted by label.

### src/components (new)
- `ChoiceChips.tsx`: generic `ChoiceChips` plus `ScoreTypeChips`, `GroupChips`, `PeriodChips`,
  `SessionsMinChips`, `SortChips`.
- `FilterInputs.tsx`: `TextFilterInput`, `NumberInput` (number keyboard).
- `FilterPanel.tsx`: fold-away "Filters (N on)" with Clear.
- `MultiPicker.tsx`: searchable, ticked multi-choice in a modal; none chosen = All.
- `PlayersTab.tsx`: Players list (4, 5) with its filters and Show more; ★ before starred players.
- `RankingsTab.tsx`: Players / Partnerships rankings (8–10), choice rows, filters, My players
  only; tap opens the player or partnership.

### src/components/HistoryList.tsx
- Rewritten: filters in a FilterPanel (choices taken from the rows shown), place badge, Summary
  label, Show more.

### src/components/StatsList.tsx
- Takes optional children shown above the rows.

### src/app/index.tsx
- Home / Players / Rankings tabs once a snapshot is held; the Home content shows on Home only.

### src/app/player/[pl_plid].tsx
- Partners: scoring-type choice (default the most played), sort choice (sessions, average, last,
  name; tap again reverses), average per partner, Show more (15).
- Stats (16), checked against the web: rating and A/B/C points line (only parts above 0),
  scoring-type choice (default MP), one all-time row per group A, B, C, All: average ("—" with
  no sessions), "rank x of N" or "Not enough sessions", sessions. The web's Consistency label is
  not shown yet (needs two constants agreed).

### src/app/partnership/[pl_plid1]/[pl_plid2].tsx
- Heading (18), checked against the web: "N sessions together" and "MP avg: x" per scoring type
  played (all groups, all time). History (19) gets filters and place through HistoryList. The
  app keeps its Stats tab, which the web does not have.

### Checks
- 11 (player heading) and 19 already matched the web.
- `npx tsc --noEmit` passes.

## Testing
- [ ] Home shows three tabs, Home / Players / Rankings; Home shows the same content as before
- [ ] Players: list is A–Z, members only; switch to Everyone and the count rises
- [ ] Players: type part of a name, an NZ number; pick a rank, a grade and a club; enter a minimum
      rating, A points and sessions — the list narrows each time and "Filters (N on)" counts them
- [ ] Players: Clear resets every filter; Show more adds 50 rows; starred players show ★
- [ ] Players: tap a row opens that player
- [ ] Rankings, Players: change Group, Period and Score — the heading total and rows change;
      changing Score to XIMP changes the minimum sessions choices to 1+, 3+, 5+
- [ ] Rankings: the top three for All / All time / MP / 30+ match the web's Rankings page
- [ ] Rankings, Partnerships: rows show "Name1 & Name2" with average and sessions; tap opens the
      partnership
- [ ] Rankings: "My players only" shows only starred players (or pairs with a starred player)
- [ ] Player, History: each row shows date · scoring, partner and score, club · event, and a
      place like "3 / 19"; summary rows are labelled Summary
- [ ] Player, History: try each filter (date from, day, partner, event name, club, tournament,
      event type, summary / session, scoring) and Clear
- [ ] Player, History: tap a row opens the session with the pair highlighted, same place shown
- [ ] Player, Partners: starts on the most-played scoring type, most sessions first; tap Average,
      Last, Name; tap the same sort again to reverse; change Score
- [ ] Player, Stats: rating / points line, Score choice, rows for each group with average, rank
      or "Not enough sessions", and sessions — compare one player with the web's Stats tab
- [ ] Partnership: heading shows "N sessions together" and an average per scoring type; History
      has the same filters and place as the player's
