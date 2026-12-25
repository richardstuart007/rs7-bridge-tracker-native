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
//      playerHistory      — a player's (or one pair's) sessions, newest first
//      recentForm         — all-time and recent average per scoring type, for a player
//      playerPartners     — one row per partner of a player
//      playerStats        — a player's ta1 rows
//      findPaid           — the pa_paid of two players' partnership, or null
//      pairStats          — a partnership's ta2 rows
//      sessionResults     — a session's pairs with their place
//      eventRounds        — every session of the event a session belongs to, in round order
//
//  2) NOTES
//    An event is the sessions with the same se_date, se_club_nzb and se_event_name; its rounds
//    are in se_run_id order (web getEventRounds / getLatestEvents).
//    History, recent form and partner counts leave out summary sessions (se_is_summary true),
//    as the web's recent form does. Places use RANK: tied scores share a place, a null score
//    comes last (web /api/sessions/[id]/results).
//
//  3) CHANGE HISTORY
//    2026-12-24 — new (plan step 6)
//==============================================================================================

import {
  PLAYER_SEARCH_MAX_RESULTS,
  PLAYER_SEARCH_MIN_CHARS,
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
  last_se_date: string
}

export type SessionResultRow = {
  re_paid: number
  re_score_value: number | null
  place: number
  pl_plid1: number
  pl_name1: string
  pl_plid2: number
  pl_name2: string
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
//  Returns: one row per session played (summaries left out), newest first
//----------------------------------------------------------------------------------
export function playerHistory(index: SnapshotIndex, pl_plid: number, pl_plid_partner: number | null): HistoryRow[] {
  const rows: HistoryRow[] = []
  for (const pa_paid of index.paidsByPlid.get(pl_plid) ?? []) {
    const partnerPlid = otherPlid(index.partnerByPaid.get(pa_paid), pl_plid)
    if (pl_plid_partner !== null && partnerPlid !== pl_plid_partner) continue
    const partner = partnerPlid === null ? null : (index.playerByPlid.get(partnerPlid) ?? null)
    for (const result of index.resultsByPaid.get(pa_paid) ?? []) {
      const session = result.re_seid === null ? undefined : index.sessionBySeid.get(result.re_seid)
      if (session === undefined || session.se_is_summary === true) continue
      rows.push({ session, re_paid: pa_paid, re_score_value: result.re_score_value, partner })
    }
  }
  rows.sort(newestFirst)
  return rows
}

//----------------------------------------------------------------------------------
//  recentForm — per scoring type: the all-time average and the average of the latest
//  RECENT_FORM_SESSIONS sessions (web getRecentForm)
//  Params:  index   — the snapshot
//           pl_plid — the player
//  Returns: one row per scoring type played, in SCORING_TYPES order
//----------------------------------------------------------------------------------
export function recentForm(index: SnapshotIndex, pl_plid: number): RecentFormRow[] {
  const history = playerHistory(index, pl_plid, null)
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
//  playerPartners — one row per partner a player has played with
//  Params:  index   — the snapshot
//           pl_plid — the player
//  Returns: most sessions first, then the most recent
//----------------------------------------------------------------------------------
export function playerPartners(index: SnapshotIndex, pl_plid: number): PartnerRow[] {
  const rows: PartnerRow[] = []
  for (const pa_paid of index.paidsByPlid.get(pl_plid) ?? []) {
    const partnerPlid = otherPlid(index.partnerByPaid.get(pa_paid), pl_plid)
    const partner = partnerPlid === null ? undefined : index.playerByPlid.get(partnerPlid)
    if (partner === undefined) continue
    const dates = (index.resultsByPaid.get(pa_paid) ?? [])
      .map(result => (result.re_seid === null ? undefined : index.sessionBySeid.get(result.re_seid)))
      .filter((session): session is table_Sessions => session !== undefined && session.se_is_summary !== true)
      .map(session => session.se_date)
    if (dates.length === 0) continue
    const last_se_date = dates.reduce((latest, date) => (date > latest ? date : latest))
    rows.push({ partner, pa_paid, sessions: dates.length, last_se_date })
  }
  rows.sort((a, b) => b.sessions - a.sessions || b.last_se_date.localeCompare(a.last_se_date))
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
  results.sort((a, b) => (b.re_score_value ?? -Infinity) - (a.re_score_value ?? -Infinity))
  const rows = results.map((result, i) => {
    //
    //  RANK: a pair tied with the one above takes its place; otherwise its position
    //
    const tiedAbove = results.findIndex(other => other.re_score_value === result.re_score_value)
    const place = (tiedAbove === -1 ? i : tiedAbove) + 1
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
      pl_name2: index.playerByPlid.get(pl_plid2)?.pl_name ?? ''
    }
    return row
  })
  return rows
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
