//==============================================================================================
//  1) DESCRIPTION
//    PartnershipScreen — one pair: a box naming both players with sessions together and the
//    average per scoring type, the two players (each tappable to their own screen), then a
//    History / Stats switch. History lists the pair's sessions with filters and place (tap:
//    the session, the pair highlighted), with a Data / Graph switch (HistoryWithGraph); Stats
//    lists the pair's ta2 rows.
//    Tablet: as the web's partnership view — the tablet header, "Player with Partner" (each
//    name opens that player), sessions together and the average per scoring type, then the
//    Data / Graph switch over the History table (no Partner column). No Players box and no
//    Stats tab (agreed 2026-12-29).
//
//    Parameters (route):
//      pl_plid1 — the player it was opened from (their pair is highlighted on a session)
//      pl_plid2 — their partner
//
//  2) NOTES
//    The web app's /player/[id]?partner= view, without the export. The web has no
//    Stats tab for a pair; the app keeps its own.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — heading: sessions together and average per scoring type; History filters
//                 and place through HistoryList (PLAN_web-parity)
//    2026-12-29 — tablet layout as the web's partnership view (PLAN_performance-graphs 7d)
//    2026-12-29 — phone History gets the Data / Graph switch (PLAN_build-the-performance-graphs)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the pair and its History load from the SQLite snapshot (useSnapshotQuery),
//                 with "Loading…" until they arrive (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — taps work first time with the keyboard open (SCROLL_KEYBOARD_TAPS)
//                 (PLAN_use-the-new-shared-components)
//==============================================================================================

import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'

import HistoryWithGraph from '@/components/HistoryWithGraph'
import InfoBox from '@/components/InfoBox'
import LinkText from '@/components/LinkText'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import Panel from '@/components/Panel'
import MyScreenScroll from 'rs7-shared-native/MyScreenScroll'
import SectionTabs from '@/components/SectionTabs'
import StatsList, { type StatsLine } from '@/components/StatsList'
import TabletHeader from '@/components/TabletHeader'
import { APP_FONTS, SCROLL_KEYBOARD_TAPS, STATS_GROUP_ALL, STATS_PERIOD_ALL } from '@/constants'
import { formatScoreValue, formatStatsDetail, formatStatsTitle } from '@/format'
import { useLayout } from '@/layoutContext'
import { useSnapshot } from '@/snapshotContext'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'
import { findPaid, pairStats, playerByPlid, playerHistory, type SnapshotIndex } from '@/snapshotQueries'
import type { table_PartnerStats, table_Players } from '@/types'
import { useSnapshotQuery } from '@/useSnapshotQuery'

type PairData = {
  player1: table_Players
  player2: table_Players
  pa_paid: number
  statsRows: table_PartnerStats[]
}

const SECTION_HISTORY = 'History'
const SECTION_STATS = 'Stats'
const SECTIONS = [SECTION_HISTORY, SECTION_STATS] as const

