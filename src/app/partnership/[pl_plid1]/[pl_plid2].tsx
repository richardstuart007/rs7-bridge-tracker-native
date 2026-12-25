//==============================================================================================
//  1) DESCRIPTION
//    PartnershipScreen — one pair: a box naming both players (each tappable below as a row to
//    their own screen), then a History / Stats switch. History lists the pair's sessions (tap:
//    the session, the pair highlighted); Stats lists the pair's ta2 rows.
//
//    Parameters (route):
//      pl_plid1 — the player it was opened from (their pair is highlighted on a session)
//      pl_plid2 — their partner
//
//  2) NOTES
//    The web app's /player/[id]?partner= view, without the graph or filters.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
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
import { formatStatsDetail, formatStatsTitle } from '@/format'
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

  return (
    <ScreenScroll gap={12}>
      <InfoBox title={title} />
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
