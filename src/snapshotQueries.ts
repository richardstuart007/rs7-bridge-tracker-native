//==============================================================================================
//  1) DESCRIPTION
//    snapshotQueries — one function per thing a screen shows, each a SQL query on the attached
//    snapshot file (rs7-shared-native's table functions). The phone's equivalent of
//    rs7-bridge-tracker's server queries, so the figures match the web.
//
//    Exports:
//      loadSnapshotIndex  — what is read once per snapshot (SnapshotIndex): texp_export, the
//                           lookup tables, the player and session counts
//      playerByPlid       — one player, or null
//      sessionBySeid      — one session, or null
//      searchPlayers      — players whose pl_name contains the typed text
//      latestEvents       — the newest events (an event's rounds are one row)
//      playerHistory      — a player's (or one pair's) sessions, newest first, with place
//      filterHistory      — the History rows that pass the History filters (in memory)
//      recentForm         — all-time and recent average per scoring type, for a player
//      mostPlayedScoreType — the scoring type a player has played most (Partners' default)
//      mostPlayedInHistory — the same over given History rows (in memory; partnership graph)
//      playerPartners     — one row per partner of a player, for one scoring type
//      playerStats        — a player's ta1 rows
//      listPlayers        — the Players list: every player passing its filters, A–Z
//      rankPlayers        — Rankings, Players: ta1 rows for one group / period / scoring type
//      rankPartners       — Rankings, Partnerships: the same from ta2
//      rankChoice         — the Rank filter choice a pl_rank value belongs to
//      findPaid           — the pa_paid of two players' partnership, or null
//      pairStats          — a partnership's ta2 rows
//      sessionResults     — a session's pairs with their place
//      listSessions       — the tablet's Sessions list: every session passing its filters
//      eventRounds        — every session of the event a session belongs to, in round order
//
//  2) NOTES
//    The snapshot's tables are attached under SNAPSHOT_DB_ALIAS (snapshotStore); the app's own
//    database has none of the same names, so each query names them as they are. Every query is
//    asynchronous: screens load them with useSnapshotQuery. A failed query has been logged by
//    the table function and gives no rows ([] / null).
//    An event is the sessions with the same se_date, se_club_nzb and se_event_name; its rounds
//    are in se_run_id order (web getEventRounds / getLatestEvents).
//    Recent form and partners leave out summary sessions (se_is_summary 1), as the web does;
//    History includes them (the web's Player History shows them with a Summary badge). Places
//    use RANK: tied scores share a place, a null score comes last (web
//    /api/sessions/[id]/results).
//    The Players list, Rankings and History filters copy the web's rules (rs7-bridge-tracker
//    /api/admin/players, /api/rankings, ResultsHistory) — see PLAN_web-parity's Rules. Text
//    filters use LIKE, which ignores case for A–Z only (the JSON version ignored it for every
//    letter); A–Z orders use COLLATE NOCASE.
//    SQLite gives true / false as 1 / 0: sessionFromRow turns se_is_summary back into a boolean.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new (plan step 6)
//    2026-12-26 — History includes summary sessions and gives each row its place and club;
//                 filterHistory, mostPlayedScoreType, listPlayers, rankPlayers, rankPartners
//                 new; playerPartners takes a scoring type and gives the average
//    2026-12-29 — listSessions (tablet Sessions tab); sessionResults gives both players' NZ
//                 numbers (PLAN_performance-graphs step 7c)
//    2026-12-29 — mostPlayedInHistory, which mostPlayedScoreType now calls
//                 (PLAN_build-the-performance-graphs)
//    2026-12-30 — every query is SQL on the attached snapshot file and asynchronous, with the
//                 same name, parameters and rows; buildSnapshotIndex replaced by
//                 loadSnapshotIndex (only texp_export, the lookups and two counts are held);
//                 playerByPlid and sessionBySeid new (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — the several-value filters are string[] (MySelectMulti), empty still meaning no
//                 filter (PLAN_use-the-new-shared-components)
//==============================================================================================

import { table_count } from 'rs7-shared-native/table_count'
import { table_fetch } from 'rs7-shared-native/table_fetch'
import { table_query } from 'rs7-shared-native/table_query'

import {
  FILTER_ALL,
  HISTORY_SUMMARY_ONLY,
  PLAYER_SEARCH_MAX_RESULTS,
  PLAYER_SEARCH_MIN_CHARS,
  RANK_NONE,
  RANK_NONE_VALUES,
  RECENT_FORM_SESSIONS,
  SCORING_TYPES,
  STATS_GROUP_ALL,
  STATS_PERIOD_ALL
} from '@/constants'
import type {
  SnapshotLookups,
  table_Clubs,
  table_EventTypes,
  table_Export,
  table_Grades,
  table_PartnerStats,
  table_Players,
  table_PlayerStats,
  table_Ranks,
  table_Sessions
} from '@/types'

const CALLER = 'snapshotQueries'

//
//  The columns read into table_Players / table_Sessions / the stats types, in one place so
//  every query selects the same ones
//
const PLAYER_COLUMNS = ['pl_plid', 'pl_name', 'pl_player_nzb', 'pl_rank', 'pl_grade', 'pl_rating', 'pl_a_points', 'pl_b_points', 'pl_c_points', 'pl_club_nzb']
const SESSION_COLUMNS = ['se_seid', 'se_date', 'se_day_of_week', 'se_score_type', 'se_run_id', 'se_event_name', 'se_tournament', 'se_event_type', 'se_is_summary', 'se_club_nzb']
const PLAYER_STATS_COLUMNS = ['a1_plid', 'a1_group', 'a1_period', 'a1_score_type', 'a1_sessions', 'a1_score_avg', 'a1_score_stddev', 'a1_avg_rank', 'a1_group_total', 'a1_pct_rank']
const PARTNER_STATS_COLUMNS = ['a2_paid', 'a2_group', 'a2_period', 'a2_score_type', 'a2_sessions', 'a2_score_avg', 'a2_score_stddev', 'a2_avg_rank', 'a2_group_total']

type SqlValue = string | number | null
type Row = Record<string, any>

export type SnapshotIndex = {
  snapshot_id: number
  data: SnapshotLookups
  pl_count: number
  se_count: number
  clubByNzb: Map<number, string>
}

