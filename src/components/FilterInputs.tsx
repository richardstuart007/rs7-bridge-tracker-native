//==============================================================================================
//  1) DESCRIPTION
//    FilterInputs — the two typed filter boxes, labelled, with one look:
//      TextFilterInput — a text box (a name, an event, a date)
//      NumberInput     — a whole-number box (rs7-shared-native's MyInputNumeric): the phone's
//                        number keyboard, digits only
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
//    A number filter is kept as text, as the queries take it ('' is no filter): NumberInput turns
//    it into MyInputNumeric's number and back. Whole numbers only, in every number filter (agreed
//    2026-12-31: none has decimals). The boxes take no style, so the box's width is set by the
//    View around it.
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — compact (PLAN_performance-graphs step 7b)
//    2026-12-30 — the boxes are MyInput; compact only hides the label now (MyInput has one
//                 size) (PLAN_move-to-rs7-shared-native-components)
//    2026-12-31 — NumberInput is MyInputNumeric, whole numbers (PLAN_use-the-new-shared-components)
//==============================================================================================

import { StyleSheet, Text, View } from 'react-native'
import { MyInput } from 'rs7-shared-native/MyInput'
import { MyInputNumeric } from 'rs7-shared-native/MyInputNumeric'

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
  const numberValue = value.trim() === '' ? '' : Number(value)

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      <View style={boxStyle}>
        <MyInputNumeric value={numberValue} onChange={changeNumber} placeholder={placeholder} />
      </View>
    </View>
  )

  //----------------------------------------------------------------------------------------------
  //  changeNumber — passes MyInputNumeric's number on as the filter's text ('' when emptied)
  //  Params:  number — the number typed, or null when the box is emptied
  //----------------------------------------------------------------------------------------------
  function changeNumber(number: number | null): void {
    const text = number === null ? '' : String(number)
    onChangeText(text)
  }
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#000000', width: 104 },
  box: { flex: 1 },
  numberBox: { width: 100 }
})
