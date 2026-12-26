//==============================================================================================
//  1) DESCRIPTION
//    MultiPicker — a labelled filter choosing any number of values from a list (rank, grade,
//    club, event type, partner, tournament). Shows "All" or "N chosen"; tapping opens a
//    full-screen list you can search, with a tick on each chosen value, and Done.
//
//    Parameters:
//      label    — the text before the button, e.g. 'Club'
//      choices  — the values with their text, in the order shown
//      selected — the chosen values; empty means no filter ("All")
//      onChange — called with the new set after each tap
//
//  2) NOTES
//    The web uses a multi-select dropdown; club has about 130 choices, too many for a phone
//    dropdown, so this opens a searchable list instead (agreed in PLAN_web-parity).
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//==============================================================================================

import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

import ActionButton from '@/components/ActionButton'
import ListRow from '@/components/ListRow'
import { APP_BAR_COLOR, APP_FONTS, APP_PALE_COLOR, BOX_TITLE_COLOR } from '@/constants'
import type { Choice } from '@/components/ChoiceChips'

type Props = {
  label: string
  choices: Choice<string>[]
  selected: Set<string>
  onChange: (selected: Set<string>) => void
}

export default function MultiPicker(props: Props) {
  const { label, choices, selected, onChange } = props

  const [isOpen, setIsOpen] = useState(false)
  const [searchText, setSearchText] = useState('')

  const buttonText = selected.size === 0 ? 'All' : `${selected.size} chosen`
  const typed = searchText.trim().toLowerCase()
  const shownChoices = choices
    .filter(choice => typed === '' || choice.label.toLowerCase().includes(typed))
    .map(choice => {
      const isChosen = selected.has(choice.value)
      const row = { ...choice, title: isChosen ? `✓ ${choice.label}` : choice.label, isChosen }
      return row
    })
  const heading = `${label}: ${buttonText}`

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => setIsOpen(true)} accessibilityRole='button' style={styles.button}>
        <Text style={styles.buttonText}>{buttonText}</Text>
      </Pressable>
      <Modal visible={isOpen} animationType='slide' onRequestClose={() => setIsOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.heading}>{heading}</Text>
          <TextInput
            style={styles.search}
            value={searchText}
            onChangeText={setSearchText}
            placeholder='Search'
            autoCorrect={false}
          />
          <View style={styles.actions}>
            <ActionButton label='All (clear)' small onPress={() => onChange(new Set())} />
            <ActionButton label='Done' small onPress={() => setIsOpen(false)} />
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {shownChoices.map(choice => (
              <ListRow key={choice.value} title={choice.title} detail='' highlighted={choice.isChosen} onPress={() => toggle(choice.value)} />
            ))}
          </ScrollView>
        </View>
      </Modal>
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
  sheet: { flex: 1, backgroundColor: APP_PALE_COLOR, padding: 16, paddingTop: 40, gap: 10 },
  heading: { fontFamily: APP_FONTS.bold, fontSize: 18, color: BOX_TITLE_COLOR },
  search: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: APP_BAR_COLOR,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontFamily: APP_FONTS.regular,
    fontSize: 16
  },
  actions: { flexDirection: 'row', gap: 8 },
  list: { gap: 6, paddingBottom: 24 }
})
