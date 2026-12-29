# PLAN_build-the-performance-graphs — rs7-bridge-tracker-native

## Title
build the performance graphs

## Background
Carried on from steps 4–5 of `docs/archive/PLAN_performance-graphs.md`. The design, package and
constants below were agreed there on 2026-12-29. The package (react-native-gifted-charts, with
react-native-svg and expo-linear-gradient) is installed. The Graph tab on the player and
partnership screens is now an empty `GraphPlaceholder` inside `HistoryWithGraph`, and the test
build v0.1.5 already contains the native modules.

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
- **Tablet (shorter side ≥ 720, or the Layout setting):** as the web — 576 high, up to 24 date
  labels, legend whose names open the partner.
- **Phone:** 260 high, up to 6 date labels, no legend (the chips are the legend).

## Constants (agreed 2026-12-29)
| Name | Value | State |
|---|---|---|
| `CHART_SMOOTHING_OPTIONS` | [0, 5, 10, 20, 50] | added |
| `CHART_TOP_N_PRESELECTED` | 5 | added |
| `CHART_X_LABELS_TABLET` | 24 | added |
| `CHART_X_LABELS_PHONE` | 6 | added |
| `CHART_HEIGHT_TABLET` | 576 | already in constants.ts |
| `CHART_HEIGHT_PHONE` | 260 | already in constants.ts |
| `RECENT_FORM_SESSIONS` | 20 (smoothing start) | already in constants.ts |

## Plan
- [x] 1. Re-read the web's `PerformanceChart` in rs7-bridge-tracker (approved earlier for this
      work) to confirm the details above before coding. Confirmed. One web addition since
      the design: sessions flagged as bad data (`se_data_code`, 2026-12-29) are left out on the
      web; the snapshot does not carry that code, so the app can't yet (noted in the component).
- [x] 2. Add the four new chart constants to `src/constants.ts`.
- [x] 3. Build the shared graph component (react-native-gifted-charts) with the tablet / phone
      split, replacing `GraphPlaceholder` in `HistoryWithGraph` on the player and partnership
      screens.
- [x] 4. Check against the web for a few players and pairs; `npx tsc --noEmit` passes.
      `npx tsc --noEmit` passes; the comparison with the web needs the device (in Testing).

## Changes
### src/constants.ts (step 2)
- Added `CHART_SMOOTHING_OPTIONS` [0, 5, 10, 20, 50], `CHART_TOP_N_PRESELECTED` 5,
  `CHART_X_LABELS_TABLET` 24, `CHART_X_LABELS_PHONE` 6 (as the Constants table).

### src/snapshotQueries.ts (step 3)
- `mostPlayedInHistory(rows)`: the most-played scoring type over given History rows (the
  partnership graph's starting choice). `mostPlayedScoreType` now calls it, so the rule is in
  one place.

### src/format.ts (step 3)
- `formatMonthYear`: the graph's date label ('Dec 26', web fmtDate).

### src/useHistoryFilters.ts — new (step 3)
- The History filters and the filtered rows, moved out of HistoryList into a hook held by
  HistoryWithGraph (as the web's page-level useResultsHistory), so the player's graph uses the
  filtered rows and the filters stay set while switching Data / Graph.

### src/components/HistoryList.tsx (step 3)
- Takes the filters through a new `history` prop instead of holding them; Clear filters calls
  the hook's clearFilters and resets the phone's Show more.

### src/components/ColorChip.tsx — new (step 3)
- Small on / off chip filled with the line's colour when on: the "Show on graph:" chips.

### src/components/PerformanceGraph.tsx — new (step 3)
- The web's PerformanceChart: one line per partner for one scoring type (summaries left out),
  best average first, 10 colours, top 5 on at the start; "All partners" line (thick, dark,
  drawn last) on a player's graph; Smooth (rolling average) from RECENT_FORM_SESSIONS; y axis
  not from zero in round steps with horizontal grid lines; heading "Performance Over Time · avg
  x"; chips with averages; footer "N sessions · x of y partners"; "No MP results" / "No
  partners selected".
- A partner's line joins across sessions it missed and runs only from its first to its last
  session.
- Tap or drag on the graph: a pointer line marks the session; when the finger lifts, a box
  under the graph gives date and day, each line's value there (partner for "All partners",
  "actual" when smoothed) and an Open session button (pair highlighted), plus Close.
- Tablet: 576 high, up to 24 date labels, legend (partner names open the player). Phone: 260
  high, up to 6 date labels, no legend.

### src/components/HistoryWithGraph.tsx (step 3)
- Holds the History filters (useHistoryFilters) and the graph's scoring choice (player: MP;
  partnership: the pair's most-played type until chosen); Graph shows the scoring chips and
  PerformanceGraph (player: filtered rows; partnership: all the pair's rows).

### src/app/player/[pl_plid].tsx, src/app/partnership/[pl_plid1]/[pl_plid2].tsx (step 3)
- The phone History now uses HistoryWithGraph too, so the phone has the Data / Graph switch.

### src/components/GraphPlaceholder.tsx — removed (step 3)
- No longer used.

### Check (step 4)
- `npx tsc --noEmit` passes. No new native modules (the chart package was in v0.1.5).

## Testing
- [ ] Install a new test build (the graph code is JavaScript only, but the app must be rebuilt
      to carry it)
- [ ] Tablet player page → Player History → Graph: heading "Performance Over Time · avg x",
      MP chosen, "Show on graph:" with All partners and each partner with its average, the top
      5 partners and All partners on, Smooth on 20 sessions
- [ ] Compare with the web for 2–3 players: same partners in the same order and colours, same
      averages, same line shapes with Smooth 20 and with Off
- [ ] Tap partner chips and the All partners chip on and off; all off shows "No partners
      selected"; the footer count follows
- [ ] Change Smooth (Off / 5 / 10 / 20 / 50): the lines change
- [ ] Switch scoring to VP / XIMP: the graph changes; a type the player hasn't played shows
      "No VP results"
- [ ] Set a History filter on Data (e.g. a club or a from date), switch to Graph: the graph uses
      only those sessions; back to Data, the filter is still set
- [ ] Tap or drag on the graph: a line marks the session; lifting the finger shows the box
      (date, day, values, actual when smoothed, partner on the All line); Open session opens it
      with the pair highlighted; Close hides the box
- [ ] Tablet legend under the graph: a partner name opens that player
- [ ] Date labels under the graph line up with the sessions (at most 24 on the tablet)
- [ ] Tablet partnership → Graph: starts on the pair's most-played scoring type; one line, no
      All partners chip
- [ ] Phone: player and partnership History have the Data / Graph switch; the graph is shorter,
      at most 6 date labels, no legend
- [ ] Note: dragging over the graph moves the pointer rather than scrolling the page — scroll
      outside the graph
