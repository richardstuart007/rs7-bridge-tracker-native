//==============================================================================================
//  1) DESCRIPTION
//    LinkText — tappable blue text, the tablet layout's version of a web link (a name that
//    opens a player, "Pair ›", "Home", a round number).
//
//    Parameters:
//      label   — the text
//      onPress — called when tapped
//      small   — optional; true for the small text size
//      bold    — optional; true for bold (the web's font-medium names)
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

import { Pressable, StyleSheet, Text } from 'react-native'

import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

type Props = {
  label: string
  onPress: () => void
  small?: boolean
  bold?: boolean
}

export default function LinkText(props: Props) {
  const { label, onPress, small = false, bold = false } = props

  const textStyle = [styles.text, small && styles.small, bold && styles.bold]

  return (
    <Pressable onPress={onPress} accessibilityRole='link' hitSlop={6}>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  text: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.link },
  small: { fontSize: TABLET_TEXT.small },
  bold: { fontFamily: APP_FONTS.bold }
})