export type EventRow = {
  se_seid: number
  se_date: string
  se_event_name: string
  se_score_type: string
  cl_club: string
  rounds: number
}

export type HistoryRow = {
  session: table_Sessions
  re_paid: number
  re_score_value: number | null
  partner: table_Players | null
  cl_club: string
  place: number | null
  pairs: number
}

//
//  History filters (web ResultsHistory): an empty list or FILTER_ALL means no filter
//
export type HistoryFilters = {
  se_date_from: string
  se_day_of_week: string
  partner_plid: string[]
  se_event_name: string
  se_club_nzb: string[]
  se_tournament: string[]
  se_event_type: string[]
  se_is_summary: string
  se_score_type: string
}

export type RecentFormRow = {
  se_score_type: string
  score_avg: number
  recent_score_avg: number
}

export type PartnerRow = {
  partner: table_Players
  pa_paid: number
  sessions: number
  score_avg: number
  last_se_date: string
}

//
//  Players list filters (web /api/admin/players): text and number boxes are '' when unused;
//  an empty list means no filter
//
export type PlayerListFilters = {
  pl_name: string
  pl_player_nzb: string
  pl_rank: string[]
  pl_grade: string[]
  pl_club_nzb: string[]
  pl_rating_min: string
  pl_a_points_min: string
  a1_sessions_min: string
  members_only: boolean
}

export type PlayerListRow = {
  player: table_Players
  cl_club: string
  a1_sessions: number
  a1_avg_pct: number
}

//
//  Rankings choices and filters (web /api/rankings); myPlids is null when "My players only" is
//  off
//
export type RankingChoice = {
  group: string
  period: string
  score_type: string
  sessions_min: number
}

export type RankPlayersFilters = {
  pl_name: string
  pl_player_nzb: string
  pl_grade: string[]
  pl_club_nzb: string[]
  myPlids: Set<number> | null
}

export type RankPartnersFilters = {
  pl_name1: string
  pl_player_nzb1: string
  pl_name2: string
  pl_player_nzb2: string
  myPlids: Set<number> | null
}

export type RankPlayerRow = {
  player: table_Players
  cl_club: string
  stats: table_PlayerStats
}

export type RankPartnerRow = {
  pa_paid: number
  player1: table_Players
  player2: table_Players
  stats: table_PartnerStats
}

export type Ranking<Row> = {
  rows: Row[]
  group_total: number | null
}

export type SessionResultRow = {
  re_paid: number
  re_score_value: number | null
  place: number
  pl_plid1: number
  pl_name1: string
  pl_plid2: number
  pl_name2: string
  pl_player_nzb1: number
  pl_player_nzb2: number
}

//
//  Sessions list filters (web getSessionsPaged): text boxes are '' when unused; an empty list
//  means no filter
//
export type SessionListFilters = {
  se_date_from: string
  se_day_of_week: string[]
  se_tournament: string[]
  se_score_type: string[]
  se_is_summary: string[]
  se_club_nzb: string[]
  se_event_name: string
}

export type SessionListRow = {
  session: table_Sessions
  cl_club: string
}

//----------------------------------------------------------------------------------
//  loadSnapshotIndex — reads what is held in memory for one attached snapshot
//  Params:  texp_export — the snapshot's export row (checked by snapshotStore)
//  Returns: the SnapshotIndex, with a new snapshot_id so screens reload
//----------------------------------------------------------------------------------
export async function loadSnapshotIndex(texp_export: table_Export): Promise<SnapshotIndex> {
  const clubs = await table_fetch({ caller: CALLER, table: 'tcl_clubs' })
  const grades = await table_fetch({ caller: CALLER, table: 'tgr_grades' })
  const ranks = await table_fetch({ caller: CALLER, table: 'trk_ranks' })
  const eventTypes = await table_fetch({ caller: CALLER, table: 'tet_event_types' })
  const playerCount = await table_count({ caller: CALLER, table: 'tpl_players' })
  const sessionCount = await table_count({ caller: CALLER, table: 'tse_sessions' })
  const tcl_clubs = clubs.data as table_Clubs[]
  const index: SnapshotIndex = {
    snapshot_id: Date.now(),
    data: {
      texp_export,
      tcl_clubs,
      tgr_grades: grades.data as table_Grades[],
      trk_ranks: ranks.data as table_Ranks[],
      tet_event_types: eventTypes.data as table_EventTypes[]
    },
    pl_count: playerCount.ok ? playerCount.data : 0,
    se_count: sessionCount.ok ? sessionCount.data : 0,
    clubByNzb: new Map(tcl_clubs.map(row => [row.cl_club_nzb, row.cl_club]))
  }
  return index
}

//----------------------------------------------------------------------------------
//  playerByPlid — one player
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           pl_plid — the player
//  Returns: the tpl_players row, or null when it isn't in the snapshot
//----------------------------------------------------------------------------------
export async function playerByPlid(index: SnapshotIndex, pl_plid: number): Promise<table_Players | null> {
  const fetched = await table_fetch({
    caller: CALLER,
    table: 'tpl_players',
    columns: PLAYER_COLUMNS,
    whereColumnValuePairs: [{ column: 'pl_plid', value: pl_plid }],
    limit: 1
  })
  const row = fetched.data[0]
  const player = row === undefined ? null : playerFromRow(row, '')
  return player
}

//----------------------------------------------------------------------------------
//  sessionBySeid — one session
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           se_seid — the session
//  Returns: the tse_sessions row, or null when it isn't in the snapshot
//----------------------------------------------------------------------------------
export async function sessionBySeid(index: SnapshotIndex, se_seid: number): Promise<table_Sessions | null> {
  const fetched = await table_fetch({
    caller: CALLER,
    table: 'tse_sessions',
    columns: SESSION_COLUMNS,
    whereColumnValuePairs: [{ column: 'se_seid', value: se_seid }],
    limit: 1
  })
  const row = fetched.data[0]
  const session = row === undefined ? null : sessionFromRow(row)
  return session
}

