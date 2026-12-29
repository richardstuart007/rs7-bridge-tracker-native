//==============================================================================================
//  1) DESCRIPTION
//    ColorChip — a small on / off chip filled with its own colour when on (white text), grey
//    outline when off: the graph's "Show on graph:" chips (web PerformanceChart partner chips).
//
//    Parameters:
//      label    — the chip text
//      color    — the fill colour when on (the line's colour)
//      selected — true when on
//      bold     — true for bold text (the "All partners" chip)
//      onPress  — called on tap
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_build-the-performance-graphs)
//==============================================================================================

import { Pressable, StyleSheet, Text } from 'react-native'

import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

type Props = {
  label: string
  color: string
  selected: boolean
  bold?: boolean
  onPress: () => void
}

export default function ColorChip(props: Props) {
  const { label, color, selected, bold = false, onPress } = props

  const chipStyle = selected ? [styles.chip, { backgroundColor: color, borderColor: color }] : [styles.chip, styles.chipOff]
  const textStyle = [styles.text, selected ? styles.textOn : styles.textOff, bold ? styles.bold : null]

  return (
    <Pressable onPress={onPress} style={chipStyle}>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  chip: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  chipOff: { borderColor: '#d1d5db', backgroundColor: TABLET_COLORS.panelBack },
  text: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small },
  textOn: { color: '#ffffff' },
  textOff: { color: TABLET_COLORS.muted },
  bold: { fontFamily: APP_FONTS.bold }
})
