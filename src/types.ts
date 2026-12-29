//==============================================================================================
//  1) DESCRIPTION
//    Data shapes for the app. Field names match rs7-bridge-tracker's database columns exactly
//    (no aliases). The snapshot file is a SQLite file with these tables under the same names
//    (file format v2, exported by rs7-bridge-tracker); a query's rows are turned into these
//    types (e.g. se_is_summary, stored as 1 / 0, becomes true / false).
//
//    table_Export — the snapshot's own row (texp_export; not a table in the web's database):
//      exp_version     — file-format version (SNAPSHOT_DB_VERSION)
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
//    SnapshotLookups — what is read into memory once per snapshot: texp_export and the small
//                      lookup tables the filters' choice lists need
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: import format v1
//    2026-12-30 — SnapshotTable, SnapshotFile and SnapshotData (the JSON file) replaced by
//                 SnapshotLookups (PLAN_read-the-snapshot-from-the-db)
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

export type SnapshotLookups = {
  texp_export: table_Export
  tcl_clubs: table_Clubs[]
  tgr_grades: table_Grades[]
  trk_ranks: table_Ranks[]
  tet_event_types: table_EventTypes[]
}