//----------------------------------------------------------------------------------
//  searchPlayers — players whose name contains the typed text (A–Z any case); names starting
//  with it come first, then A–Z
//  Params:  index — the snapshot
//           text  — what was typed
//  Returns: up to PLAYER_SEARCH_MAX_RESULTS players; [] below PLAYER_SEARCH_MIN_CHARS letters
//----------------------------------------------------------------------------------
export async function searchPlayers(index: SnapshotIndex, text: string): Promise<table_Players[]> {
  const typed = text.trim()
  if (typed.length < PLAYER_SEARCH_MIN_CHARS) return []
  const fetched = await table_query({
    caller: CALLER,
    table: 'tpl_players',
    query:
      `SELECT ${PLAYER_COLUMNS.join(', ')} FROM tpl_players WHERE pl_name LIKE $1 ESCAPE '\\' ` +
      `ORDER BY CASE WHEN pl_name LIKE $2 ESCAPE '\\' THEN 0 ELSE 1 END, pl_name COLLATE NOCASE LIMIT $3`,
    params: [containsPattern(typed), likeEscape(typed) + '%', PLAYER_SEARCH_MAX_RESULTS]
  })
  const players = fetched.data.map(row => playerFromRow(row, ''))
  return players
}

//----------------------------------------------------------------------------------
//  latestEvents — the newest events; opens on the event's summary when it has one, else its
//  first round (web getLatestEvents)
//  Params:  index — the snapshot
//           limit — how many events
//  Returns: newest first (se_date, then the event's highest se_run_id)
//----------------------------------------------------------------------------------
export async function latestEvents(index: SnapshotIndex, limit: number): Promise<EventRow[]> {
  //
  //  ev: one row per event (self-join, so its columns are renamed ev_*); picked: each event's
  //  sessions, its summary first, then by se_run_id
  //
  const fetched = await table_query({
    caller: CALLER,
    table: 'tse_sessions',
    query: `
      WITH ev AS (
        SELECT se_date AS ev_date, se_club_nzb AS ev_club_nzb, se_event_name AS ev_event_name,
               MAX(se_run_id) AS last_run_id,
               SUM(CASE WHEN se_is_summary = 1 THEN 0 ELSE 1 END) AS rounds
        FROM tse_sessions
        GROUP BY se_date, se_club_nzb, se_event_name
        ORDER BY se_date DESC, last_run_id DESC
        LIMIT $1
      ),
      picked AS (
        SELECT se_seid, se_date, se_event_name, se_score_type, se_club_nzb, rounds, last_run_id,
               ROW_NUMBER() OVER (PARTITION BY ev_date, ev_club_nzb, ev_event_name
                                  ORDER BY CASE WHEN se_is_summary = 1 THEN 0 ELSE 1 END, se_run_id) AS pick
        FROM ev JOIN tse_sessions ON se_date = ev_date AND se_club_nzb = ev_club_nzb AND se_event_name IS ev_event_name
      )
      SELECT se_seid, se_date, se_event_name, se_score_type, se_club_nzb, rounds
      FROM picked WHERE pick = 1
      ORDER BY se_date DESC, last_run_id DESC`,
    params: [limit]
  })
  const rows: EventRow[] = fetched.data.map(row => ({
    se_seid: row.se_seid,
    se_date: row.se_date,
    se_event_name: row.se_event_name,
    se_score_type: row.se_score_type,
    cl_club: index.clubByNzb.get(row.se_club_nzb) ?? '',
    rounds: row.rounds
  }))
  return rows
}

//----------------------------------------------------------------------------------
//  playerHistory — a player's sessions, or only those with one partner
//  Params:  index       — the snapshot
//           pl_plid     — the player
//           pl_plid_partner — only this partner's sessions, or null for every partner
//  Returns: one row per session played, summaries included, newest first, each with the
//           pair's place among the session's pairs
//----------------------------------------------------------------------------------
export async function playerHistory(index: SnapshotIndex, pl_plid: number, pl_plid_partner: number | null): Promise<HistoryRow[]> {
  //
  //  my_pairs: the player's partnerships (and the partner in each); ranked: every result of
  //  the sessions they played, with its place and the session's number of pairs
  //
  const fetched = await table_query({
    caller: CALLER,
    table: 'tre_results',
    query: `
      WITH my_pairs AS (
        SELECT pa_paid, partner_plid FROM (
          SELECT pa_paid, CASE WHEN pa_plid1 = $1 THEN pa_plid2 ELSE pa_plid1 END AS partner_plid
          FROM tpa_partners WHERE pa_plid1 = $1 OR pa_plid2 = $1
        )
        WHERE $2 IS NULL OR partner_plid = $2
      ),
      ranked AS (
        SELECT re_seid, re_paid, re_score_value,
               RANK() OVER (PARTITION BY re_seid ORDER BY re_score_value DESC NULLS LAST) AS place,
               COUNT(*) OVER (PARTITION BY re_seid) AS pairs
        FROM tre_results
        WHERE re_seid IN (SELECT re_seid FROM tre_results WHERE re_paid IN (SELECT pa_paid FROM my_pairs))
      )
      SELECT ${SESSION_COLUMNS.join(', ')}, re_paid, re_score_value, place, pairs, ${PLAYER_COLUMNS.join(', ')}
      FROM ranked
      JOIN my_pairs ON pa_paid = re_paid
      JOIN tse_sessions ON se_seid = re_seid
      LEFT JOIN tpl_players ON pl_plid = partner_plid
      ORDER BY se_date DESC, se_run_id DESC`,
    params: [pl_plid, pl_plid_partner]
  })
  const rows: HistoryRow[] = fetched.data.map(row => {
    const session = sessionFromRow(row)
    const historyRow: HistoryRow = {
      session,
      re_paid: row.re_paid,
      re_score_value: row.re_score_value,
      partner: row.pl_plid === null ? null : playerFromRow(row, ''),
      cl_club: index.clubByNzb.get(session.se_club_nzb) ?? '',
      place: row.place,
      pairs: row.pairs
    }
    return historyRow
  })
  return rows
}

