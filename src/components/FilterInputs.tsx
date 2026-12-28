//==============================================================================================
//  1) DESCRIPTION
//    FilterInputs — the two typed filter boxes, labelled, with one look:
//      TextFilterInput — a text box (a name, an event, a date)
//      NumberInput     — a number box: the phone's number keyboard, no spinner arrows
//
//    Parameters (both):
//      label        — the text before the box, e.g. 'Name'
//      value        — what is typed ('' when empty)
//      onChangeText — called with the new text
//      placeholder  — optional grey hint shown while empty
//      compact      — optional; true hides the label and uses a small box (a tablet table's
//                     filter row, where the column heading names it)
//
//  2) NOTES
//    A number box keeps its text; the query turns it into a number (an empty or unreadable box
//    is no filter).
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — compact (PLAN_performance-graphs step 7b)
//==============================================================================================

import { StyleSheet, Text, TextInput, View } from 'react-native'

import { APP_BAR_COLOR, APP_FONTS } from '@/constants'

type Props = {
  label: string
  value: string
  onChangeText: (text: string) => void
  placeholder?: string
  compact?: boolean
}

export function TextFilterInput(props: Props) {
  const { label, value, onChangeText, placeholder, compact = false } = props

  const showLabel = !compact
  const inputStyle = compact ? [styles.input, styles.compact] : styles.input

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={inputStyle}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        autoCorrect={false}
        autoCapitalize='none'
      />
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  NumberInput — a labelled number box
//  Params:  as TextFilterInput
//----------------------------------------------------------------------------------------------
export function NumberInput(props: Props) {
  const { label, value, onChangeText, placeholder, compact = false } = props

  const showLabel = !compact
  const inputStyle = compact ? [styles.input, styles.compact] : [styles.input, styles.number]

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={inputStyle}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType='numeric'
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#000000', width: 104 },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: APP_BAR_COLOR,
    paddingVertical: 6,
    paddingHorizontal: 10,
    fontFamily: APP_FONTS.regular,
    fontSize: 15
  },
  number: { flex: 0, width: 100 },
  compact: { paddingVertical: 3, paddingHorizontal: 6, borderRadius: 4, borderColor: '#d1d5db', fontSize: 12 }
})
