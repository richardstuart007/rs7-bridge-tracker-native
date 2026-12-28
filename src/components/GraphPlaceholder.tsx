//==============================================================================================
//  1) DESCRIPTION
//    GraphPlaceholder — an empty panel where a performance graph will go, until the graphs are
//    built (PLAN_performance-graphs steps 4–5).
//
//    Parameters:
//      height — the panel's height (the graph's own height when built)
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

import { StyleSheet, Text, View } from 'react-native'

import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

type Props = {
  height: number
}

export default function GraphPlaceholder(props: Props) {
  const { height } = props

  const boxStyle = [styles.box, { height }]

  return (
    <View style={boxStyle}>
      <Text style={styles.heading}>Performance Over Time</Text>
      <Text style={styles.note}>The graph is not built yet.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: TABLET_COLORS.faint,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: TABLET_COLORS.headerBack
  },
  heading: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.heading, color: TABLET_COLORS.muted },
  note: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.faint }
})