//----------------------------------------------------------------------------------
//  filterHistory — the History rows passing every History filter (web ResultsHistory); in
//  memory, over rows already loaded
//  Params:  rows    — the rows (playerHistory)
//           filters — the filter values; empty / FILTER_ALL means that filter is off
//  Returns: the rows that pass, in the same order
//----------------------------------------------------------------------------------
export function filterHistory(rows: HistoryRow[], filters: HistoryFilters): HistoryRow[] {
  const eventText = filters.se_event_name.trim().toLowerCase()
  const passing = rows.filter(row => {
    const session = row.session
    const partnerPlid = row.partner === null ? '' : String(row.partner.pl_plid)
    //
    //  The tournament group is the letter ending se_tournament (web: /[ABC]$/i)
    //
    const group = (session.se_tournament ?? '').match(/[ABC]$/i)?.[0]?.toUpperCase() ?? ''
    const passes =
      (filters.se_date_from === '' || session.se_date.slice(0, 10) >= filters.se_date_from) &&
      (filters.se_day_of_week === FILTER_ALL || session.se_day_of_week === filters.se_day_of_week) &&
      (filters.partner_plid.length === 0 || filters.partner_plid.includes(partnerPlid)) &&
      (eventText === '' || (session.se_event_name ?? '').toLowerCase().includes(eventText)) &&
      (filters.se_club_nzb.length === 0 || filters.se_club_nzb.includes(String(session.se_club_nzb))) &&
      (filters.se_tournament.length === 0 || filters.se_tournament.includes(group)) &&
      (filters.se_event_type.length === 0 || filters.se_event_type.includes(session.se_event_type)) &&
      (filters.se_is_summary === FILTER_ALL ||
        (filters.se_is_summary === HISTORY_SUMMARY_ONLY ? session.se_is_summary === true : session.se_is_summary !== true)) &&
      (filters.se_score_type === FILTER_ALL || session.se_score_type === filters.se_score_type)
    return passes
  })
  return passing
}

//----------------------------------------------------------------------------------
//  recentForm — per scoring type: the all-time average and the average of the latest
//  RECENT_FORM_SESSIONS sessions (web getRecentForm)
//  Params:  index   — the snapshot
//           pl_plid — the player
//  Returns: one row per scoring type played, in SCORING_TYPES order
//----------------------------------------------------------------------------------
export async function recentForm(index: SnapshotIndex, pl_plid: number): Promise<RecentFormRow[]> {
  //
  //  Summary sessions are left out, as the web's recent form does
  //
  const allRows = await playerHistory(index, pl_plid, null)
  const history = allRows.filter(row => row.session.se_is_summary !== true)
  const rows: RecentFormRow[] = []
  for (const se_score_type of SCORING_TYPES) {
    const scores = history
      .filter(row => row.session.se_score_type === se_score_type && row.re_score_value !== null)
      .map(row => row.re_score_value as number)
    if (scores.length === 0) continue
    rows.push({
      se_score_type,
      score_avg: average(scores),
      recent_score_avg: average(scores.slice(0, RECENT_FORM_SESSIONS))
    })
  }
  return rows
}

//----------------------------------------------------------------------------------
//  mostPlayedScoreType — the scoring type a player has the most sessions in (summaries left
//  out), the Partners list's starting choice (web mostPlayedScoreType)
//  Params:  index   — the snapshot
//           pl_plid — the player
//  Returns: the scoring type; ties go to the first in SCORING_TYPES; MP when none played
//----------------------------------------------------------------------------------
export async function mostPlayedScoreType(index: SnapshotIndex, pl_plid: number): Promise<string> {
  const history = await playerHistory(index, pl_plid, null)
  const best = mostPlayedInHistory(history)
  return best
}

//----------------------------------------------------------------------------------
//  mostPlayedInHistory — the scoring type with the most History rows (summaries left out);
//  the partnership graph's starting choice (web mostPlayedScoreType over the pair's results)
//  Params:  rows — History rows (playerHistory)
//  Returns: the scoring type; ties go to the first in SCORING_TYPES; MP when none played
//----------------------------------------------------------------------------------
export function mostPlayedInHistory(rows: HistoryRow[]): string {
  const counts = new Map<string, number>()
  for (const row of rows) {
    if (row.session.se_is_summary === true) continue
    counts.set(row.session.se_score_type, (counts.get(row.session.se_score_type) ?? 0) + 1)
  }
  let best: string = SCORING_TYPES[0]
  for (const se_score_type of SCORING_TYPES) {
    if ((counts.get(se_score_type) ?? 0) > (counts.get(best) ?? 0)) best = se_score_type
  }
  return best
}

//----------------------------------------------------------------------------------
//  playerPartners — one row per partner a player has played with in one scoring type:
//  sessions, average and last date (web PartnersTable buildPartners)
//  Params:  index         — the snapshot
//           pl_plid       — the player
//           se_score_type — the scoring type
//  Returns: the rows, unsorted (the screen sorts them); summaries left out; a null score
//           counts as 0 in the average, as on the web
//----------------------------------------------------------------------------------
export async function playerPartners(index: SnapshotIndex, pl_plid: number, se_score_type: string): Promise<PartnerRow[]> {
  const fetched = await table_query({
    caller: CALLER,
    table: 'tre_results',
    query: `
      WITH my_pairs AS (
        SELECT pa_paid, CASE WHEN pa_plid1 = $1 THEN pa_plid2 ELSE pa_plid1 END AS partner_plid
        FROM tpa_partners WHERE pa_plid1 = $1 OR pa_plid2 = $1
      )
      SELECT pa_paid, ${PLAYER_COLUMNS.join(', ')}, COUNT(*) AS sessions,
             AVG(COALESCE(re_score_value, 0)) AS score_avg, MAX(se_date) AS last_se_date
      FROM my_pairs
      JOIN tre_results ON re_paid = pa_paid
      JOIN tse_sessions ON se_seid = re_seid
      JOIN tpl_players ON pl_plid = partner_plid
      WHERE se_is_summary IS NOT 1 AND se_score_type = $2
      GROUP BY pa_paid`,
    params: [pl_plid, se_score_type]
  })
  const rows: PartnerRow[] = fetched.data.map(row => ({
    partner: playerFromRow(row, ''),
    pa_paid: row.pa_paid,
    sessions: row.sessions,
    score_avg: row.score_avg,
    last_se_date: row.last_se_date
  }))
  return rows
}

//----------------------------------------------------------------------------------
//  playerStats — a player's precomputed stats (ta1)
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           pl_plid — the player
//  Returns: the rows by scoring type, period (all first) and group
//----------------------------------------------------------------------------------
export async function playerStats(index: SnapshotIndex, pl_plid: number): Promise<table_PlayerStats[]> {
  const fetched = await table_fetch({
    caller: CALLER,
    table: 'ta1_player_stats',
    columns: PLAYER_STATS_COLUMNS,
    whereColumnValuePairs: [{ column: 'a1_plid', value: pl_plid }]
  })
  const rows = fetched.data as table_PlayerStats[]
  rows.sort((a, b) => statsOrder(a.a1_score_type, a.a1_period, a.a1_group, b.a1_score_type, b.a1_period, b.a1_group))
  return rows
}

