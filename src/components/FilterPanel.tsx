//==============================================================================================
//  1) DESCRIPTION
//    FilterPanel — the fold-away filters above a list (Players, Rankings, History): a heading
//    "▸ Filters" that opens and closes it, showing "(N on)" and a Clear button while any
//    filter is set. On a phone this stands in for the web's filter above each column.
//
//    Parameters:
//      activeCount — how many filters are set (0: no count, no Clear)
//      onClear     — sets every filter back to off
//      children    — the filter controls, shown while open
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { MyButton } from 'rs7-shared-native/MyButton'
import { APP_FONTS, BOX_TITLE_COLOR } from '@/constants'

type Props = {
  activeCount: number
  onClear: () => void
  children: ReactNode
}

export default function FilterPanel(props: Props) {
  const { activeCount, onClear, children } = props

  const [isOpen, setIsOpen] = useState(false)

  const arrow = isOpen ? '▾' : '▸'
  const countText = activeCount > 0 ? ` (${activeCount} on)` : ''
  const headingText = `${arrow} Filters${countText}`
  const showClear = activeCount > 0

  return (
    <View style={styles.panel}>
      <View style={styles.headingRow}>
        <Pressable onPress={() => setIsOpen(!isOpen)} accessibilityRole='button' style={styles.heading}>
          <Text style={styles.headingText}>{headingText}</Text>
        </Pressable>
        {showClear && <MyButton onPress={onClear}>Clear</MyButton>}
      </View>
      {isOpen && <View style={styles.body}>{children}</View>}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { gap: 10 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { paddingVertical: 4, flex: 1 },
  headingText: { fontFamily: APP_FONTS.bold, fontSize: 15, color: BOX_TITLE_COLOR },
  body: { gap: 10 }
})
