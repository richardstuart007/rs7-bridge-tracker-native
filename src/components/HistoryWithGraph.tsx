//==============================================================================================
//  1) DESCRIPTION
//    HistoryWithGraph — History with the web's Data / Graph switch above it: Data shows the
//    History table or list (HistoryList), Graph the performance graph (PerformanceGraph) with
//    its own scoring choice. Used by the player and partnership screens, tablet and phone, so
//    both read the same.
//
//    Parameters:
//      rows        — the sessions (playerHistory), summaries included
//      pl_plid     — the player whose pair is highlighted on the session opened
//      showPartner — true on a player's History (Partner column, "All partners" line, graph of
//                    the filtered rows); false on a partnership (graph of all the pair's rows)
//
//  2) NOTES
//    Starts on Data, as the web. The History filters are held here (useHistoryFilters), so
//    they stay set while switching and the player's graph uses the filtered rows (web).
//    Graph scoring: a player starts on MP; a partnership on the type the pair plays most,
//    until one is chosen (web).
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//    2026-12-29 — the graph (PerformanceGraph) with its scoring choice; History filters held
//                 here; used on the phone too (PLAN_build-the-performance-graphs)
//==============================================================================================

import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { ScoreTypeChips } from '@/components/ChoiceChips'
import HistoryList from '@/components/HistoryList'
import PerformanceGraph from '@/components/PerformanceGraph'
import SectionTabs from '@/components/SectionTabs'
import { SCORING_TYPES } from '@/constants'
import { mostPlayedInHistory, type HistoryRow } from '@/snapshotQueries'
import { useHistoryFilters } from '@/useHistoryFilters'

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
  const [graph_se_score_type, setGraph_se_score_type] = useState<string | null>(null)

  const history = useHistoryFilters(rows)

  const showData = view === VIEW_DATA
  const showGraph = view === VIEW_GRAPH
  const defaultScoreType = showPartner ? SCORING_TYPES[0] : mostPlayedInHistory(rows)
  const shownScoreType = graph_se_score_type ?? defaultScoreType
  const graphRows = showPartner ? history.filteredRows : rows

  return (
    <View style={styles.box}>
      <SectionTabs choices={VIEWS} selected={view} onSelect={setView} />
      {showData && <HistoryList rows={rows} history={history} pl_plid={pl_plid} showPartner={showPartner} />}
      {showGraph && <ScoreTypeChips selected={shownScoreType} onSelect={setGraph_se_score_type} />}
      {showGraph && <PerformanceGraph rows={graphRows} pl_plid={pl_plid} se_score_type={shownScoreType} showAllPartners={showPartner} />}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { gap: 8 }
})