//----------------------------------------------------------------------------------
//  findPaid — the partnership of two players
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           pl_plid1, pl_plid2 — the two players, either order
//  Returns: its pa_paid, or null when they have no partnership
//----------------------------------------------------------------------------------
export async function findPaid(index: SnapshotIndex, pl_plid1: number, pl_plid2: number): Promise<number | null> {
  const fetched = await table_query({
    caller: CALLER,
    table: 'tpa_partners',
    query: 'SELECT pa_paid FROM tpa_partners WHERE (pa_plid1 = $1 AND pa_plid2 = $2) OR (pa_plid1 = $2 AND pa_plid2 = $1) LIMIT 1',
    params: [pl_plid1, pl_plid2]
  })
  const pa_paid: number | null = fetched.data[0]?.pa_paid ?? null
  return pa_paid
}

//----------------------------------------------------------------------------------
//  pairStats — a partnership's precomputed stats (ta2)
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           pa_paid — the partnership
//  Returns: the rows by scoring type, period (all first) and group
//----------------------------------------------------------------------------------
export async function pairStats(index: SnapshotIndex, pa_paid: number): Promise<table_PartnerStats[]> {
  const fetched = await table_fetch({
    caller: CALLER,
    table: 'ta2_partner_stats',
    columns: PARTNER_STATS_COLUMNS,
    whereColumnValuePairs: [{ column: 'a2_paid', value: pa_paid }]
  })
  const rows = fetched.data as table_PartnerStats[]
  rows.sort((a, b) => statsOrder(a.a2_score_type, a.a2_period, a.a2_group, b.a2_score_type, b.a2_period, b.a2_group))
  return rows
}

//----------------------------------------------------------------------------------
//  sessionResults — a session's pairs, best score first, with their place
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           se_seid — the session
//  Returns: one row per pair; tied scores share a place, a null score comes last
//----------------------------------------------------------------------------------
export async function sessionResults(index: SnapshotIndex, se_seid: number): Promise<SessionResultRow[]> {
  //
  //  tpl_players appears twice (one per player of the pair), so its columns are named p1. / p2.
  //
  const fetched = await table_query({
    caller: CALLER,
    table: 'tre_results',
    query: `
      SELECT re_paid, re_score_value,
             RANK() OVER (ORDER BY re_score_value DESC NULLS LAST) AS place,
             pa_plid1, pa_plid2,
             p1.pl_name AS pl_name1, p2.pl_name AS pl_name2,
             p1.pl_player_nzb AS pl_player_nzb1, p2.pl_player_nzb AS pl_player_nzb2
      FROM tre_results
      LEFT JOIN tpa_partners ON pa_paid = re_paid
      LEFT JOIN tpl_players p1 ON p1.pl_plid = pa_plid1
      LEFT JOIN tpl_players p2 ON p2.pl_plid = pa_plid2
      WHERE re_seid = $1
      ORDER BY place, re_reid`,
    params: [se_seid]
  })
  const rows: SessionResultRow[] = fetched.data.map(row => ({
    re_paid: row.re_paid,
    re_score_value: row.re_score_value,
    place: row.place,
    pl_plid1: row.pa_plid1 ?? 0,
    pl_name1: row.pl_name1 ?? '',
    pl_plid2: row.pa_plid2 ?? 0,
    pl_name2: row.pl_name2 ?? '',
    pl_player_nzb1: row.pl_player_nzb1 ?? 0,
    pl_player_nzb2: row.pl_player_nzb2 ?? 0
  }))
  return rows
}

//----------------------------------------------------------------------------------
//  listSessions — the tablet's Sessions list (web getSessionsPaged): every session passing
//  the filters
//  Params:  index   — the snapshot
//           filters — the Sessions filters; se_is_summary holds HISTORY_SUMMARY_ONLY and / or
//                     HISTORY_SESSIONS_ONLY (both or neither = no filter)
//  Returns: the rows, newest first (se_date, then se_run_id)
//----------------------------------------------------------------------------------
export async function listSessions(index: SnapshotIndex, filters: SessionListFilters): Promise<SessionListRow[]> {
  const params: SqlValue[] = []
  const conditions: string[] = []
  const eventText = filters.se_event_name.trim()
  const dateFrom = filters.se_date_from.trim()
  const summaryOnly = filters.se_is_summary.length === 1 && filters.se_is_summary.includes(HISTORY_SUMMARY_ONLY)
  const sessionsOnly = filters.se_is_summary.length === 1 && !filters.se_is_summary.includes(HISTORY_SUMMARY_ONLY)
  if (dateFrom !== '') conditions.push(`SUBSTR(se_date, 1, 10) >= ${addParam(params, dateFrom)}`)
  if (filters.se_day_of_week.length > 0) conditions.push(`se_day_of_week IN ${addList(params, [...filters.se_day_of_week])}`)
  //
  //  The tournament group is the last letter of se_tournament (web: RIGHT(se_tournament, 1))
  //
  if (filters.se_tournament.length > 0) {
    conditions.push(`UPPER(SUBSTR(COALESCE(se_tournament, ''), -1)) IN ${addList(params, [...filters.se_tournament])}`)
  }
  if (filters.se_score_type.length > 0) conditions.push(`se_score_type IN ${addList(params, [...filters.se_score_type])}`)
  if (summaryOnly) conditions.push('se_is_summary = 1')
  if (sessionsOnly) conditions.push('se_is_summary IS NOT 1')
  if (filters.se_club_nzb.length > 0) conditions.push(`se_club_nzb IN ${addList(params, [...filters.se_club_nzb].map(Number))}`)
  if (eventText !== '') conditions.push(`se_event_name LIKE ${addParam(params, containsPattern(eventText))} ESCAPE '\\'`)
  const fetched = await table_query({
    caller: CALLER,
    table: 'tse_sessions',
    query: `SELECT ${SESSION_COLUMNS.join(', ')} FROM tse_sessions ${whereClause(conditions)} ORDER BY se_date DESC, se_run_id DESC`,
    params
  })
  const rows: SessionListRow[] = fetched.data.map(row => {
    const session = sessionFromRow(row)
    const listRow = { session, cl_club: index.clubByNzb.get(session.se_club_nzb) ?? '' }
    return listRow
  })
  return rows
}

