//==============================================================================================
//  1) DESCRIPTION
//    HistoryWithGraph — the tablet's History with the web's Data / Graph switch above it: Data
//    shows the History table (HistoryList), Graph the performance graph (for now an empty
//    GraphPlaceholder). Used by the player and partnership screens, so both read the same.
//
//    Parameters:
//      rows        — the sessions (playerHistory), summaries included
//      pl_plid     — the player whose pair is highlighted on the session opened
//      showPartner — true on a player's History (Partner column); false on a partnership
//
//  2) NOTES
//    Starts on Data, as the web. The graph is built later (PLAN_performance-graphs steps 4–5).
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//==============================================================================================

import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import GraphPlaceholder from '@/components/GraphPlaceholder'
import HistoryList from '@/components/HistoryList'
import SectionTabs from '@/components/SectionTabs'
import { CHART_HEIGHT_TABLET } from '@/constants'
import type { HistoryRow } from '@/snapshotQueries'

type Props = {
  rows: HistoryRow[]
  pl_plid: number
  showPartner: boolean
}

const VIEW_DATA = 'Data'
const VIEW_GRAPH = 'Graph'
const VIEWS = [VIEW_DATA, VIEW_GRAPH] as const

export default function HistoryWithGraph(props: Props) {
  const { rows, pl_plid, showPartner } = props

  const [view, setView] = useState<string>(VIEW_DATA)

  const showData = view === VIEW_DATA
  const showGraph = view === VIEW_GRAPH

  return (
    <View style={styles.box}>
      <SectionTabs choices={VIEWS} selected={view} onSelect={setView} />
      {showData && <HistoryList rows={rows} pl_plid={pl_plid} showPartner={showPartner} />}
      {showGraph && <GraphPlaceholder height={CHART_HEIGHT_TABLET} />}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { gap: 8 }
})
