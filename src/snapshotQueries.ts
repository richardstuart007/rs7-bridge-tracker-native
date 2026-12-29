//==============================================================================================
//  1) DESCRIPTION
//    snapshotQueries — the in-memory lookups over a loaded snapshot, and one plain function per
//    thing a screen shows. The phone's equivalent of rs7-bridge-tracker's server queries, so the
//    figures match the web.
//
//    Exports:
//      buildSnapshotIndex — builds the lookups once per loaded snapshot (SnapshotIndex)
//      searchPlayers      — players whose pl_name contains the typed text
//      latestEvents       — the newest events (an event's rounds are one row)
//      playerHistory      — a player's (or one pair's) sessions, newest first, with place
//      filterHistory      — the History rows that pass the History filters
//      recentForm         — all-time and recent average per scoring type, for a player
//      mostPlayedScoreType — the scoring type a player has played most (Partners' default)
//      mostPlayedInHistory — the same over given History rows (partnership graph's default)
//      playerPartners     — one row per partner of a player, for one scoring type
//      playerStats        — a player's ta1 rows
//      listPlayers        — the Players list: every player passing its filters, A–Z
//      rankPlayers        — Rankings, Players: ta1 rows for one group / period / scoring type
//      rankPartners       — Rankings, Partnerships: the same from ta2
//      findPaid           — the pa_paid of two players' partnership, or null
//      pairStats          — a partnership's ta2 rows
//      sessionResults     — a session's pairs with their place
//      listSessions       — the tablet's Sessions list: every session passing its filters
//      eventRounds        — every session of the event a session belongs to, in round order
//
//  2) NOTES
//    An event is the sessions with the same se_date, se_club_nzb and se_event_name; its rounds
//    are in se_run_id order (web getEventRounds / getLatestEvents).
//    Recent form and partners leave out summary sessions (se_is_summary true), as the web does;
//    History includes them (the web's Player History shows them with a Summary badge). Places
//    use RANK: tied scores share a place, a null score comes last (web
//    /api/sessions/[id]/results).
//    The Players list, Rankings and History filters copy the web's rules (rs7-bridge-tracker
//    /api/admin/players, /api/rankings, ResultsHistory) — see PLAN_web-parity's Rules.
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
//==============================================================================================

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
  SnapshotData,
  table_Partners,
  table_PartnerStats,
  table_Players,
  table_PlayerStats,
  table_Results,
  table_Sessions
} from '@/types'

