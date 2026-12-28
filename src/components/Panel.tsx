//==============================================================================================
//  1) DESCRIPTION
//    Panel — a tablet-layout box: a thin grey border round white, an optional heading with a
//    grey note after it and optional controls at the right, then its content (web: 'rounded
//    border border-gray-200 p-4' with an h2).
//
//    Parameters:
//      heading  — optional heading text
//      note     — optional grey text after the heading (e.g. '12 found')
//      right    — optional controls at the right of the heading row
//      children — the content
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

type Props = {
  heading?: string
  note?: string
  right?: ReactNode
  children?: ReactNode
}

export default function Panel(props: Props) {
  const { heading, note, right, children } = props

  const showHeadingRow = heading !== undefined || right !== undefined
  const headingText = heading ?? ''
  const noteText = note ?? ''
  const showNote = note !== undefined && note !== ''

  return (
    <View style={styles.panel}>
      {showHeadingRow && (
        <View style={styles.headingRow}>
          <Text style={styles.heading}>
            {headingText}
            {showNote && <Text style={styles.note}>{`  ${noteText}`}</Text>}
          </Text>
          {right}
        </View>
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: TABLET_COLORS.panelBack,
    borderWidth: 1,
    borderColor: TABLET_COLORS.border,
    borderRadius: 4,
    padding: 16,
    gap: 12
  },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  heading: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.heading, color: '#1f2937' },
  note: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.faint }
})
