# PLAN_use-the-new-shared-components — rs7-bridge-tracker-native

## Title
use the new shared components

## Plan
From the review of rs7-shared-native v1.0.7 (6778873), the five rows suggested in chat on 2026-12-31.
Each replaced local component is checked first against the shared one: anything the local one does
that the shared one doesn't is listed and agreed before it is replaced.

- [x] 1. Keyboard: pass keyboardShouldPersistTaps='handled' to MyScreenScroll on the screens with an
      input (Home, and any other screen holding PlayerSearchBox or FilterInputs), so the first tap on
      a result works with the keyboard open
Agreed 2026-12-31 (from the comparison):
- Steps 2 and 3: replace both pickers and accept the shared look: a taller box with a blue outline, no
  popup heading, a tick and no highlight, no Done or "All (clear)" (the "All" row instead; close
  with × or a tap outside), "N selected", the label above the box on the phone. Filters become
  string[] and the queries use isSelectionFiltering. Search stays on for every multi list
- Step 4: no decimals in any number filter (NZ number, Min sessions, Min rating, Min A points):
  MyInputNumeric's default, whole numbers
- Step 5: FoldBox only → MyListBox collapsible in the tablet panel colours; FilterPanel stays as it is
- While coding (stated in chat): the Smooth dropdown gets a fixed width of 130 (in a row the shared
  box would otherwise shrink); the Player summary heading uses TABLET_COLORS.text (#111827) where
  FoldBox had an inline #1f2937; APP_BAR_COLOR and APP_PALE_COLOR are left in constants.ts though
  now unused (kept parallel with rs7-bridgequiz-native)

- [x] 2. ChoicePicker → MySelect: compare the two, list any differences for agreement, then replace
      ChoicePicker's use(s) with MySelect and remove ChoicePicker.tsx if nothing still uses it
- [x] 3. MultiPicker → MySelectMulti: same — compare (search, ticks, Done, the "All" row, what the box
      shows), agree the differences, replace, remove MultiPicker.tsx if unused
- [x] 4. FilterInputs' number box → MyInputNumeric with decimals (and min/max if wanted), in place of
      MyInput with the number keyboard; update its comment
- [x] 5. FilterPanel and FoldBox → MyListBox collapsible / defaultOpen: compare what each shows (heading
      text, filter counts, start open or closed), agree, replace where it fits
- [x] 6. npx tsc --noEmit, and a local Android bundle (npx expo export:embed into the scratchpad)

Left out unless agreed: MyLoadingMessage for the "Loading…" rows; table_fetch_join (the joined
queries stay on table_query); MyToggle, MyTextarea, MyHelp, MyConfirmDialog lines.

## Changes
### package-lock.json
- From #reinstall: rs7-shared-native resolved to v1.0.7

### src/constants.ts
- SCROLL_KEYBOARD_TAPS = 'handled' (no existing constant covered it), described in the header
- HIGHLIGHT_COLOR's description no longer mentions the pickers

### src/app/index.tsx, player/[pl_plid].tsx, partnership/[pl_plid1]/[pl_plid2].tsx, session/[se_seid].tsx
- MyScreenScroll gets keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS} on every screen with an input:
  Home; player and partnership, phone and tablet (History's text filters, the tablet header's search);
  session, tablet only (the tablet header's search). The loading / not-found screens and the phone
  session screen have no input and are unchanged. Change history lines added

### src/selectionFilter.ts (new)
- selectionFilter(selected, options): the selection, or [] when isSelectionFiltering says it is no
  filter (nothing or everything selected), so MySelectMulti's "All" row means no filter

### src/snapshotQueries.ts
- HistoryFilters, PlayerListFilters, RankPlayersFilters and SessionListFilters: the several-value
  filters are string[] (were Set<string>); .length / .includes in place of .size / .has. Empty
  still means no filter

### src/useHistoryFilters.ts
- The several-value filters are string[]; passed through selectionFilter; activeCount uses
  isSelectionFiltering. historyChoices / sortedChoices moved in from HistoryList, and the hook
  returns choices, as the filters need the option counts

### src/components/HistoryList.tsx
- Day, Scoring and Show: MySelect; Partner, Club, Tournament, Event type: MySelectMulti with search
  (label above the box on the phone, none in the tablet filter row). Choices from history.choices

### src/components/PlayersTab.tsx, RankingsTab.tsx, SessionsTab.tsx
- Rank, grade, club, day, tournament, scoring, summary: MySelectMulti with search; state string[];
  each passed to the query through selectionFilter; the filter counts use isSelectionFiltering
- RankingsTab: tablet Scoring and Min sessions are MySelect; the minimums go in as text and come
  back as numbers (changeMinText)

### src/components/PerformanceGraph.tsx
- Smooth is MySelect (text values, changeSmoothingText), in a 130-wide View

### src/components/FilterInputs.tsx
- NumberInput is MyInputNumeric (whole numbers); the filter is still kept as text, turned into a
  number and back (changeNumber), so the queries are unchanged

### src/app/player/[pl_plid].tsx
- Tablet "Player summary" is a collapsible MyListBox (starts open) in the tablet colours, the lines in
  a View with gap 2

### Removed
- src/components/ChoicePicker.tsx, MultiPicker.tsx, FoldBox.tsx (nothing uses them any more)

### Checks
- npx tsc --noEmit passed; a local Android bundle (npx expo export:embed) built 1456 modules, no errors

## Testing
- [ ] Install the new test APK on the tablet and the phone
- [ ] Home (phone): type in Find a player, then tap a result with the keyboard still open — it opens first time
- [ ] Tablet: type in the header's Find a player on a player / partnership / session page, tap a result with the keyboard open — it opens first time
- [ ] Players (phone): open Filters; Rank, Grade, Club show the label above a box saying "All"; open Club, search, tick two — the box says "2 selected" and the list shrinks; tap "All" — every club shows again and the filter count drops
- [ ] Players (tablet): the Rank / Grade / Club boxes in the filter row work the same; ticking every club by hand also means no filter
- [ ] Players (tablet): type letters into NZ#, Min rating, Min A points, Min sessions — only digits are taken, and the list filters
- [ ] Rankings (tablet): change Scoring and Min sessions in the filter row — the ranking and the minimum change; Grade / Club work as above
- [ ] Sessions (tablet): Day, Tournament, Scoring, Summary, Club filters work; Summary with both ticked shows everything
- [ ] Player History (phone and tablet): Day, Scoring, Show dropdowns and the Partner, Club, Tournament, Event type multi-selects filter the list; Clear filters resets them
- [ ] Player graph (tablet): the Smooth dropdown shows "20 sessions", and choosing Off / 5 / 50 changes the lines
- [ ] Player page (tablet): "Player summary" starts open, tapping its heading folds it away and back
- [ ] A dropdown closes when tapping outside it
- [ ] Owner page: the log's Filters box starts closed
