//==============================================================================================
//  1) DESCRIPTION
//    PartnershipScreen — one pair: a box naming both players with sessions together and the
//    average per scoring type, the two players (each tappable to their own screen), then a
//    History / Stats switch. History lists the pair's sessions with filters and place (tap:
//    the session, the pair highlighted); Stats lists the pair's ta2 rows.
//
//    Parameters (route):
//      pl_plid1 — the player it was opened from (their pair is highlighted on a session)
//      pl_plid2 — their partner
//
//  2) NOTES
//    The web app's /player/[id]?partner= view, without the graph or export. The web has no
//    Stats tab for a pair; the app keeps its own.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — heading: sessions together and average per scoring type; History filters
//                 and place through HistoryList (PLAN_web-parity)
//==============================================================================================

import { useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'

import HistoryList from '@/components/HistoryList'
import InfoBox from '@/components/InfoBox'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import ScreenScroll from '@/components/ScreenScroll'
import SectionTabs from '@/components/SectionTabs'
import StatsList, { type StatsLine } from '@/components/StatsList'
import { STATS_GROUP_ALL, STATS_PERIOD_ALL } from '@/constants'
import { formatScoreValue, formatStatsDetail, formatStatsTitle } from '@/format'
import { useSnapshot } from '@/snapshotContext'
import { findPaid, pairStats, playerHistory, type SnapshotIndex } from '@/snapshotQueries'

const SECTION_HISTORY = 'History'
const SECTION_STATS = 'Stats'
const SECTIONS = [SECTION_HISTORY, SECTION_STATS] as const

export default function PartnershipScreen() {
  const [section, setSection] = useState<string>(SECTION_HISTORY)

  const params = useLocalSearchParams<{ pl_plid1: string; pl_plid2: string }>()
  const { snapshot } = useSnapshot()

  const pl_plid1 = Number(params.pl_plid1)
  const pl_plid2 = Number(params.pl_plid2)
  const player1 = snapshot?.playerByPlid.get(pl_plid1)
  const player2 = snapshot?.playerByPlid.get(pl_plid2)
  const pa_paid = snapshot === null ? null : findPaid(snapshot, pl_plid1, pl_plid2)
  if (snapshot === null || player1 === undefined || player2 === undefined || pa_paid === null) {
    return (
      <ScreenScroll>
        <InfoBox title='Partnership not found' lines={['This pair is not in the downloaded results.']} />
      </ScreenScroll>
    )
  }

  const title = `${player1.pl_name} & ${player2.pl_name}`
  const showHistory = section === SECTION_HISTORY
  const showStats = section === SECTION_STATS
  const historyRows = showHistory ? playerHistory(snapshot, pl_plid1, pl_plid2) : []
  const statsLines = showStats ? pairStatsLines(snapshot, pa_paid) : []
  const players = [player1, player2]
  const headingLines = pairHeadingLines(snapshot, pa_paid, playerHistory(snapshot, pl_plid1, pl_plid2).length)

  return (
    <ScreenScroll gap={12}>
      <InfoBox title={title} lines={headingLines} />
      <ListBox heading='Players'>
        {players.map(player => (
          <ListRow key={player.pl_plid} title={player.pl_name} detail={player.pl_grade} onPress={() => openPlayer(player.pl_plid)} />
        ))}
      </ListBox>
      <SectionTabs choices={SECTIONS} selected={section} onSelect={setSection} />
      {showHistory && <HistoryList rows={historyRows} pl_plid={pl_plid1} showPartner={false} />}
      {showStats && <StatsList lines={statsLines} />}
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  pairHeadingLines — the heading lines under the pair's names, as the web's partnership view
//  Params:  snapshot      — the held snapshot
//           pa_paid       — the partnership
//           historyLength — the pair's history rows, used when there is no all-time ta2 row
//  Returns: 'N sessions together', then 'MP avg: x' per scoring type played (all groups,
//           all time)
//----------------------------------------------------------------------------------------------
function pairHeadingLines(snapshot: SnapshotIndex, pa_paid: number, historyLength: number): string[] {
  const allTimeRows = pairStats(snapshot, pa_paid).filter(
    row => row.a2_period === STATS_PERIOD_ALL && row.a2_group === STATS_GROUP_ALL
  )
  const a2_sessions = allTimeRows.length > 0 ? allTimeRows.reduce((sum, row) => sum + row.a2_sessions, 0) : historyLength
  const averageLines = allTimeRows
    .filter(row => row.a2_sessions > 0)
    .map(row => `${row.a2_score_type} avg: ${formatScoreValue(row.a2_score_type, row.a2_score_avg)}`)
  const lines = [`${a2_sessions} sessions together`, ...averageLines]
  return lines
}

//----------------------------------------------------------------------------------------------
//  pairStatsLines — the pair's ta2 rows as StatsList lines
//  Params:  snapshot — the held snapshot
//           pa_paid  — the partnership
//  Returns: the lines in pairStats order
//----------------------------------------------------------------------------------------------
function pairStatsLines(snapshot: SnapshotIndex, pa_paid: number): StatsLine[] {
  const lines = pairStats(snapshot, pa_paid).map(row => {
    const line: StatsLine = {
      key: `${row.a2_score_type}_${row.a2_period}_${row.a2_group}`,
      title: formatStatsTitle(row.a2_score_type, row.a2_period, row.a2_group),
      detail: formatStatsDetail(row.a2_score_type, row.a2_score_avg, row.a2_sessions, row.a2_avg_rank, row.a2_group_total)
    }
    return line
  })
  return lines
}

//----------------------------------------------------------------------------------------------
//  openPlayer — opens a player's screen
//  Params:  pl_plid — the player
//----------------------------------------------------------------------------------------------
function openPlayer(pl_plid: number): void {
  router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
}