//----------------------------------------------------------------------------------
//  listPlayers — the Players list (web /api/admin/players): every player passing the
//  filters, with their all-groups all-time MP average and total sessions
//  Params:  index   — the snapshot
//           filters — the Players filters
//  Returns: the rows, by pl_name A–Z
//----------------------------------------------------------------------------------
export async function listPlayers(index: SnapshotIndex, filters: PlayerListFilters): Promise<PlayerListRow[]> {
  //
  //  Web: SUM(a1_sessions) and the MP a1_score_avg over the all-groups, all-time rows
  //
  const params: SqlValue[] = ['MP', STATS_GROUP_ALL, STATS_PERIOD_ALL]
  const conditions: string[] = []
  const nameText = filters.pl_name.trim()
  const nzbText = filters.pl_player_nzb.trim()
  const ratingMin = numberOrNull(filters.pl_rating_min)
  const aPointsMin = numberOrNull(filters.pl_a_points_min)
  const sessionsMin = numberOrNull(filters.a1_sessions_min)
  if (nameText !== '') conditions.push(`pl_name LIKE ${addParam(params, containsPattern(nameText))} ESCAPE '\\'`)
  if (nzbText !== '') conditions.push(`CAST(pl_player_nzb AS TEXT) LIKE ${addParam(params, containsPattern(nzbText))} ESCAPE '\\'`)
  if (filters.members_only) conditions.push('pl_player_nzb > 0')
  if (filters.pl_rank.length > 0) conditions.push(`${rankChoiceSql(params, 'pl_rank')} IN ${addList(params, [...filters.pl_rank])}`)
  if (filters.pl_grade.length > 0) conditions.push(`pl_grade IN ${addList(params, [...filters.pl_grade])}`)
  if (filters.pl_club_nzb.length > 0) conditions.push(`pl_club_nzb IN ${addList(params, [...filters.pl_club_nzb].map(Number))}`)
  if (ratingMin !== null) conditions.push(`pl_rating >= ${addParam(params, ratingMin)}`)
  if (aPointsMin !== null) conditions.push(`pl_a_points >= ${addParam(params, aPointsMin)}`)
  const having = sessionsMin === null ? '' : `HAVING COALESCE(SUM(a1_sessions), 0) >= ${addParam(params, sessionsMin)}`
  const fetched = await table_query({
    caller: CALLER,
    table: 'tpl_players',
    query: `
      SELECT ${PLAYER_COLUMNS.join(', ')},
             COALESCE(SUM(a1_sessions), 0) AS a1_sessions,
             COALESCE(MAX(CASE WHEN a1_score_type = $1 THEN a1_score_avg END), 0) AS a1_avg_pct
      FROM tpl_players
      LEFT JOIN ta1_player_stats ON a1_plid = pl_plid AND a1_group = $2 AND a1_period = $3
      ${whereClause(conditions)}
      GROUP BY pl_plid
      ${having}
      ORDER BY pl_name COLLATE NOCASE`,
    params
  })
  const rows: PlayerListRow[] = fetched.data.map(row => {
    const player = playerFromRow(row, '')
    const listRow = {
      player,
      cl_club: index.clubByNzb.get(player.pl_club_nzb) ?? '',
      a1_sessions: row.a1_sessions,
      a1_avg_pct: row.a1_avg_pct
    }
    return listRow
  })
  return rows
}

//----------------------------------------------------------------------------------
//  rankPlayers — Rankings, Players (web /api/rankings): the ta1 rows for one group, period
//  and scoring type with at least the minimum sessions, passing the filters
//  Params:  index   — the snapshot
//           choice  — group, period, scoring type and minimum sessions
//           filters — name, NZ number, grade, club, My players only
//  Returns: the rows by a1_score_avg, highest first, and the group's stored total
//----------------------------------------------------------------------------------
export async function rankPlayers(index: SnapshotIndex, choice: RankingChoice, filters: RankPlayersFilters): Promise<Ranking<RankPlayerRow>> {
  const params: SqlValue[] = [choice.group, choice.period, choice.score_type, choice.sessions_min]
  const conditions: string[] = ['a1_group = $1', 'a1_period = $2', 'a1_score_type = $3', 'a1_sessions >= $4']
  const nameText = filters.pl_name.trim()
  const nzbText = filters.pl_player_nzb.trim()
  if (nameText !== '') conditions.push(`pl_name LIKE ${addParam(params, containsPattern(nameText))} ESCAPE '\\'`)
  if (nzbText !== '') conditions.push(`CAST(pl_player_nzb AS TEXT) LIKE ${addParam(params, containsPattern(nzbText))} ESCAPE '\\'`)
  if (filters.pl_grade.length > 0) conditions.push(`pl_grade IN ${addList(params, [...filters.pl_grade])}`)
  if (filters.pl_club_nzb.length > 0) conditions.push(`pl_club_nzb IN ${addList(params, [...filters.pl_club_nzb].map(Number))}`)
  if (filters.myPlids !== null) conditions.push(`pl_plid IN ${addList(params, [...filters.myPlids])}`)
  const fetched = await table_query({
    caller: CALLER,
    table: 'ta1_player_stats',
    query: `
      SELECT ${PLAYER_STATS_COLUMNS.join(', ')}, ${PLAYER_COLUMNS.join(', ')}
      FROM ta1_player_stats JOIN tpl_players ON pl_plid = a1_plid
      ${whereClause(conditions)}
      ORDER BY a1_score_avg DESC`,
    params
  })
  const rows: RankPlayerRow[] = fetched.data.map(row => {
    const player = playerFromRow(row, '')
    const rankRow = { player, cl_club: index.clubByNzb.get(player.pl_club_nzb) ?? '', stats: pickColumns(row, PLAYER_STATS_COLUMNS) as table_PlayerStats }
    return rankRow
  })
  const group_total = await groupTotal('ta1_player_stats', 'a1', choice)
  const ranking = { rows, group_total }
  return ranking
}

