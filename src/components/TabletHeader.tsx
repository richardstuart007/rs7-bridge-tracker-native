//==============================================================================================
//  1) DESCRIPTION
//    TabletHeader — the thin header at the top of the tablet's player, partnership and session
//    pages (web AppHeader): "Results up to <date>", the Find a player box and a Home link.
//    ResultsUpTo — the "Results up to Sat 12 Dec 2026" line on its own, also used on Home.
//
//    TabletHeader parameters:
//      snapshot — the held snapshot
//    ResultsUpTo parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    The web header starts with the app name; the app's top bar already shows it, so it is
//    not repeated here. The date is the snapshot's exp_results_to (web: the newest session
//    date).
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

import { StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'

import LinkText from '@/components/LinkText'
import PlayerSearchBox from '@/components/PlayerSearchBox'
import { APP_FONTS } from '@/constants'
import { formatSessionDate } from '@/format'
import type { SnapshotIndex } from '@/snapshotQueries'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

const SEARCH_WIDTH = 288

type Props = {
  snapshot: SnapshotIndex
}

export default function TabletHeader(props: Props) {
  const { snapshot } = props

  return (
    <View style={styles.header}>
      <ResultsUpTo snapshot={snapshot} />
      <View style={styles.search}>
        <PlayerSearchBox snapshot={snapshot} placeholder='Find a player…' />
      </View>
      <View style={styles.home}>
        <LinkText label='Home' onPress={openHome} />
      </View>
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  ResultsUpTo — "Results up to <date>" in small grey text
//  Params:  snapshot — the held snapshot
//----------------------------------------------------------------------------------------------
export function ResultsUpTo(props: { snapshot: SnapshotIndex }) {
  const { snapshot } = props
  const text = `Results up to ${formatSessionDate(snapshot.data.texp_export.exp_results_to)}`
  return <Text style={styles.resultsUpTo}>{text}</Text>
}

//----------------------------------------------------------------------------------------------
//  openHome — goes back to the Home screen
//----------------------------------------------------------------------------------------------
function openHome(): void {
  router.dismissTo('/')
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 24,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: TABLET_COLORS.border
  },
  search: { width: SEARCH_WIDTH },
  home: { marginLeft: 'auto', paddingTop: 6 },
  resultsUpTo: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.faint, paddingTop: 8 }
})
