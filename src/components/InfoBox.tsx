//==============================================================================================
//  1) DESCRIPTION
//    InfoBox — the light blue box, outlined in blue, that names what a screen is about: the
//    snapshot on Home, the player on Player, the pair on Partnership, the session on Session.
//    A bold title (with an optional item at its right, e.g. the My players star) over plain
//    lines. One component for every screen, so a change to its look is made once.
//
//    Parameters:
//      title    — the bold name; a long one wraps
//      lines    — optional plain lines below the title, in order
//      right    — optional item drawn at the right of the title
//      children — optional extra content at the bottom (e.g. a button)
//
//  2) NOTES
//    Its look follows rs7-bridgequiz-native's BlueBox (same colours), which names what is open
//    there.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { APP_FONTS, BUTTON_COLOR, HIGHLIGHT_COLOR } from '@/constants'

type Props = {
  title: string
  lines?: string[]
  right?: ReactNode
  children?: ReactNode
}

export default function InfoBox(props: Props) {
  const { title, lines = [], right, children } = props

  const keyedLines = lines.map((text, index) => ({ key: String(index), text }))

  return (
    <View style={styles.box}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        {right}
      </View>
      {keyedLines.map(line => (
        <Text key={line.key} style={styles.line}>
          {line.text}
        </Text>
      ))}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 8,
    borderWidth: 2,
    borderColor: BUTTON_COLOR,
    backgroundColor: HIGHLIGHT_COLOR,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 4
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontFamily: APP_FONTS.bold, fontSize: 20, lineHeight: 26, color: '#000000' },
  line: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#000000' }
})