//----------------------------------------------------------------------------------
//  rankPartners — Rankings, Partnerships (web /api/rankings): the ta2 rows for one group,
//  period and scoring type with at least the minimum sessions, passing the filters. Player 1
//  is the pair's name that comes first A–Z, however the pair is stored
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           choice  — group, period, scoring type and minimum sessions
//           filters — each player's name and NZ number, My players only (either player)
//  Returns: the rows by a2_score_avg, highest first, and the group's stored total
//----------------------------------------------------------------------------------
export async function rankPartners(index: SnapshotIndex, choice: RankingChoice, filters: RankPartnersFilters): Promise<Ranking<RankPartnerRow>> {
  const params: SqlValue[] = [choice.group, choice.period, choice.score_type, choice.sessions_min]
  const conditions: string[] = []
  const name1Text = filters.pl_name1.trim()
  const nzb1Text = filters.pl_player_nzb1.trim()
  const name2Text = filters.pl_name2.trim()
  const nzb2Text = filters.pl_player_nzb2.trim()
  if (name1Text !== '') conditions.push(`p1.pl_name LIKE ${addParam(params, containsPattern(name1Text))} ESCAPE '\\'`)
  if (nzb1Text !== '') conditions.push(`CAST(p1.pl_player_nzb AS TEXT) LIKE ${addParam(params, containsPattern(nzb1Text))} ESCAPE '\\'`)
  if (name2Text !== '') conditions.push(`p2.pl_name LIKE ${addParam(params, containsPattern(name2Text))} ESCAPE '\\'`)
  if (nzb2Text !== '') conditions.push(`CAST(p2.pl_player_nzb AS TEXT) LIKE ${addParam(params, containsPattern(nzb2Text))} ESCAPE '\\'`)
  if (filters.myPlids !== null) {
    const myList1 = addList(params, [...filters.myPlids])
    const myList2 = addList(params, [...filters.myPlids])
    conditions.push(`(p1.pl_plid IN ${myList1} OR p2.pl_plid IN ${myList2})`)
  }
  //
  //  ordered: the stats rows with the pair's players in name order (plid1 first A–Z);
  //  tpl_players then appears twice, so its columns are named p1. / p2. and given 1 / 2
  //
  const playerColumns = [
    ...PLAYER_COLUMNS.map(column => `p1.${column} AS ${column}1`),
    ...PLAYER_COLUMNS.map(column => `p2.${column} AS ${column}2`)
  ].join(', ')
  const fetched = await table_query({
    caller: CALLER,
    table: 'ta2_partner_stats',
    query: `
      WITH ordered AS (
        SELECT ${PARTNER_STATS_COLUMNS.join(', ')},
               CASE WHEN s1.pl_name <= s2.pl_name THEN pa_plid1 ELSE pa_plid2 END AS plid1,
               CASE WHEN s1.pl_name <= s2.pl_name THEN pa_plid2 ELSE pa_plid1 END AS plid2
        FROM ta2_partner_stats
        JOIN tpa_partners ON pa_paid = a2_paid
        JOIN tpl_players s1 ON s1.pl_plid = pa_plid1
        JOIN tpl_players s2 ON s2.pl_plid = pa_plid2
        WHERE a2_group = $1 AND a2_period = $2 AND a2_score_type = $3 AND a2_sessions >= $4
      )
      SELECT ${PARTNER_STATS_COLUMNS.join(', ')}, ${playerColumns}
      FROM ordered
      JOIN tpl_players p1 ON p1.pl_plid = plid1
      JOIN tpl_players p2 ON p2.pl_plid = plid2
      ${whereClause(conditions)}
      ORDER BY a2_score_avg DESC`,
    params
  })
  const rows: RankPartnerRow[] = fetched.data.map(row => ({
    pa_paid: row.a2_paid,
    player1: playerFromRow(row, '1'),
    player2: playerFromRow(row, '2'),
    stats: pickColumns(row, PARTNER_STATS_COLUMNS) as table_PartnerStats
  }))
  const group_total = await groupTotal('ta2_partner_stats', 'a2', choice)
  const ranking = { rows, group_total }
  return ranking
}

//----------------------------------------------------------------------------------
//  rankChoice — the Rank filter choice a pl_rank value belongs to: RANK_NONE_VALUES (any case)
//  count as RANK_NONE (web normalizeRank)
//  Params:  pl_rank — the stored rank
//  Returns: the choice
//----------------------------------------------------------------------------------
export function rankChoice(pl_rank: string): string {
  const choice = RANK_NONE_VALUES.includes((pl_rank ?? '').toLowerCase()) ? RANK_NONE : pl_rank
  return choice
}

//----------------------------------------------------------------------------------
//  eventRounds — every session of the event a session belongs to, the summary included
//  Params:  index   — the snapshot (not read: there for the same call shape as the others)
//           se_seid — any session of the event
//  Returns: the sessions in se_run_id order; [] when the session is unknown
//----------------------------------------------------------------------------------
export async function eventRounds(index: SnapshotIndex, se_seid: number): Promise<table_Sessions[]> {
  //
  //  Self-join: s is each round, e the session given
  //
  const fetched = await table_query({
    caller: CALLER,
    table: 'tse_sessions',
    query: `
      SELECT ${SESSION_COLUMNS.map(column => 's.' + column).join(', ')}
      FROM tse_sessions s
      JOIN tse_sessions e ON e.se_seid = $1
        AND s.se_date = e.se_date AND s.se_club_nzb = e.se_club_nzb AND s.se_event_name IS e.se_event_name
      ORDER BY s.se_run_id`,
    params: [se_seid]
  })
  const rounds = fetched.data.map(sessionFromRow)
  return rounds
}

//----------------------------------------------------------------------------------
//  groupTotal — the stored group total for one group, period and scoring type: the first
//  row's that has one (web: the same for every row of the group)
//  Params:  table  — ta1_player_stats or ta2_partner_stats
//           prefix — its column prefix, 'a1' or 'a2'
//           choice — group, period and scoring type
//  Returns: the total, or null when no row has one
//----------------------------------------------------------------------------------
async function groupTotal(table: string, prefix: string, choice: RankingChoice): Promise<number | null> {
  const fetched = await table_fetch({
    caller: CALLER,
    table,
    columns: [`${prefix}_group_total`],
    whereColumnValuePairs: [
      { column: `${prefix}_group`, value: choice.group },
      { column: `${prefix}_period`, value: choice.period },
      { column: `${prefix}_score_type`, value: choice.score_type },
      { column: `${prefix}_group_total`, value: null, operator: 'IS NOT NULL' }
    ],
    limit: 1
  })
  const total: number | null = fetched.data[0]?.[`${prefix}_group_total`] ?? null
  return total
}

