//==============================================================================================
//  1) DESCRIPTION
//    SectionTabs — a row of ActionButtons choosing which section of a screen is shown (Player:
//    History / Partners / Stats; Partnership: History / Stats). The chosen one is drawn
//    outlined.
//
//    Parameters:
//      choices  — the section labels, in order
//      selected — the chosen label
//      onSelect — called with the label tapped
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import { StyleSheet, View } from 'react-native'

import ActionButton from '@/components/ActionButton'

type Props = {
  choices: readonly string[]
  selected: string
  onSelect: (choice: string) => void
}

export default function SectionTabs(props: Props) {
  const { choices, selected, onSelect } = props

  const tabs = choices.map(choice => ({ choice, isSelected: choice === selected }))

  return (
    <View style={styles.row}>
      {tabs.map(tab => (
        <ActionButton key={tab.choice} label={tab.choice} small selected={tab.isSelected} onPress={() => onSelect(tab.choice)} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
})
