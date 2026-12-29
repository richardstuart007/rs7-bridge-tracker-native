//==============================================================================================
//  1) DESCRIPTION
//    MultiPicker — a labelled filter choosing any number of values from a list (rank, grade,
//    club, event type, partner, tournament). Shows "All" or "N chosen"; tapping opens a list
//    (rs7-shared-native's MyPopup) you can search, with a tick on each chosen value, and Done.
//
//    Parameters:
//      label    — the text before the button, e.g. 'Club'
//      choices  — the values with their text, in the order shown
//      selected — the chosen values; empty means no filter ("All")
//      onChange — called with the new set after each tap
//      compact  — optional; true hides the label before the button (a tablet table's filter
//                 row, where the column heading names it); the list's heading still uses it
//
//  2) NOTES
//    The web uses a multi-select dropdown; club has about 130 choices, too many for a phone
//    dropdown, so this opens a searchable list instead (agreed in PLAN_web-parity).
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — compact (PLAN_performance-graphs step 7b)
//    2026-12-30 — the list opens in MyPopup (was a full-screen Modal), with MyInput, MyButton
//                 and MyListRow (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { MyButton } from 'rs7-shared-native/MyButton'
import { MyInput } from 'rs7-shared-native/MyInput'
import MyListRow from 'rs7-shared-native/MyListRow'
import MyPopup from 'rs7-shared-native/MyPopup'

import type { Choice } from '@/components/ChoiceChips'
import { APP_BAR_COLOR, APP_FONTS, BOX_TITLE_COLOR, HIGHLIGHT_COLOR } from '@/constants'

type Props = {
  label: string
  choices: Choice<string>[]
  selected: Set<string>
  onChange: (selected: Set<string>) => void
  compact?: boolean
}

export default function MultiPicker(props: Props) {
  const { label, choices, selected, onChange, compact = false } = props

  const [isOpen, setIsOpen] = useState(false)
  const [searchText, setSearchText] = useState('')

  const buttonText = selected.size === 0 ? 'All' : `${selected.size} chosen`
  const typed = searchText.trim().toLowerCase()
  const shownChoices = choices
    .filter(choice => typed === '' || choice.label.toLowerCase().includes(typed))
    .map(choice => {
      const isChosen = selected.has(choice.value)
      const backgroundColor = isChosen ? HIGHLIGHT_COLOR : undefined
      const row = { ...choice, title: isChosen ? `✓ ${choice.label}` : choice.label, backgroundColor }
      return row
    })
  const heading = `${label}: ${buttonText}`
  const showLabel = !compact
  const buttonStyle = compact ? [styles.button, styles.compactButton] : styles.button
  const buttonTextStyle = compact ? [styles.buttonText, styles.compactText] : styles.buttonText

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      <Pressable onPress={() => setIsOpen(true)} accessibilityRole='button' style={buttonStyle}>
        <Text style={buttonTextStyle}>{buttonText}</Text>
      </Pressable>
      <MyPopup isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.heading}>{heading}</Text>
          <MyInput value={searchText} onChangeText={setSearchText} placeholder='Search' autoCorrect={false} />
          <View style={styles.actions}>
            <MyButton onPress={() => onChange(new Set())}>All (clear)</MyButton>
            <MyButton onPress={() => setIsOpen(false)}>Done</MyButton>
          </View>
          <View style={styles.list}>
            {shownChoices.map(choice => (
              <MyListRow key={choice.value} title={choice.title} detail='' backgroundColor={choice.backgroundColor} onPress={() => toggle(choice.value)} />
            ))}
          </View>
        </View>
      </MyPopup>
    </View>
  )

  //----------------------------------------------------------------------------------------------
  //  toggle — adds a value to the chosen set, or takes it out if already chosen
  //  Params:  value — the value tapped
  //----------------------------------------------------------------------------------------------
  function toggle(value: string): void {
    const next = new Set(selected)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    onChange(next)
  }
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#000000', width: 104 },
  button: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: APP_BAR_COLOR,
    paddingVertical: 6,
    paddingHorizontal: 10
  },
  buttonText: { fontFamily: APP_FONTS.regular, fontSize: 15, color: '#000000' },
  compactButton: { paddingVertical: 3, paddingHorizontal: 6, borderRadius: 4, borderColor: '#d1d5db' },
  compactText: { fontSize: 12 },
  sheet: { gap: 10 },
  heading: { fontFamily: APP_FONTS.bold, fontSize: 18, color: BOX_TITLE_COLOR },
  actions: { flexDirection: 'row', gap: 8 },
  list: { gap: 6 }
})