//----------------------------------------------------------------------------------
//  playerFromRow — a tpl_players row out of a query row
//  Params:  row    — the query row
//           suffix — '' for the plain column names, '1' / '2' for a pair's players
//  Returns: the table_Players
//----------------------------------------------------------------------------------
function playerFromRow(row: Row, suffix: string): table_Players {
  const player: table_Players = {
    pl_plid: row['pl_plid' + suffix],
    pl_name: row['pl_name' + suffix],
    pl_player_nzb: row['pl_player_nzb' + suffix],
    pl_rank: row['pl_rank' + suffix],
    pl_grade: row['pl_grade' + suffix],
    pl_rating: row['pl_rating' + suffix],
    pl_a_points: row['pl_a_points' + suffix],
    pl_b_points: row['pl_b_points' + suffix],
    pl_c_points: row['pl_c_points' + suffix],
    pl_club_nzb: row['pl_club_nzb' + suffix]
  }
  return player
}

//----------------------------------------------------------------------------------
//  sessionFromRow — a tse_sessions row out of a query row; se_is_summary 1 / 0 becomes
//  true / false
//  Params:  row — the query row
//  Returns: the table_Sessions
//----------------------------------------------------------------------------------
function sessionFromRow(row: Row): table_Sessions {
  const session = pickColumns(row, SESSION_COLUMNS) as table_Sessions
  session.se_is_summary = row.se_is_summary === null ? null : row.se_is_summary === 1
  return session
}

//----------------------------------------------------------------------------------
//  pickColumns — some columns of a query row, as a new object
//  Params:  row     — the query row
//           columns — the column names
//  Returns: the object
//----------------------------------------------------------------------------------
function pickColumns(row: Row, columns: string[]): Row {
  const picked: Row = {}
  for (const column of columns) picked[column] = row[column]
  return picked
}

//----------------------------------------------------------------------------------
//  addParam — adds a value to a query's parameters
//  Params:  params — the parameters so far (changed)
//           value  — the value
//  Returns: its placeholder ($n)
//----------------------------------------------------------------------------------
function addParam(params: SqlValue[], value: SqlValue): string {
  params.push(value)
  const placeholder = '$' + params.length
  return placeholder
}

//----------------------------------------------------------------------------------
//  addList — adds a list of values to a query's parameters, for IN
//  Params:  params — the parameters so far (changed)
//           values — the values
//  Returns: '($n, $m, ...)'; '(NULL)' (matches nothing) when the list is empty
//----------------------------------------------------------------------------------
function addList(params: SqlValue[], values: SqlValue[]): string {
  if (values.length === 0) return '(NULL)'
  const list = '(' + values.map(value => addParam(params, value)).join(', ') + ')'
  return list
}

//----------------------------------------------------------------------------------
//  rankChoiceSql — rankChoice as SQL: RANK_NONE_VALUES (any case) count as RANK_NONE
//  Params:  params — the parameters so far (changed)
//           column — the rank column
//  Returns: the SQL expression
//----------------------------------------------------------------------------------
function rankChoiceSql(params: SqlValue[], column: string): string {
  const noneList = addList(params, RANK_NONE_VALUES)
  const sql = `(CASE WHEN LOWER(COALESCE(${column}, '')) IN ${noneList} THEN ${addParam(params, RANK_NONE)} ELSE ${column} END)`
  return sql
}

//----------------------------------------------------------------------------------
//  whereClause — joins conditions into a WHERE clause
//  Params:  conditions — the conditions, all to be true
//  Returns: 'WHERE a AND b', or '' when there are none
//----------------------------------------------------------------------------------
function whereClause(conditions: string[]): string {
  const clause = conditions.length === 0 ? '' : 'WHERE ' + conditions.join(' AND ')
  return clause
}

//----------------------------------------------------------------------------------
//  likeEscape — typed text made safe for LIKE: % _ and \ match only themselves
//  Params:  text — the typed text
//  Returns: the escaped text (used with ESCAPE '\')
//----------------------------------------------------------------------------------
function likeEscape(text: string): string {
  const escaped = text.replace(/[\\%_]/g, character => '\\' + character)
  return escaped
}

//----------------------------------------------------------------------------------
//  containsPattern — a LIKE pattern for "contains the typed text"
//  Params:  text — the typed text
//  Returns: '%text%', escaped
//----------------------------------------------------------------------------------
function containsPattern(text: string): string {
  const pattern = '%' + likeEscape(text) + '%'
  return pattern
}

//----------------------------------------------------------------------------------
//  numberOrNull — a filter box's number, or null when it is empty or not a number
//  Params:  text — what was typed
//  Returns: the number, or null
//----------------------------------------------------------------------------------
function numberOrNull(text: string): number | null {
  const trimmed = text.trim()
  const value = trimmed === '' ? null : Number(trimmed)
  const result = value === null || Number.isNaN(value) ? null : value
  return result
}

//----------------------------------------------------------------------------------
//  average — the mean of some numbers
//  Params:  values — at least one number
//  Returns: the mean
//----------------------------------------------------------------------------------
function average(values: number[]): number {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  return mean
}

//----------------------------------------------------------------------------------
//  statsOrder — sort order for stats rows: SCORING_TYPES order, 'all' before '12m', then
//  all groups first, then group A–Z
//  Params:  the two rows' score type, period and group
//  Returns: the comparison
//----------------------------------------------------------------------------------
function statsOrder(typeA: string, periodA: string, groupA: string, typeB: string, periodB: string, groupB: string): number {
  const typeOrder = SCORING_TYPES.indexOf(typeA as never) - SCORING_TYPES.indexOf(typeB as never)
  const periodOrder = periodA === periodB ? 0 : periodA === STATS_PERIOD_ALL ? -1 : 1
  const groupOrder = groupA === groupB ? 0 : groupA === STATS_GROUP_ALL ? -1 : groupB === STATS_GROUP_ALL ? 1 : groupA.localeCompare(groupB)
  const order = typeOrder || periodOrder || groupOrder
  return order
}
