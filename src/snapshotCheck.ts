//==============================================================================================
//  1) DESCRIPTION
//    snapshotCheck — the runtime check of a snapshot file, before the app uses or stores it,
//    and its conversion from the compact form sent ({ columns, rows }) to row objects.
//
//    Exports:
//      checkSnapshot — parses, checks and loads one snapshot file (import format v1)
//      CheckResult   — { ok: true, data } or { ok: false, error } (a readable message)
//
//  2) NOTES
//    exp_version is checked before anything else, so a file for an older or newer app gets a
//    clear message rather than a list of missing columns. Each table must be present, with
//    every column the app reads (SNAPSHOT_COLUMNS) in its columns list; extra columns are
//    ignored. Values are not checked row by row (750,000+ rows would slow every start); the
//    export writes them exactly as stored. Never throws.
//    The size check uses the text's length (one per character), close to its bytes for this
//    mostly-ASCII file, without encoding 29 MB again.
//    Copied from rs7-bridgequiz-native's questionSetCheck.ts — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetCheck.ts; table checks by columns list, rows
//                 converted by tableToRows; checkSetList and the per-row checks dropped
//==============================================================================================

import { SNAPSHOT_EXP_VERSION, SNAPSHOT_MAXBYTES } from '@/constants'
import type { SnapshotData, SnapshotFile } from '@/types'

export type CheckResult<T> = { ok: true; data: T } | { ok: false; error: string }

type Row = Record<string, unknown>

type TableName = Exclude<keyof SnapshotFile, 'texp_export'>

//
//  The columns the app reads from each table (import format v1)
//
const SNAPSHOT_COLUMNS: Record<TableName, string[]> = {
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

const TABLE_NAMES = Object.keys(SNAPSHOT_COLUMNS) as TableName[]

//----------------------------------------------------------------------------------
//  checkSnapshot — parses, checks and loads one snapshot file
//  Params:  text — the file's contents
//  Returns: the loaded data (tables as row objects), or a readable error
//----------------------------------------------------------------------------------
export function checkSnapshot(text: string): CheckResult<SnapshotData> {
  const parsed = parseJson(text)
  if (!parsed.ok) return parsed
  const file = parsed.data
  if (!isRow(file) || !isRow(file.texp_export)) {
    const result: CheckResult<SnapshotData> = { ok: false, error: 'This is not a results file.' }
    return result
  }
  const exportError = exportRowError(file.texp_export)
  const firstError = exportError ?? TABLE_NAMES.map(name => tableShapeError(file[name], name)).find(e => e !== null) ?? null
  if (firstError !== null) {
    const result: CheckResult<SnapshotData> = { ok: false, error: firstError }
    return result
  }
  //
  //  Every table passed: turn each one's rows into objects with the database column names
  //
  const loaded: Row = { texp_export: file.texp_export }
  for (const name of TABLE_NAMES) loaded[name] = tableToRows(file[name] as Row, SNAPSHOT_COLUMNS[name])
  const data = loaded as unknown as SnapshotData
  const result: CheckResult<SnapshotData> = { ok: true, data }
  return result
}

//----------------------------------------------------------------------------------
//  parseJson — size check, then JSON.parse without throwing
//  Params:  text — the file's contents
//  Returns: the parsed value, or a readable error
//----------------------------------------------------------------------------------
function parseJson(text: string): CheckResult<unknown> {
  if (text.length > SNAPSHOT_MAXBYTES) {
    const result: CheckResult<unknown> = { ok: false, error: 'The file is too large.' }
    return result
  }
  try {
    const data: unknown = JSON.parse(text)
    const result: CheckResult<unknown> = { ok: true, data }
    return result
  } catch {
    const result: CheckResult<unknown> = { ok: false, error: 'The file is not valid JSON.' }
    return result
  }
}

//----------------------------------------------------------------------------------
//  exportRowError — checks the texp_export row; exp_version first, for a clear message
//  Params:  row — the row
//  Returns: a readable error, or null when the row is good
//----------------------------------------------------------------------------------
function exportRowError(row: Row): string | null {
  if (row.exp_version !== SNAPSHOT_EXP_VERSION) {
    const error = 'These results are for a different version of rs7 Bridge Tracker. Update the app.'
    return error
  }
  const isGood = isString(row.exp_exported_at) && isString(row.exp_results_to)
  const error = isGood ? null : 'texp_export: exp_exported_at or exp_results_to is missing or wrong.'
  return error
}

//----------------------------------------------------------------------------------
//  tableShapeError — checks one table: { columns, rows }, every needed column present, every
//  row an array
//  Params:  table — the table's value
//           name  — the table name, for the message and its needed columns
//  Returns: a readable error, or null when the table is good
//----------------------------------------------------------------------------------
function tableShapeError(table: unknown, name: TableName): string | null {
  if (!isRow(table) || !Array.isArray(table.columns) || !Array.isArray(table.rows)) {
    const error = `The file has no ${name} table.`
    return error
  }
  const columns = table.columns as unknown[]
  const missing = SNAPSHOT_COLUMNS[name].find(column => !columns.includes(column))
  if (missing !== undefined) {
    const error = `${name}: column ${missing} is missing.`
    return error
  }
  const isAllArrays = (table.rows as unknown[]).every(row => Array.isArray(row))
  const error = isAllArrays ? null : `${name}: a row is not a list of values.`
  return error
}

//----------------------------------------------------------------------------------
//  tableToRows — turns a checked table's rows into objects
//  Params:  table   — the checked { columns, rows }
//           needed  — the columns to keep (SNAPSHOT_COLUMNS for the table)
//  Returns: one object per row, keyed by the database column names
//----------------------------------------------------------------------------------
function tableToRows(table: Row, needed: string[]): Row[] {
  const columns = table.columns as string[]
  const positions = needed.map(column => columns.indexOf(column))
  const rows = (table.rows as unknown[][]).map(values => {
    const row: Row = {}
    for (let i = 0; i < needed.length; i++) row[needed[i]] = values[positions[i]]
    return row
  })
  return rows
}

//----------------------------------------------------------------------------------
//  isRow — a plain object
//  Params:  value — anything
//  Returns: true when value is an object that is not null or an array
//----------------------------------------------------------------------------------
function isRow(value: unknown): value is Row {
  const result = typeof value === 'object' && value !== null && !Array.isArray(value)
  return result
}

//----------------------------------------------------------------------------------
//  isString — a string
//  Params:  value — anything
//  Returns: true when value is a string
//----------------------------------------------------------------------------------
function isString(value: unknown): boolean {
  const result = typeof value === 'string'
  return result
}
