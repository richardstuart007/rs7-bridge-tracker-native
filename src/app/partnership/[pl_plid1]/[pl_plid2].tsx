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
import { APP_FONTS, STATS_GROUP_ALL, STATS_PERIOD_ALL } from '@/constants'
import { formatScoreValue, formatStatsDetail, formatStatsTitle } from '@/format'
import { useLayout } from '@/layoutContext'
import { useSnapshot } from '@/snapshotContext'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'
import { findPaid, pairStats, playerHistory, type SnapshotIndex } from '@/snapshotQueries'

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
  const player1 = snapshot?.playerByPlid.get(pl_plid1)
  const player2 = snapshot?.playerByPlid.get(pl_plid2)
  const pa_paid = snapshot === null ? null : findPaid(snapshot, pl_plid1, pl_plid2)
  if (snapshot === null || player1 === undefined || player2 === undefined || pa_paid === null) {
    return (
      <MyScreenScroll>
        <InfoBox title='Partnership not found' lines={['This pair is not in the downloaded results.']} />
      </MyScreenScroll>
    )
  }

  const title = `${player1.pl_name} & ${player2.pl_name}`
  const showHistory = section === SECTION_HISTORY
  const showStats = section === SECTION_STATS
  const pairHistory = playerHistory(snapshot, pl_plid1, pl_plid2)
  const historyRows = showHistory ? pairHistory : []
  const statsLines = showStats ? pairStatsLines(snapshot, pa_paid) : []
  const players = [player1, player2]
  const headingLines = pairHeadingLines(snapshot, pa_paid, pairHistory.length)
  const headingTexts = headingLines.map(line => (
    <Text key={line} style={styles.line}>
      {line}
    </Text>
  ))

  if (isTablet) {
    return (
      <MyScreenScroll gap={12}>
        <TabletHeader snapshot={snapshot} />
        <Panel>
          <View style={styles.names}>
            <LinkText label={player1.pl_name} bold onPress={() => openPlayer(player1.pl_plid)} />
            <Text style={styles.with}>with</Text>
            <LinkText label={player2.pl_name} bold onPress={() => openPlayer(player2.pl_plid)} />
          </View>
          {headingTexts}
        </Panel>
        <HistoryWithGraph rows={pairHistory} pl_plid={pl_plid1} showPartner={false} />
      </MyScreenScroll>
    )
  }

  return (
    <MyScreenScroll gap={12}>
      <InfoBox title={title} lines={headingLines} />
      <MyListBox heading='Players'>
        {players.map(player => (
          <MyListRow key={player.pl_plid} title={player.pl_name} detail={player.pl_grade} onPress={() => openPlayer(player.pl_plid)} />
        ))}
      </MyListBox>
      <SectionTabs choices={SECTIONS} selected={section} onSelect={setSection} />
      {showHistory && <HistoryWithGraph rows={historyRows} pl_plid={pl_plid1} showPartner={false} />}
      {showStats && <StatsList lines={statsLines} />}
    </MyScreenScroll>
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

const styles = StyleSheet.create({
  names: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 4 },
  with: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.heading, color: TABLET_COLORS.muted },
  line: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.body }
})
