//==============================================================================================
//  1) DESCRIPTION
//    Data shapes for the app. Field names match rs7-bridge-tracker's database columns exactly
//    (no aliases). The snapshot file (import format v1, see docs/plans/PLAN_snapshot-prototype.md)
//    is "tables in JSON form": each key is a table name; each table is sent compactly as
//    { columns, rows } and turned back into row objects of these types when it loads.
//
//    table_Export — the snapshot's own row (texp_export; not a database table):
//      exp_version     — file-format version (SNAPSHOT_EXP_VERSION)
//      exp_exported_at — UTC time the snapshot was exported (ISO text)
//      exp_results_to  — the newest session date in the snapshot, 'YYYY-MM-DD' ("Results up to")
//
//    table_Players       — tpl_players (every column except the owner-only pl_tracked)
//    table_Sessions      — tse_sessions
//    table_Results       — tre_results: one row per pair per session; re_score_value is read by
//                          the session's se_score_type
//    table_Partners      — tpa_partners: one row per partnership (pa_plid1, pa_plid2)
//    table_PlayerStats   — ta1_player_stats (without a1_a1id)
//    table_PartnerStats  — ta2_partner_stats (without a2_a2id)
//    table_Clubs, table_Grades, table_Ranks, table_EventTypes — the lookup tables
//
//    SnapshotTable — one table as sent in the file: column names, then one array per row
//
//    SnapshotFile — the whole file as sent: texp_export plus every table as a SnapshotTable
//
//    SnapshotData — the whole file once loaded: texp_export plus every table as row objects
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: import format v1
//==============================================================================================

export type table_Export = {
  exp_version: number
  exp_exported_at: string
  exp_results_to: string
}

export type table_Players = {
  pl_plid: number
  pl_name: string
  pl_player_nzb: number
  pl_rank: string
  pl_grade: string
  pl_rating: number
  pl_a_points: number
  pl_b_points: number
  pl_c_points: number
  pl_club_nzb: number
}

export type table_Sessions = {
  se_seid: number
  se_date: string
  se_day_of_week: string
  se_score_type: string
  se_run_id: number
  se_event_name: string
  se_tournament: string
  se_event_type: string
  se_is_summary: boolean | null
  se_club_nzb: number
}

export type table_Results = {
  re_reid: number
  re_seid: number | null
  re_paid: number
  re_score_value: number | null
}

export type table_Partners = {
  pa_paid: number
  pa_plid1: number
  pa_plid2: number
}

export type table_PlayerStats = {
  a1_plid: number
  a1_group: string
  a1_period: string
  a1_score_type: string
  a1_sessions: number
  a1_score_avg: number
  a1_score_stddev: number | null
  a1_avg_rank: number | null
  a1_group_total: number | null
  a1_pct_rank: number | null
}

export type table_PartnerStats = {
  a2_paid: number
  a2_group: string
  a2_period: string
  a2_score_type: string
  a2_sessions: number
  a2_score_avg: number
  a2_score_stddev: number | null
  a2_avg_rank: number | null
  a2_group_total: number | null
}

export type table_Clubs = {
  cl_club_nzb: number
  cl_club: string
}

export type table_Grades = {
  gr_grid: number
  gr_grade: string
}

export type table_Ranks = {
  rk_rkid: number
  rk_rank: string
}

export type table_EventTypes = {
  et_etid: number
  et_event_type: string
}

export type SnapshotTable = {
  columns: string[]
  rows: unknown[][]
}

export type SnapshotFile = {
  texp_export: table_Export
  tpl_players: SnapshotTable
  tse_sessions: SnapshotTable
  tre_results: SnapshotTable
  tpa_partners: SnapshotTable
  ta1_player_stats: SnapshotTable
  ta2_partner_stats: SnapshotTable
  tcl_clubs: SnapshotTable
  tgr_grades: SnapshotTable
  trk_ranks: SnapshotTable
  tet_event_types: SnapshotTable
}

export type SnapshotData = {
  texp_export: table_Export
  tpl_players: table_Players[]
  tse_sessions: table_Sessions[]
  tre_results: table_Results[]
  tpa_partners: table_Partners[]
  ta1_player_stats: table_PlayerStats[]
  ta2_partner_stats: table_PartnerStats[]
  tcl_clubs: table_Clubs[]
  tgr_grades: table_Grades[]
  trk_ranks: table_Ranks[]
  tet_event_types: table_EventTypes[]
}
