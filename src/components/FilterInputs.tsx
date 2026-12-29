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
//    is no filter). Both boxes are rs7-shared-native's MyInput (its own size and border); the
//    number box is MyInput with the number keyboard, not MyInputNumeric, which allows whole
//    numbers only (a minimum rating can have decimals). MyInput takes no style, so the box's
//    width is set by the View around it.
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — compact (PLAN_performance-graphs step 7b)
//    2026-12-30 — the boxes are MyInput; compact only hides the label now (MyInput has one
//                 size) (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { StyleSheet, Text, View } from 'react-native'
import { MyInput } from 'rs7-shared-native/MyInput'

import { APP_FONTS } from '@/constants'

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

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      <View style={styles.box}>
        <MyInput value={value} onChangeText={onChangeText} placeholder={placeholder} autoCorrect={false} autoCapitalize='none' />
      </View>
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
  const boxStyle = compact ? styles.box : styles.numberBox

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      <View style={boxStyle}>
        <MyInput value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType='numeric' />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#000000', width: 104 },
  box: { flex: 1 },
  numberBox: { width: 100 }
})
