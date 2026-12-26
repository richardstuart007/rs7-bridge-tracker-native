//==============================================================================================
//  1) DESCRIPTION
//    lookupChoices — the filter choices built from the snapshot's lookup tables, shared by the
//    Players list and Rankings so both offer the same lists.
//
//    Exports:
//      rankChoices  — trk_ranks, A–Z (pl_rank values; "No Rank" covers blanks — rankChoice)
//      gradeChoices — tgr_grades, A–Z (pl_grade values)
//      clubChoices  — tcl_clubs by name, A–Z (value: cl_club_nzb as text)
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//==============================================================================================

import type { Choice } from '@/components/ChoiceChips'
import type { SnapshotIndex } from '@/snapshotQueries'

//----------------------------------------------------------------------------------
//  rankChoices — the Rank filter's choices
//  Params:  index — the snapshot
//  Returns: one choice per rk_rank, A–Z
//----------------------------------------------------------------------------------
export function rankChoices(index: SnapshotIndex): Choice<string>[] {
  const choices = index.data.trk_ranks.map(row => ({ value: row.rk_rank, label: row.rk_rank })).sort(byLabel)
  return choices
}

//----------------------------------------------------------------------------------
//  gradeChoices — the Grade filter's choices
//  Params:  index — the snapshot
//  Returns: one choice per gr_grade, A–Z
//----------------------------------------------------------------------------------
export function gradeChoices(index: SnapshotIndex): Choice<string>[] {
  const choices = index.data.tgr_grades.map(row => ({ value: row.gr_grade, label: row.gr_grade })).sort(byLabel)
  return choices
}

//----------------------------------------------------------------------------------
//  clubChoices — the Club filter's choices
//  Params:  index — the snapshot
//  Returns: one choice per club, by cl_club A–Z
//----------------------------------------------------------------------------------
export function clubChoices(index: SnapshotIndex): Choice<string>[] {
  const choices = index.data.tcl_clubs.map(row => ({ value: String(row.cl_club_nzb), label: row.cl_club })).sort(byLabel)
  return choices
}

//----------------------------------------------------------------------------------
//  byLabel — sort order for choices: by their text, A–Z
//  Params:  a, b — two choices
//  Returns: the comparison
//----------------------------------------------------------------------------------
function byLabel(a: Choice<string>, b: Choice<string>): number {
  const order = a.label.localeCompare(b.label)
  return order
}
