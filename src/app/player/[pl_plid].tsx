//==============================================================================================
//  1) DESCRIPTION
//    PlayerScreen — one player: a summary box (name with the My players star; club, grade,
//    rank; recent form per scoring type), then a History / Partners / Stats switch. History
//    lists their sessions with filters and place (tap: the session, their pair highlighted);
//    Partners lists one row per partner for one scoring type, sortable (tap: the
//    partnership); Stats shows rating and points, a scoring choice and the all-time rows per
//    group.
//
//    Parameters (route):
//      pl_plid — the player
//
//  2) NOTES
//    The web app's /player/[id] (PlayerPageClient), without the graph or export. Partners
//    follows the web's PartnersTable: starts on the most-played scoring type, sorted by
//    sessions, most first; tapping the sorted column again reverses it; a new column starts
//    highest first, partner name A–Z.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — History filters and place (HistoryList); Partners by scoring type, sortable,
//                 with average and Show more; Stats as the web: points, scoring choice,
//                 all time per group (PLAN_web-parity)
//==============================================================================================

import { useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import { ScoreTypeChips, SortChips, type Choice } from '@/components/ChoiceChips'
import HistoryList from '@/components/HistoryList'
import InfoBox from '@/components/InfoBox'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import ScreenScroll from '@/components/ScreenScroll'
import SectionTabs from '@/components/SectionTabs'
import StarButton from '@/components/StarButton'
import StatsList, { type StatsLine } from '@/components/StatsList'
import { HISTORY_PAGE_SIZE, SCORING_TYPES, STATS_GROUP_ALL, STATS_PERIOD_ALL, TOURNAMENT_GROUPS } from '@/constants'
import { formatRecentForm, formatScoreValue, formatSessionDate } from '@/format'
import type { table_Players } from '@/types'
import { useSnapshot } from '@/snapshotContext'
import {
  mostPlayedScoreType,
  playerHistory,
  playerPartners,
  playerStats,
  recentForm,
  type PartnerRow,
  type SnapshotIndex
} from '@/snapshotQueries'

const SECTION_HISTORY = 'History'
const SECTION_PARTNERS = 'Partners'
const SECTION_STATS = 'Stats'
const SECTIONS = [SECTION_HISTORY, SECTION_PARTNERS, SECTION_STATS] as const

const SORT_SESSIONS = 'sessions'
const SORT_AVERAGE = 'score_avg'
const SORT_LAST = 'last_se_date'
const SORT_NAME = 'pl_name'
const PARTNER_SORT_CHOICES: Choice<string>[] = [
  { value: SORT_SESSIONS, label: 'Sessions' },
  { value: SORT_AVERAGE, label: 'Average' },
  { value: SORT_LAST, label: 'Last' },
  { value: SORT_NAME, label: 'Name' }
]

export default function PlayerScreen() {
  const [section, setSection] = useState<string>(SECTION_HISTORY)
  const [partners_score_type, setPartners_score_type] = useState<string | null>(null)
  const [partnersSort, setPartnersSort] = useState<string>(SORT_SESSIONS)
  const [partnersDescending, setPartnersDescending] = useState(true)
  const [partnersShownCount, setPartnersShownCount] = useState(HISTORY_PAGE_SIZE)
  const [stats_score_type, setStats_score_type] = useState<string>(SCORING_TYPES[0])

  const params = useLocalSearchParams<{ pl_plid: string }>()
  const { snapshot } = useSnapshot()

  const pl_plid = Number(params.pl_plid)
  const player = snapshot?.playerByPlid.get(pl_plid)
  if (snapshot === null || player === undefined) {
    return (
      <ScreenScroll>
        <InfoBox title='Player not found' lines={['This player is not in the downloaded results.']} />
      </ScreenScroll>
    )
  }

  const club = snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''
  const summaryLines = [
    [club, player.pl_grade, player.pl_rank].filter(Boolean).join(' · '),
    ...recentForm(snapshot, pl_plid).map(row => formatRecentForm(row.se_score_type, row.score_avg, row.recent_score_avg))
  ]
  const showHistory = section === SECTION_HISTORY
  const showPartners = section === SECTION_PARTNERS
  const showStats = section === SECTION_STATS
  const historyRows = showHistory ? playerHistory(snapshot, pl_plid, null) : []
  const shownScoreType = partners_score_type ?? mostPlayedScoreType(snapshot, pl_plid)
  const allPartnerRows = showPartners ? partnerLines(snapshot, pl_plid, shownScoreType, partnersSort, partnersDescending) : []
  const partnerRows = allPartnerRows.slice(0, partnersShownCount)
  const showMorePartners = allPartnerRows.length > partnersShownCount
  const noPartners = showPartners && allPartnerRows.length === 0
  const noPartnersDetail = `No ${shownScoreType} sessions recorded.`
  const statsLines = showStats ? playerStatsLines(snapshot, pl_plid, stats_score_type) : []
  const pointsText = pointsLine(player)
  const showPoints = showStats && pointsText !== ''
  const partnersHeading = `Partners · ${allPartnerRows.length}`

  return (
    <ScreenScroll gap={12}>
      <InfoBox title={player.pl_name} lines={summaryLines} right={<StarButton pl_plid={pl_plid} />} />
      <SectionTabs choices={SECTIONS} selected={section} onSelect={setSection} />
      {showHistory && <HistoryList rows={historyRows} pl_plid={pl_plid} showPartner />}
      {showPartners && (
        <ListBox heading={partnersHeading}>
          <ScoreTypeChips selected={shownScoreType} onSelect={changePartnersScoreType} />
          <SortChips choices={PARTNER_SORT_CHOICES} selected={partnersSort} descending={partnersDescending} onSelect={sortPartners} />
          {noPartners && <ListRow title='No partners' detail={noPartnersDetail} />}
          {partnerRows.map(row => (
            <ListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPartnership(pl_plid, row.pl_plid)} />
          ))}
          {showMorePartners && <ActionButton label='Show more' onPress={() => setPartnersShownCount(partnersShownCount + HISTORY_PAGE_SIZE)} />}
        </ListBox>
      )}
      {showStats && (
        <StatsList lines={statsLines}>
          {showPoints && <ListRow title='Points' detail={pointsText} />}
          <ScoreTypeChips selected={stats_score_type} onSelect={setStats_score_type} />
        </StatsList>
      )}
    </ScreenScroll>
  )

  //----------------------------------------------------------------------------------------------
  //  changePartnersScoreType — shows the partners for another scoring type, from the top
  //  Params:  value — the se_score_type tapped
  //----------------------------------------------------------------------------------------------
  function changePartnersScoreType(value: string): void {
    setPartners_score_type(value)
    setPartnersShownCount(HISTORY_PAGE_SIZE)
  }

  //----------------------------------------------------------------------------------------------
  //  sortPartners — sorts by a column, or reverses it if already sorted by it; a new column
  //  starts highest first, the partner's name A–Z (web PartnersTable sortBy)
  //  Params:  value — the column tapped
  //----------------------------------------------------------------------------------------------
  function sortPartners(value: string): void {
    const nextDescending = value === partnersSort ? !partnersDescending : value !== SORT_NAME
    setPartnersSort(value)
    setPartnersDescending(nextDescending)
    setPartnersShownCount(HISTORY_PAGE_SIZE)
  }
}