export type SnapshotIndex = {
  data: SnapshotData
  playerByPlid: Map<number, table_Players>
  sessionBySeid: Map<number, table_Sessions>
  partnerByPaid: Map<number, table_Partners>
  clubByNzb: Map<number, string>
  paidsByPlid: Map<number, number[]>
  resultsByPaid: Map<number, table_Results[]>
  resultsBySeid: Map<number, table_Results[]>
  playerStatsByPlid: Map<number, table_PlayerStats[]>
  partnerStatsByPaid: Map<number, table_PartnerStats[]>
  sessionsByEvent: Map<string, table_Sessions[]>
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
//  History filters (web ResultsHistory): an empty Set or FILTER_ALL means no filter
//
export type HistoryFilters = {
  se_date_from: string
  se_day_of_week: string
  partner_plid: Set<string>
  se_event_name: string
  se_club_nzb: Set<string>
  se_tournament: Set<string>
  se_event_type: Set<string>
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
//  an empty Set means no filter
//
export type PlayerListFilters = {
  pl_name: string
  pl_player_nzb: string
  pl_rank: Set<string>
  pl_grade: Set<string>
  pl_club_nzb: Set<string>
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
  pl_grade: Set<string>
  pl_club_nzb: Set<string>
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
//  Sessions list filters (web getSessionsPaged): text boxes are '' when unused; an empty Set
//  means no filter
//
export type SessionListFilters = {
  se_date_from: string
  se_day_of_week: Set<string>
  se_tournament: Set<string>
  se_score_type: Set<string>
  se_is_summary: Set<string>
  se_club_nzb: Set<string>
  se_event_name: string
}

export type SessionListRow = {
  session: table_Sessions
  cl_club: string
}

//----------------------------------------------------------------------------------
//  buildSnapshotIndex — builds every lookup the screens use
//  Params:  data — the loaded snapshot
//  Returns: the data with its lookups
//----------------------------------------------------------------------------------
export function buildSnapshotIndex(data: SnapshotData): SnapshotIndex {
  const playerByPlid = new Map(data.tpl_players.map(row => [row.pl_plid, row]))
  const sessionBySeid = new Map(data.tse_sessions.map(row => [row.se_seid, row]))
  const partnerByPaid = new Map(data.tpa_partners.map(row => [row.pa_paid, row]))
  const clubByNzb = new Map(data.tcl_clubs.map(row => [row.cl_club_nzb, row.cl_club]))
  const paidsByPlid = new Map<number, number[]>()
  for (const row of data.tpa_partners) {
    pushTo(paidsByPlid, row.pa_plid1, row.pa_paid)
    pushTo(paidsByPlid, row.pa_plid2, row.pa_paid)
  }
  const resultsByPaid = new Map<number, table_Results[]>()
  const resultsBySeid = new Map<number, table_Results[]>()
  for (const row of data.tre_results) {
    pushTo(resultsByPaid, row.re_paid, row)
    if (row.re_seid !== null) pushTo(resultsBySeid, row.re_seid, row)
  }
  const playerStatsByPlid = new Map<number, table_PlayerStats[]>()
  for (const row of data.ta1_player_stats) pushTo(playerStatsByPlid, row.a1_plid, row)
  const partnerStatsByPaid = new Map<number, table_PartnerStats[]>()
  for (const row of data.ta2_partner_stats) pushTo(partnerStatsByPaid, row.a2_paid, row)
  const sessionsByEvent = new Map<string, table_Sessions[]>()
  for (const row of data.tse_sessions) pushTo(sessionsByEvent, eventKey(row), row)
  for (const rounds of sessionsByEvent.values()) rounds.sort((a, b) => a.se_run_id - b.se_run_id)

  const index: SnapshotIndex = {
    data,
    playerByPlid,
    sessionBySeid,
    partnerByPaid,
    clubByNzb,
    paidsByPlid,
    resultsByPaid,
    resultsBySeid,
    playerStatsByPlid,
    partnerStatsByPaid,
    sessionsByEvent
  }
  return index
}

//----------------------------------------------------------------------------------
//  searchPlayers — players whose name contains the typed text (any case); names starting
//  with it come first, then A–Z
//  Params:  index — the snapshot
//           text  — what was typed
//  Returns: up to PLAYER_SEARCH_MAX_RESULTS players; [] below PLAYER_SEARCH_MIN_CHARS letters
//----------------------------------------------------------------------------------
export function searchPlayers(index: SnapshotIndex, text: string): table_Players[] {
  const typed = text.trim().toLowerCase()
  if (typed.length < PLAYER_SEARCH_MIN_CHARS) return []
  const matches = index.data.tpl_players.filter(row => row.pl_name.toLowerCase().includes(typed))
  matches.sort((a, b) => {
    const aStarts = a.pl_name.toLowerCase().startsWith(typed) ? 0 : 1
    const bStarts = b.pl_name.toLowerCase().startsWith(typed) ? 0 : 1
    const order = aStarts - bStarts || a.pl_name.localeCompare(b.pl_name)
    return order
  })
  const players = matches.slice(0, PLAYER_SEARCH_MAX_RESULTS)
  return players
}

//----------------------------------------------------------------------------------
//  latestEvents — the newest events; opens on the event's summary when it has one, else its
//  first round (web getLatestEvents)
//  Params:  index — the snapshot
//           limit — how many events
//  Returns: newest first (se_date, then the event's highest se_run_id)
//----------------------------------------------------------------------------------
export function latestEvents(index: SnapshotIndex, limit: number): EventRow[] {
  const events = [...index.sessionsByEvent.values()].map(rounds => {
    const first = rounds.find(row => row.se_is_summary === true) ?? rounds[0]
    const lastRunId = rounds[rounds.length - 1].se_run_id
    const event = {
      se_seid: first.se_seid,
      se_date: first.se_date,
      se_event_name: first.se_event_name,
      se_score_type: first.se_score_type,
      cl_club: index.clubByNzb.get(first.se_club_nzb) ?? '',
      rounds: rounds.filter(row => row.se_is_summary !== true).length,
      lastRunId
    }
    return event
  })
  events.sort((a, b) => b.se_date.localeCompare(a.se_date) || b.lastRunId - a.lastRunId)
  const rows: EventRow[] = events.slice(0, limit).map(({ lastRunId, ...event }) => event)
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
export function playerHistory(index: SnapshotIndex, pl_plid: number, pl_plid_partner: number | null): HistoryRow[] {
  const rows: HistoryRow[] = []
  for (const pa_paid of index.paidsByPlid.get(pl_plid) ?? []) {
    const partnerPlid = otherPlid(index.partnerByPaid.get(pa_paid), pl_plid)
    if (pl_plid_partner !== null && partnerPlid !== pl_plid_partner) continue
    const partner = partnerPlid === null ? null : (index.playerByPlid.get(partnerPlid) ?? null)
    for (const result of index.resultsByPaid.get(pa_paid) ?? []) {
      const session = result.re_seid === null ? undefined : index.sessionBySeid.get(result.re_seid)
      if (session === undefined) continue
      const sessionPairs = index.resultsBySeid.get(session.se_seid) ?? []
      const places = rankPlaces(sessionPairs)
      rows.push({
        session,
        re_paid: pa_paid,
        re_score_value: result.re_score_value,
        partner,
        cl_club: index.clubByNzb.get(session.se_club_nzb) ?? '',
        place: places.get(pa_paid) ?? null,
        pairs: sessionPairs.length
      })
    }
  }
  rows.sort(newestFirst)
  return rows
}

//----------------------------------------------------------------------------------
//  filterHistory — the History rows passing every History filter (web ResultsHistory)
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
      (filters.partner_plid.size === 0 || filters.partner_plid.has(partnerPlid)) &&
      (eventText === '' || (session.se_event_name ?? '').toLowerCase().includes(eventText)) &&
      (filters.se_club_nzb.size === 0 || filters.se_club_nzb.has(String(session.se_club_nzb))) &&
      (filters.se_tournament.size === 0 || filters.se_tournament.has(group)) &&
      (filters.se_event_type.size === 0 || filters.se_event_type.has(session.se_event_type)) &&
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
export function recentForm(index: SnapshotIndex, pl_plid: number): RecentFormRow[] {
  //
  //  Summary sessions are left out, as the web's recent form does
  //
  const history = playerHistory(index, pl_plid, null).filter(row => row.session.se_is_summary !== true)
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
export function mostPlayedScoreType(index: SnapshotIndex, pl_plid: number): string {
  const best = mostPlayedInHistory(playerHistory(index, pl_plid, null))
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
export function playerPartners(index: SnapshotIndex, pl_plid: number, se_score_type: string): PartnerRow[] {
  const rows: PartnerRow[] = []
  for (const pa_paid of index.paidsByPlid.get(pl_plid) ?? []) {
    const partnerPlid = otherPlid(index.partnerByPaid.get(pa_paid), pl_plid)
    const partner = partnerPlid === null ? undefined : index.playerByPlid.get(partnerPlid)
    if (partner === undefined) continue
    let sessions = 0
    let total = 0
    let last_se_date = ''
    for (const result of index.resultsByPaid.get(pa_paid) ?? []) {
      const session = result.re_seid === null ? undefined : index.sessionBySeid.get(result.re_seid)
      if (session === undefined || session.se_is_summary === true || session.se_score_type !== se_score_type) continue
      sessions += 1
      total += result.re_score_value ?? 0
      if (session.se_date > last_se_date) last_se_date = session.se_date
    }
    if (sessions === 0) continue
    rows.push({ partner, pa_paid, sessions, score_avg: total / sessions, last_se_date })
  }
  return rows
}

//----------------------------------------------------------------------------------
//  playerStats — a player's precomputed stats (ta1)
//  Params:  index   — the snapshot
//           pl_plid — the player
//  Returns: the rows by scoring type, period (all first) and group
//----------------------------------------------------------------------------------
export function playerStats(index: SnapshotIndex, pl_plid: number): table_PlayerStats[] {
  const rows = [...(index.playerStatsByPlid.get(pl_plid) ?? [])]
  rows.sort((a, b) => statsOrder(a.a1_score_type, a.a1_period, a.a1_group, b.a1_score_type, b.a1_period, b.a1_group))
  return rows
}

//----------------------------------------------------------------------------------
//  findPaid — the partnership of two players
//  Params:  index   — the snapshot
//           pl_plid1, pl_plid2 — the two players, either order
//  Returns: its pa_paid, or null when they have no partnership
//----------------------------------------------------------------------------------
export function findPaid(index: SnapshotIndex, pl_plid1: number, pl_plid2: number): number | null {
  const pa_paid =
    (index.paidsByPlid.get(pl_plid1) ?? []).find(paid => otherPlid(index.partnerByPaid.get(paid), pl_plid1) === pl_plid2) ??
    null
  return pa_paid
}

//----------------------------------------------------------------------------------
//  pairStats — a partnership's precomputed stats (ta2)
//  Params:  index   — the snapshot
//           pa_paid — the partnership
//  Returns: the rows by scoring type, period (all first) and group
//----------------------------------------------------------------------------------
export function pairStats(index: SnapshotIndex, pa_paid: number): table_PartnerStats[] {
  const rows = [...(index.partnerStatsByPaid.get(pa_paid) ?? [])]
  rows.sort((a, b) => statsOrder(a.a2_score_type, a.a2_period, a.a2_group, b.a2_score_type, b.a2_period, b.a2_group))
  return rows
}

//----------------------------------------------------------------------------------
//  sessionResults — a session's pairs, best score first, with their place
//  Params:  index   — the snapshot
//           se_seid — the session
//  Returns: one row per pair; tied scores share a place, a null score comes last
//----------------------------------------------------------------------------------
export function sessionResults(index: SnapshotIndex, se_seid: number): SessionResultRow[] {
  const results = [...(index.resultsBySeid.get(se_seid) ?? [])]
  results.sort(bestScoreFirst)
  const places = rankPlaces(results)
  const rows = results.map(result => {
    const place = places.get(result.re_paid) ?? 0
    const pair = index.partnerByPaid.get(result.re_paid)
    const pl_plid1 = pair?.pa_plid1 ?? 0
    const pl_plid2 = pair?.pa_plid2 ?? 0
    const row: SessionResultRow = {
      re_paid: result.re_paid,
      re_score_value: result.re_score_value,
      place,
      pl_plid1,
      pl_name1: index.playerByPlid.get(pl_plid1)?.pl_name ?? '',
      pl_plid2,
      pl_name2: index.playerByPlid.get(pl_plid2)?.pl_name ?? '',
      pl_player_nzb1: index.playerByPlid.get(pl_plid1)?.pl_player_nzb ?? 0,
      pl_player_nzb2: index.playerByPlid.get(pl_plid2)?.pl_player_nzb ?? 0
    }
    return row
  })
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
export function listSessions(index: SnapshotIndex, filters: SessionListFilters): SessionListRow[] {
  const eventText = filters.se_event_name.trim().toLowerCase()
  const dateFrom = filters.se_date_from.trim()
  const summaryOnly = filters.se_is_summary.size === 1 && filters.se_is_summary.has(HISTORY_SUMMARY_ONLY)
  const sessionsOnly = filters.se_is_summary.size === 1 && !filters.se_is_summary.has(HISTORY_SUMMARY_ONLY)
  const rows: SessionListRow[] = []
  for (const session of index.data.tse_sessions) {
    //
    //  The tournament group is the last letter of se_tournament (web: RIGHT(se_tournament, 1))
    //
    const group = (session.se_tournament ?? '').slice(-1).toUpperCase()
    if (dateFrom !== '' && session.se_date.slice(0, 10) < dateFrom) continue
    if (filters.se_day_of_week.size > 0 && !filters.se_day_of_week.has(session.se_day_of_week)) continue
    if (filters.se_tournament.size > 0 && !filters.se_tournament.has(group)) continue
    if (filters.se_score_type.size > 0 && !filters.se_score_type.has(session.se_score_type)) continue
    if (summaryOnly && session.se_is_summary !== true) continue
    if (sessionsOnly && session.se_is_summary === true) continue
    if (filters.se_club_nzb.size > 0 && !filters.se_club_nzb.has(String(session.se_club_nzb))) continue
    if (eventText !== '' && !(session.se_event_name ?? '').toLowerCase().includes(eventText)) continue
    rows.push({ session, cl_club: index.clubByNzb.get(session.se_club_nzb) ?? '' })
  }
  rows.sort((a, b) => b.session.se_date.localeCompare(a.session.se_date) || b.session.se_run_id - a.session.se_run_id)
  return rows
}

//----------------------------------------------------------------------------------
//  listPlayers — the Players list (web /api/admin/players): every player passing the
//  filters, with their all-groups all-time MP average and total sessions
//  Params:  index   — the snapshot
//           filters — the Players filters
//  Returns: the rows, by pl_name A–Z
//----------------------------------------------------------------------------------
export function listPlayers(index: SnapshotIndex, filters: PlayerListFilters): PlayerListRow[] {
  const nameText = filters.pl_name.trim().toLowerCase()
  const nzbText = filters.pl_player_nzb.trim()
  const ratingMin = numberOrNull(filters.pl_rating_min)
  const aPointsMin = numberOrNull(filters.pl_a_points_min)
  const sessionsMin = numberOrNull(filters.a1_sessions_min)
  const rows: PlayerListRow[] = []
  for (const player of index.data.tpl_players) {
    if (nameText !== '' && !player.pl_name.toLowerCase().includes(nameText)) continue
    if (nzbText !== '' && !String(player.pl_player_nzb).includes(nzbText)) continue
    if (filters.members_only && !(player.pl_player_nzb > 0)) continue
    if (filters.pl_rank.size > 0 && !filters.pl_rank.has(rankChoice(player.pl_rank))) continue
    if (filters.pl_grade.size > 0 && !filters.pl_grade.has(player.pl_grade)) continue
    if (filters.pl_club_nzb.size > 0 && !filters.pl_club_nzb.has(String(player.pl_club_nzb))) continue
    if (ratingMin !== null && !(player.pl_rating >= ratingMin)) continue
    if (aPointsMin !== null && !(player.pl_a_points >= aPointsMin)) continue
    //
    //  Web: SUM(a1_sessions) and the MP a1_score_avg over the all-groups, all-time rows
    //
    let a1_sessions = 0
    let a1_avg_pct = 0
    for (const stats of index.playerStatsByPlid.get(player.pl_plid) ?? []) {
      if (stats.a1_group !== STATS_GROUP_ALL || stats.a1_period !== STATS_PERIOD_ALL) continue
      a1_sessions += stats.a1_sessions
      if (stats.a1_score_type === 'MP') a1_avg_pct = stats.a1_score_avg
    }
    if (sessionsMin !== null && !(a1_sessions >= sessionsMin)) continue
    rows.push({ player, cl_club: index.clubByNzb.get(player.pl_club_nzb) ?? '', a1_sessions, a1_avg_pct })
  }
  rows.sort((a, b) => a.player.pl_name.localeCompare(b.player.pl_name))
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
export function rankPlayers(index: SnapshotIndex, choice: RankingChoice, filters: RankPlayersFilters): Ranking<RankPlayerRow> {
  const nameText = filters.pl_name.trim().toLowerCase()
  const nzbText = filters.pl_player_nzb.trim()
  const rows: RankPlayerRow[] = []
  let group_total: number | null = null
  for (const stats of index.data.ta1_player_stats) {
    if (stats.a1_group !== choice.group || stats.a1_period !== choice.period || stats.a1_score_type !== choice.score_type) continue
    if (group_total === null && stats.a1_group_total !== null) group_total = stats.a1_group_total
    if (stats.a1_sessions < choice.sessions_min) continue
    const player = index.playerByPlid.get(stats.a1_plid)
    if (player === undefined) continue
    if (nameText !== '' && !player.pl_name.toLowerCase().includes(nameText)) continue
    if (nzbText !== '' && !String(player.pl_player_nzb).includes(nzbText)) continue
    if (filters.pl_grade.size > 0 && !filters.pl_grade.has(player.pl_grade)) continue
    if (filters.pl_club_nzb.size > 0 && !filters.pl_club_nzb.has(String(player.pl_club_nzb))) continue
    if (filters.myPlids !== null && !filters.myPlids.has(player.pl_plid)) continue
    rows.push({ player, cl_club: index.clubByNzb.get(player.pl_club_nzb) ?? '', stats })
  }
  rows.sort((a, b) => b.stats.a1_score_avg - a.stats.a1_score_avg)
  const ranking = { rows, group_total }
  return ranking
}

//----------------------------------------------------------------------------------
//  rankPartners — Rankings, Partnerships (web /api/rankings): the ta2 rows for one group,
//  period and scoring type with at least the minimum sessions, passing the filters. Player 1
//  is the pair's name that comes first A–Z, however the pair is stored
//  Params:  index   — the snapshot
//           choice  — group, period, scoring type and minimum sessions
//           filters — each player's name and NZ number, My players only (either player)
//  Returns: the rows by a2_score_avg, highest first, and the group's stored total
//----------------------------------------------------------------------------------
export function rankPartners(index: SnapshotIndex, choice: RankingChoice, filters: RankPartnersFilters): Ranking<RankPartnerRow> {
  const name1Text = filters.pl_name1.trim().toLowerCase()
  const nzb1Text = filters.pl_player_nzb1.trim()
  const name2Text = filters.pl_name2.trim().toLowerCase()
  const nzb2Text = filters.pl_player_nzb2.trim()
  const rows: RankPartnerRow[] = []
  let group_total: number | null = null
  for (const stats of index.data.ta2_partner_stats) {
    if (stats.a2_group !== choice.group || stats.a2_period !== choice.period || stats.a2_score_type !== choice.score_type) continue
    if (group_total === null && stats.a2_group_total !== null) group_total = stats.a2_group_total
    if (stats.a2_sessions < choice.sessions_min) continue
    const pair = index.partnerByPaid.get(stats.a2_paid)
    const stored1 = pair === undefined ? undefined : index.playerByPlid.get(pair.pa_plid1)
    const stored2 = pair === undefined ? undefined : index.playerByPlid.get(pair.pa_plid2)
    if (stored1 === undefined || stored2 === undefined) continue
    const inOrder = stored1.pl_name <= stored2.pl_name
    const player1 = inOrder ? stored1 : stored2
    const player2 = inOrder ? stored2 : stored1
    if (name1Text !== '' && !player1.pl_name.toLowerCase().includes(name1Text)) continue
    if (nzb1Text !== '' && !String(player1.pl_player_nzb).includes(nzb1Text)) continue
    if (name2Text !== '' && !player2.pl_name.toLowerCase().includes(name2Text)) continue
    if (nzb2Text !== '' && !String(player2.pl_player_nzb).includes(nzb2Text)) continue
    if (filters.myPlids !== null && !filters.myPlids.has(player1.pl_plid) && !filters.myPlids.has(player2.pl_plid)) continue
    rows.push({ pa_paid: stats.a2_paid, player1, player2, stats })
  }
  rows.sort((a, b) => b.stats.a2_score_avg - a.stats.a2_score_avg)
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
//  Params:  index   — the snapshot
//           se_seid — any session of the event
//  Returns: the sessions in se_run_id order; [] when the session is unknown
//----------------------------------------------------------------------------------
export function eventRounds(index: SnapshotIndex, se_seid: number): table_Sessions[] {
  const session = index.sessionBySeid.get(se_seid)
  const rounds = session === undefined ? [] : (index.sessionsByEvent.get(eventKey(session)) ?? [])
  return rounds
}

//----------------------------------------------------------------------------------
//  pushTo — adds a value to a Map of lists
//  Params:  map — the map; key — its key; value — the value to add
//----------------------------------------------------------------------------------
function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key)
  if (list === undefined) map.set(key, [value])
  else list.push(value)
}

//----------------------------------------------------------------------------------
//  eventKey — identifies an event: se_date, se_club_nzb and se_event_name
//  Params:  session — any session of the event
//  Returns: the key text
//----------------------------------------------------------------------------------
function eventKey(session: table_Sessions): string {
  const key = `${session.se_date}|${session.se_club_nzb}|${session.se_event_name}`
  return key
}

//----------------------------------------------------------------------------------
//  otherPlid — the other player of a partnership
//  Params:  pair    — the partnership row, or undefined
//           pl_plid — one of its players
//  Returns: the other player's pl_plid, or null when the pair is unknown
//----------------------------------------------------------------------------------
function otherPlid(pair: table_Partners | undefined, pl_plid: number): number | null {
  if (pair === undefined) return null
  const other = pair.pa_plid1 === pl_plid ? pair.pa_plid2 : pair.pa_plid1
  return other
}

//----------------------------------------------------------------------------------
//  bestScoreFirst — sort order for a session's results: highest score first, a null score last
//  Params:  a, b — two results
//  Returns: the comparison
//----------------------------------------------------------------------------------
function bestScoreFirst(a: table_Results, b: table_Results): number {
  const order = (b.re_score_value ?? -Infinity) - (a.re_score_value ?? -Infinity)
  return order
}

//----------------------------------------------------------------------------------
//  rankPlaces — each pair's place in one session (RANK): tied scores share the place of the
//  first of them, a null score comes last
//  Params:  results — the session's results, any order
//  Returns: place by re_paid, from 1
//----------------------------------------------------------------------------------
function rankPlaces(results: table_Results[]): Map<number, number> {
  const ordered = [...results].sort(bestScoreFirst)
  const places = new Map<number, number>()
  let place = 0
  ordered.forEach((result, i) => {
    //
    //  A pair tied with the one above keeps that place; otherwise its position
    //
    const tiedWithAbove = i > 0 && ordered[i - 1].re_score_value === result.re_score_value
    if (!tiedWithAbove) place = i + 1
    places.set(result.re_paid, place)
  })
  return places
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
//  newestFirst — sort order for history rows: se_date, then se_run_id, both newest first
//  Params:  a, b — two rows
//  Returns: the comparison
//----------------------------------------------------------------------------------
function newestFirst(a: HistoryRow, b: HistoryRow): number {
  const order = b.session.se_date.localeCompare(a.session.se_date) || b.session.se_run_id - a.session.se_run_id
  return order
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