export default function PartnershipScreen() {
  const [section, setSection] = useState<string>(SECTION_HISTORY)

  const params = useLocalSearchParams<{ pl_plid1: string; pl_plid2: string }>()
  const { snapshot } = useSnapshot()
  const { isTablet } = useLayout()

  const pl_plid1 = Number(params.pl_plid1)
  const pl_plid2 = Number(params.pl_plid2)
  const pairQuery = useSnapshotQuery(held => loadPair(held, pl_plid1, pl_plid2), [pl_plid1, pl_plid2])
  const historyQuery = useSnapshotQuery(held => playerHistory(held, pl_plid1, pl_plid2), [pl_plid1, pl_plid2])

  const pair = pairQuery.data
  if (pairQuery.loading) {
    return (
      <MyScreenScroll>
        <InfoBox title='Loading…' />
      </MyScreenScroll>
    )
  }
  if (snapshot === null || pair === null) {
    return (
      <MyScreenScroll>
        <InfoBox title='Partnership not found' lines={['This pair is not in the downloaded results.']} />
      </MyScreenScroll>
    )
  }

  const { player1, player2, statsRows } = pair
  const title = `${player1.pl_name} & ${player2.pl_name}`
  const showHistory = section === SECTION_HISTORY
  const showStats = section === SECTION_STATS
  const isHistoryLoading = historyQuery.data === null
  const showHistoryLoading = isHistoryLoading && (isTablet || showHistory)
  const showHistoryRows = !isHistoryLoading && showHistory
  const showTabletHistory = !isHistoryLoading
  const pairHistory = historyQuery.data ?? []
  const historyRows = showHistory ? pairHistory : []
  const statsLines = showStats ? pairStatsLines(statsRows) : []
  const players = [player1, player2]
  const headingLines = pairHeadingLines(statsRows, pairHistory.length)
  const headingTexts = headingLines.map(line => (
    <Text key={line} style={styles.line}>
      {line}
    </Text>
  ))

  if (isTablet) {
    return (
      <MyScreenScroll gap={12} keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}>
        <TabletHeader snapshot={snapshot} />
        <Panel>
          <View style={styles.names}>
            <LinkText label={player1.pl_name} bold onPress={() => openPlayer(player1.pl_plid)} />
            <Text style={styles.with}>with</Text>
            <LinkText label={player2.pl_name} bold onPress={() => openPlayer(player2.pl_plid)} />
          </View>
          {headingTexts}
        </Panel>
        {showHistoryLoading && <InfoBox title='Loading…' />}
        {showTabletHistory && <HistoryWithGraph rows={pairHistory} pl_plid={pl_plid1} showPartner={false} />}
      </MyScreenScroll>
    )
  }

  return (
    <MyScreenScroll gap={12} keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}>
      <InfoBox title={title} lines={headingLines} />
      <MyListBox heading='Players'>
        {players.map(player => (
          <MyListRow key={player.pl_plid} title={player.pl_name} detail={player.pl_grade} onPress={() => openPlayer(player.pl_plid)} />
        ))}
      </MyListBox>
      <SectionTabs choices={SECTIONS} selected={section} onSelect={setSection} />
      {showHistoryLoading && <InfoBox title='Loading…' />}
      {showHistoryRows && <HistoryWithGraph rows={historyRows} pl_plid={pl_plid1} showPartner={false} />}
      {showStats && <StatsList lines={statsLines} />}
    </MyScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  loadPair — the pair's two players, their partnership and its ta2 rows
//  Params:  snapshot           — the held snapshot
//           pl_plid1, pl_plid2 — the two players
//  Returns: { player1, player2, pa_paid, statsRows }, or null when either player or the
//           partnership isn't in the snapshot
//----------------------------------------------------------------------------------------------
async function loadPair(snapshot: SnapshotIndex, pl_plid1: number, pl_plid2: number): Promise<PairData | null> {
  const player1 = await playerByPlid(snapshot, pl_plid1)
  const player2 = await playerByPlid(snapshot, pl_plid2)
  const pa_paid = await findPaid(snapshot, pl_plid1, pl_plid2)
  if (player1 === null || player2 === null || pa_paid === null) return null
  const statsRows = await pairStats(snapshot, pa_paid)
  const pair: PairData = { player1, player2, pa_paid, statsRows }
  return pair
}

//----------------------------------------------------------------------------------------------
//  pairHeadingLines — the heading lines under the pair's names, as the web's partnership view
//  Params:  statsRows     — the pair's ta2 rows (pairStats)
//           historyLength — the pair's history rows, used when there is no all-time ta2 row
//  Returns: 'N sessions together', then 'MP avg: x' per scoring type played (all groups,
//           all time)
//----------------------------------------------------------------------------------------------
function pairHeadingLines(statsRows: table_PartnerStats[], historyLength: number): string[] {
  const allTimeRows = statsRows.filter(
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
//  Params:  statsRows — the pair's ta2 rows (pairStats)
//  Returns: the lines in pairStats order
//----------------------------------------------------------------------------------------------
function pairStatsLines(statsRows: table_PartnerStats[]): StatsLine[] {
  const lines = statsRows.map(row => {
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

const styles = StyleSheet.create({
  names: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 4 },
  with: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.heading, color: TABLET_COLORS.muted },
  line: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.body }
})
