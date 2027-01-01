# PLAN_rankings-and-history-tables — rs7-bridge-tracker-native

## Title
Fix the Rankings and History tables, and choose which columns each table shows

## Background
- Raised by the user while testing v0.1.10 on a tablet (2027-01-01).
- The Sessions, Grade and Club boxes look empty because DataTable's cells don't stretch their
  content: a MySelect box shrinks to its contents and its text (flex: 1) gets no width. Found by
  reading the code; not reproduced on a device.

## Plan
- [x] 1. `src/components/DataTable.tsx`: filter cells stretch their control to the column's width.
      Applies to every tablet table with filters (Rankings, Players, Sessions, History)
- [x] 2. `src/components/RankingsTab.tsx`, Players columns (tablet): # 50, NZ# 90, Name 160 (room
      for 20 letters) and no longer growing, Avg 70, Sessions 100, Grade 120, Club 160 and taking
      the spare width
- [x] 3. `src/components/RankingsTab.tsx`, Partnerships columns (tablet): # 50, NZ# 90, Player 1
      150, NZ# 90, Player 2 150 (room for 20 letters each) and neither growing, Avg 70,
      Sessions 100, Pair 70, left-aligned and taking the spare width
- [x] 4. `src/components/RankingsTab.tsx` (tablet): scoring moves from above Avg to the Tournament
      Type row, as ScoreTypeChips, for Players and Partnerships
- [x] 5. Rankings start on Tournament Type A and Last 12 months, tablet and phone: new constants
      `RANKING_GROUP_DEFAULT = 'A'` and `RANKING_PERIOD_DEFAULT = STATS_PERIOD_RECENT` in
      `src/constants.ts` (no existing constant covers them). Minimum sessions are unchanged. The
      web starts on All and All time, so the two apps differ here
- [x] 6. History (player and partnership, tablet and phone): one Score choice (MP / VP / XIMP, no
      All) at the top beside Data / Graph, used by both views. The Scoring column and its filter go
      from the tablet table, and Score goes from the phone's filter panel. Starts on MP for a
      player and on the pair's most played type for a partnership, as the graph does now. Clear
      filters leaves it alone. Files: `HistoryWithGraph.tsx`, `HistoryList.tsx`,
      `useHistoryFilters.ts`
- [x] 7. `npx tsc --noEmit` passes

