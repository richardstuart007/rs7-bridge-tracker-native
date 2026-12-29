//==============================================================================================
//  1) DESCRIPTION
//    snapshotCheck — the check of an attached snapshot file (SQLite), before the app uses it.
//
//    Exports:
//      checkSnapshotDb — checks the file attached under one alias: its texp_export row, then
//                        every table the app reads with every column it reads
//      CheckResult     — { ok: true, data } or { ok: false, error } (a readable message)
//
//  2) NOTES
//    exp_version is checked before anything else, so a file for an older or newer app gets a
//    clear message rather than a list of missing columns. Each table must be present, with
//    every column the app reads (SNAPSHOT_COLUMNS); extra columns and tables are ignored. Values
//    are not checked row by row; the export writes them exactly as stored. Never throws: a
//    failed query (e.g. the empty file db_attach leaves when a file is missing) is a failed
//    check.
//    The alias is always SNAPSHOT_DB_ALIAS or SNAPSHOT_DB_NEW_ALIAS (letters only), so it can
//    be written into the SQL; table and alias names can't be $n placeholders.
//    Copied from rs7-bridgequiz-native's questionSetCheck.ts — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetCheck.ts; table checks by columns list, rows
//                 converted by tableToRows; checkSetList and the per-row checks dropped
//    2026-12-30 — the snapshot is a SQLite file: checkSnapshot (JSON) replaced by
//                 checkSnapshotDb, which checks the attached file's texp_export and each
//                 table's columns (PLAN_read-the-snapshot-from-the-db)
//==============================================================================================

import { table_query } from 'rs7-shared-native/table_query'

import { SNAPSHOT_DB_VERSION } from '@/constants'
import type { table_Export } from '@/types'

export type CheckResult<T> = { ok: true; data: T } | { ok: false; error: string }

const CALLER = 'snapshotCheck'

//
//  The columns the app reads from each table (file format v2)
//
const SNAPSHOT_COLUMNS: Record<string, string[]> = {
  tpl_players: ['pl_plid', 'pl_name', 'pl_player_nzb', 'pl_rank', 'pl_grade', 'pl_rating', 'pl_a_points', 'pl_b_points', 'pl_c_points', 'pl_club_nzb'],
  tse_sessions: ['se_seid', 'se_date', 'se_day_of_week', 'se_score_type', 'se_run_id', 'se_event_name', 'se_tournament', 'se_event_type', 'se_is_summary', 'se_club_nzb'],
  tre_results: ['re_reid', 're_seid', 're_paid', 're_score_value'],
  tpa_partners: ['pa_paid', 'pa_plid1', 'pa_plid2'],
  ta1_player_stats: ['a1_plid', 'a1_group', 'a1_period', 'a1_score_type', 'a1_sessions', 'a1_score_avg', 'a1_score_stddev', 'a1_avg_rank', 'a1_group_total', 'a1_pct_rank'],
  ta2_partner_stats: ['a2_paid', 'a2_group', 'a2_period', 'a2_score_type', 'a2_sessions', 'a2_score_avg', 'a2_score_stddev', 'a2_avg_rank', 'a2_group_total'],
  tcl_clubs: ['cl_club_nzb', 'cl_club'],
  tgr_grades: ['gr_grid', 'gr_grade'],
  trk_ranks: ['rk_rkid', 'rk_rank'],
  tet_event_types: ['et_etid', 'et_event_type']
}

const TABLE_NAMES = Object.keys(SNAPSHOT_COLUMNS)

//----------------------------------------------------------------------------------
//  checkSnapshotDb — checks the snapshot file attached under one alias
//  Params:  alias — the name it is attached under
//  Returns: its texp_export row, or a readable error
//----------------------------------------------------------------------------------
export async function checkSnapshotDb(alias: string): Promise<CheckResult<table_Export>> {
  const exported = await readExportRow(alias)
  if (!exported.ok) return exported
  for (const table of TABLE_NAMES) {
    const error = await tableColumnsError(alias, table)
    if (error !== null) {
      const result: CheckResult<table_Export> = { ok: false, error }
      return result
    }
  }
  return exported
}

//----------------------------------------------------------------------------------
//  readExportRow — reads and checks the texp_export row; exp_version first, for a clear
//  message
//  Params:  alias — the name the file is attached under
//  Returns: the row, or a readable error
//----------------------------------------------------------------------------------
async function readExportRow(alias: string): Promise<CheckResult<table_Export>> {
  const fetched = await table_query({
    caller: CALLER,
    table: 'texp_export',
    query: `SELECT exp_version, exp_exported_at, exp_results_to FROM ${alias}.texp_export LIMIT 1`
  })
  const row = fetched.data[0] as table_Export | undefined
  if (!fetched.ok || row === undefined) {
    const result: CheckResult<table_Export> = { ok: false, error: 'This is not a results file.' }
    return result
  }
  if (row.exp_version !== SNAPSHOT_DB_VERSION) {
    const result: CheckResult<table_Export> = {
      ok: false,
      error: 'These results are for a different version of rs7 Bridge Tracker. Update the app.'
    }
    return result
  }
  const isGood = typeof row.exp_exported_at === 'string' && typeof row.exp_results_to === 'string'
  const result: CheckResult<table_Export> = isGood
    ? { ok: true, data: row }
    : { ok: false, error: 'texp_export: exp_exported_at or exp_results_to is missing or wrong.' }
  return result
}

//----------------------------------------------------------------------------------
//  tableColumnsError — checks one table is present with every column the app reads
//  Params:  alias — the name the file is attached under
//           table — the table name
//  Returns: a readable error, or null when the table is good
//----------------------------------------------------------------------------------
async function tableColumnsError(alias: string, table: string): Promise<string | null> {
  const fetched = await table_query({
    caller: CALLER,
    table,
    query: 'SELECT name FROM pragma_table_info($1, $2)',
    params: [table, alias]
  })
  const columns = fetched.data.map(row => String(row.name))
  if (columns.length === 0) {
    const error = `The file has no ${table} table.`
    return error
  }
  const missing = SNAPSHOT_COLUMNS[table].find(column => !columns.includes(column))
  const error = missing === undefined ? null : `${table}: column ${missing} is missing.`
  return error
}
