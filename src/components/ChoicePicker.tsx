//==============================================================================================
//  1) DESCRIPTION
//    ChoicePicker — a small box showing one chosen value; tapping opens a list to pick another.
//    The tablet's version of the web's single-choice dropdowns in a table's filter row (day,
//    summary / session, scoring, minimum sessions).
//
//    Parameters:
//      label    — the list's heading, e.g. 'Scoring'
//      choices  — the values with their text, in the order shown
//      selected — the chosen value
//      onSelect — called with the value picked (the list then closes)
//
//  2) NOTES
//    MultiPicker is its many-values sibling; this one keeps the same look in compact form.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//    2026-12-30 — the list opens in MyPopup (was a full-screen Modal; its × closes it, so no
//                 Close button), with MyListRow (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import MyListRow from 'rs7-shared-native/MyListRow'
import MyPopup from 'rs7-shared-native/MyPopup'

import type { Choice } from '@/components/ChoiceChips'
import { APP_FONTS, BOX_TITLE_COLOR, HIGHLIGHT_COLOR } from '@/constants'

type Props<T extends string | number> = {
  label: string
  choices: Choice<T>[]
  selected: T
  onSelect: (value: T) => void
}

export default function ChoicePicker<T extends string | number>(props: Props<T>) {
  const { label, choices, selected, onSelect } = props

  const [isOpen, setIsOpen] = useState(false)

  const buttonText = choices.find(choice => choice.value === selected)?.label ?? String(selected)
  const rows = choices.map(choice => {
    const isChosen = choice.value === selected
    const backgroundColor = isChosen ? HIGHLIGHT_COLOR : undefined
    const row = { key: String(choice.value), value: choice.value, title: isChosen ? `✓ ${choice.label}` : choice.label, backgroundColor }
    return row
  })

  return (
    <View>
      <Pressable onPress={() => setIsOpen(true)} accessibilityRole='button' style={styles.button}>
        <Text style={styles.buttonText}>{`${buttonText} ▾`}</Text>
      </Pressable>
      <MyPopup isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.heading}>{label}</Text>
          {rows.map(row => (
            <MyListRow key={row.key} title={row.title} detail='' backgroundColor={row.backgroundColor} onPress={() => pick(row.value)} />
          ))}
        </View>
      </MyPopup>
    </View>
  )

  //----------------------------------------------------------------------------------------------
  //  pick — chooses a value and closes the list
  //  Params:  value — the value tapped
  //----------------------------------------------------------------------------------------------
  function pick(value: T): void {
    onSelect(value)
    setIsOpen(false)
  }
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#ffffff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 3,
    paddingHorizontal: 6
  },
  buttonText: { fontFamily: APP_FONTS.regular, fontSize: 12, color: '#000000' },
  sheet: { gap: 6 },
  heading: { fontFamily: APP_FONTS.bold, fontSize: 18, color: BOX_TITLE_COLOR }
})