Column picker (tablet only; user, 2027-01-01: all tables, every column may be hidden, a hidden
column's filter stays on, columns with a filter set are highlighted). Added to this plan because the
user sent #code again without a #commit first, so both go in one commit.
- [x] 8. `src/constants.ts`: one storage name per table, nine in all (no existing constant covers
      them): `COLUMNS_KEY_PLAYERS`, `_SESSIONS`, `_RANKING_PLAYERS`, `_RANKING_PARTNERS`,
      `_PLAYER_HISTORY`, `_PARTNERSHIP_HISTORY`, `_PARTNERS`, `_STATS`, `_RESULTS`, with values
      `rs7_bt_columns_...`
- [x] 9. `src/components/DataTable.tsx`: a MyColumnPicker button above the table, the choice kept by
      useHiddenColumns; headings, filters and cells drawn from the shown columns; the last shown
      column takes the spare width when none that grows is shown; pale blue
      (MyColumnPicker_highlightDftColor) behind a filter that is set
- [x] 10. Every table passes its storage name; each column with a filter says whether it is set.
      Rankings' minimum sessions counts as set only when changed from its first choice; Players' NZ#
      when a number is typed or Members only is turned off
- [x] 11. `npx tsc --noEmit` passes

## Changes
### src/components/DataTable.tsx
- New filterCellStyle: a filter fills its column, so a dropdown's text has room. Every tablet table
  with filters gets it.

### src/constants.ts
- RANKING_GROUP_DEFAULT ('A') and RANKING_PERIOD_DEFAULT (STATS_PERIOD_RECENT) added.

### src/components/RankingsTab.tsx
- Starts on the two new defaults, tablet and phone. In the published snapshot (MP) that lists 61
  players at 30+ sessions and 118 partnerships at 10+ (All / All time: 5550 and 5664).
- Tablet: Score buttons beside Tournament Type; the scoring box above Avg is gone.
- Tablet: column widths as planned; Club (Players) and Pair (Partnerships) take the spare width.

### src/components/HistoryWithGraph.tsx, src/components/HistoryList.tsx, src/useHistoryFilters.ts
- One Score choice beside Data / Graph, used by both. The Scoring column, its filter and the phone's
  Score filter are gone. Counts ("x of y") are of the scoring type chosen.
- With no sessions of that type the list says "No MP sessions." (or VP, XIMP).
- The published snapshot has 7 sessions with scoring type UNK: History no longer shows them, as
  there is no All. They still show in the Sessions list.

### src/components/ChoiceChips.tsx
- ScoreTypeChips' withAll and SCORE_TYPE_CHOICES_WITH_ALL removed: nothing uses them now.

### package-lock.json
- #reinstall (user, 2027-01-01): rs7-shared-native 1.0.8 -> 1.0.10, which adds MyColumnPicker and
  useHiddenColumns. package.json is unchanged.

### Column picker: src/constants.ts, src/components/DataTable.tsx
- Nine COLUMNS_KEY_... storage names, one per tablet table.
- DataTable: Columns button above the table; hidden columns remembered per table; pale blue behind a
  filter that is set. With every column hidden it says "All columns are hidden.".
- New column settings: isFiltering, and pickerLabel for the popup where the heading is blank
  ("Pair") or used twice ("NZ# (Player 1)", "NZ# (Player 2)").

### Column picker: PlayersTab, SessionsTab, RankingsTab, HistoryList, PartnersTable, SessionResultsTable, src/app/player/[pl_plid].tsx, src/useHistoryFilters.ts
- Each passes its storage name. The checks behind the active filter counts are now named per filter
  (isFiltering), so the count and the highlight use the same check. SessionsTab has no count; its
  checks are on its columns.

## Testing
- [ ] Tablet, Rankings, Players: opens on Tournament Type A and Last 12 months; Score buttons are on
      the Tournament Type row, and nothing is above Avg
- [ ] Sessions shows "30+", Grade and Club show "All"; choose two grades: "2 selected" shows in full
- [ ] Name is narrower, a name of about 20 letters fits on one line, and Club takes the spare width
- [ ] Tap VP and XIMP: the list changes and the minimum sessions goes back to its first choice
- [ ] Partnerships: NZ# and Player 2 sit close to Player 1, names of about 20 letters fit, and
      "Pair ›" opens the pair
- [ ] Players, Sessions and a player's History (tablet): every box under the headings shows its text
- [ ] Player History: Score is at the top beside Data / Graph, there is no Scoring column, and the
      choice stays the same when switching between Data and Graph
- [ ] Set a History filter, change Score, then Clear filters: the filter clears and Score stays
- [ ] Partnership History: starts on the scoring the pair plays most
- [ ] Phone layout: Rankings opens on A and Last 12 months; History has Score at the top and not in
      the filter panel
- [ ] Columns button (tablet) is above all nine tables: Players, Sessions, Rankings Players, Rankings
      Partnerships, Player History, Partnership History, a player's Partners and Player Stats, and a
      session's Results
- [ ] Turn a column off: its heading, filter and cells go, and the button says "Columns · 1 hidden"
- [ ] Hide Club in Rankings Players: Grade, now last, takes the spare width
- [ ] Set a filter: pale blue shows behind its box, and its row in the popup says "filter on"
- [ ] Hide that column: the list stays filtered and the button says "Columns · 1 hidden filter on"
- [ ] Rankings: Sessions turns pale blue only when the minimum is changed from its first choice
- [ ] Players: turn Members only off: NZ# turns pale blue
- [ ] Hide every column: "All columns are hidden." shows, and Show all brings them back
- [ ] Hide the column Partners is sorted by: the order stays the same
- [ ] Close and reopen the app: each table still has its own hidden columns
- [ ] Rankings Partnerships popup lists "NZ# (Player 1)", "NZ# (Player 2)" and "Pair"
- [ ] Phone layout: no Columns button
