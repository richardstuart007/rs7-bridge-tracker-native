//==============================================================================================
//  1) DESCRIPTION
//    ActionButton — the app's blue button with white text (Download, Show more, round
//    choices). One component, so every button looks the same.
//
//    Parameters:
//      label    — the button text
//      onPress  — tap on the button
//      disabled — optional; true greys the button and ignores taps
//      small    — optional; true for a compact button (e.g. a row of round choices)
//      selected — optional; true draws the button outlined, marking the current choice
//
//  2) NOTES
//    Same blue as rs7-bridgequiz-native's buttons (BUTTON_COLOR).
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import { Pressable, StyleSheet, Text } from 'react-native'

import { APP_FONTS, BUTTON_COLOR } from '@/constants'

type Props = {
  label: string
  onPress: () => void
  disabled?: boolean
  small?: boolean
  selected?: boolean
}

export default function ActionButton(props: Props) {
  const { label, onPress, disabled = false, small = false, selected = false } = props

  const buttonStyle = [
    styles.button,
    small && styles.small,
    selected && styles.selected,
    disabled && styles.disabled
  ]
  const textStyle = [styles.text, small && styles.smallText, selected && styles.selectedText]

  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole='button' style={buttonStyle}>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { backgroundColor: BUTTON_COLOR, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  small: { paddingVertical: 6, paddingHorizontal: 12 },
  selected: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: BUTTON_COLOR },
  disabled: { opacity: 0.5 },
  text: { color: '#ffffff', fontFamily: APP_FONTS.bold, fontSize: 16 },
  smallText: { fontSize: 14 },
  selectedText: { color: BUTTON_COLOR }
})
