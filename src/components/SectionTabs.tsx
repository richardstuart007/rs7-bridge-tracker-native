//==============================================================================================
//  1) DESCRIPTION
//    SectionTabs — a row of rs7-shared-native MyTab pills choosing which section of a screen is
//    shown (Home: Home / Players / Rankings; Player: History / Partners / Stats; Partnership:
//    History / Stats; History: Data / Graph). The chosen one is filled in BUTTON_COLOR.
//
//    Parameters:
//      choices  — the section labels, in order
//      selected — the chosen label
//      onSelect — called with the label tapped
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-30 — MyTab pills (were ActionButtons) (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { StyleSheet, View } from 'react-native'
import { MyTab } from 'rs7-shared-native/MyTab'

import { BUTTON_COLOR } from '@/constants'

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
        <MyTab key={tab.choice} variant='pill' active={tab.isSelected} activeColor={BUTTON_COLOR} onPress={() => onSelect(tab.choice)}>
          {tab.choice}
        </MyTab>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
})