//----------------------------------------------------------------------------------------------
//  partnerLines — one row per partner for one scoring type: their name, then sessions
//  together, average and the last date
//  Params:  snapshot      — the held snapshot
//           pl_plid       — the player
//           se_score_type — the scoring type
//           sortBy        — the column sorted by (SORT_*)
//           descending    — true for highest (or Z) first
//  Returns: the rows in that order
//----------------------------------------------------------------------------------------------
function partnerLines(
  snapshot: SnapshotIndex,
  pl_plid: number,
  se_score_type: string,
  sortBy: string,
  descending: boolean
): { pl_plid: number; title: string; detail: string }[] {
  const ascending = playerPartners(snapshot, pl_plid, se_score_type).sort((a, b) => comparePartners(a, b, sortBy))
  const ordered = descending ? ascending.reverse() : ascending
  const rows = ordered.map(row => {
    const sessionsText = row.sessions === 1 ? '1 session' : `${row.sessions} sessions`
    const line = {
      pl_plid: row.partner.pl_plid,
      title: row.partner.pl_name,
      detail: `${sessionsText} · ${formatScoreValue(se_score_type, row.score_avg)} · last ${formatSessionDate(row.last_se_date)}`
    }
    return line
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  comparePartners — ascending order of two partner rows by one column (web comparePartners)
//  Params:  a, b   — the rows
//           sortBy — the column (SORT_*)
//  Returns: negative, 0 or positive, as Array.sort expects
//----------------------------------------------------------------------------------------------
function comparePartners(a: PartnerRow, b: PartnerRow, sortBy: string): number {
  const order =
    sortBy === SORT_SESSIONS
      ? a.sessions - b.sessions
      : sortBy === SORT_AVERAGE
        ? a.score_avg - b.score_avg
        : sortBy === SORT_LAST
          ? a.last_se_date.localeCompare(b.last_se_date)
          : a.partner.pl_name.localeCompare(b.partner.pl_name)
  return order
}

//----------------------------------------------------------------------------------------------
//  playerStatsLines — the player's all-time ta1 rows for one scoring type, as StatsList lines
//  Params:  snapshot      — the held snapshot
//           pl_plid       — the player
//           a1_score_type — the scoring type chosen
//  Returns: one line per group present, A, B, C then All: average (— with no sessions),
//           'rank x of N' or 'Not enough sessions', sessions
//----------------------------------------------------------------------------------------------
function playerStatsLines(snapshot: SnapshotIndex, pl_plid: number, a1_score_type: string): StatsLine[] {
  //
  //  As the web's Stats tab: all time only, one row per group present (A, B, C, then All)
  //
  const allTimeRows = playerStats(snapshot, pl_plid).filter(
    row => row.a1_period === STATS_PERIOD_ALL && row.a1_score_type === a1_score_type
  )
  const groupOrder: string[] = [...TOURNAMENT_GROUPS, STATS_GROUP_ALL]
  const lines: StatsLine[] = []
  for (const a1_group of groupOrder) {
    const row = allTimeRows.find(candidate => candidate.a1_group === a1_group)
    if (row === undefined) continue
    const groupText = a1_group === STATS_GROUP_ALL ? 'All groups' : `Group ${a1_group}`
    const averageText = row.a1_sessions > 0 ? formatScoreValue(a1_score_type, row.a1_score_avg) : '—'
    const isRanked = row.a1_avg_rank !== null && row.a1_group_total !== null
    const rankText = isRanked ? `rank ${row.a1_avg_rank} of ${row.a1_group_total}` : 'Not enough sessions'
    lines.push({
      key: `${a1_score_type}_${a1_group}`,
      title: groupText,
      detail: `${averageText} · ${rankText} · ${row.a1_sessions} sessions`
    })
  }
  return lines
}

//----------------------------------------------------------------------------------------------
//  pointsLine — the player's rating and A/B/C points, as on the web's Stats tab
//  Params:  player — the tpl_players row
//  Returns: e.g. 'Rating 1234 · A 12.5 · B 40', only the parts above 0; '' when none
//----------------------------------------------------------------------------------------------
function pointsLine(player: table_Players): string {
  const parts: string[] = []
  if (player.pl_rating > 0) parts.push(`Rating ${player.pl_rating}`)
  if (player.pl_a_points > 0) parts.push(`A ${player.pl_a_points}`)
  if (player.pl_b_points > 0) parts.push(`B ${player.pl_b_points}`)
  if (player.pl_c_points > 0) parts.push(`C ${player.pl_c_points}`)
  const text = parts.join(' · ')
  return text
}

//----------------------------------------------------------------------------------------------
//  openPartnership — opens the partnership of two players
//  Params:  pl_plid1 — the player whose screen it was opened from
//           pl_plid2 — their partner
//----------------------------------------------------------------------------------------------
function openPartnership(pl_plid1: number, pl_plid2: number): void {
  router.push({
    pathname: '/partnership/[pl_plid1]/[pl_plid2]',
    params: { pl_plid1: String(pl_plid1), pl_plid2: String(pl_plid2) }
  })
}
