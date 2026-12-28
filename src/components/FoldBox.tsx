//==============================================================================================
//  1) DESCRIPTION
//    FoldBox — a tablet Panel whose heading folds its content away and back (web MyBox
//    collapsible, e.g. the player page's "Player summary").
//
//    Parameters:
//      title    — the heading
//      children — the content shown while open
//
//  2) NOTES
//    Starts open, as the web's defaultOpen. The web remembers open / closed in the browser;
//    here it is kept while the screen is open.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

type Props = {
  title: string
  children: ReactNode
}

export default function FoldBox(props: Props) {
  const { title, children } = props

  const [isOpen, setIsOpen] = useState(true)

  const headingText = `${isOpen ? '▾' : '▸'} ${title}`

  return (
    <View style={styles.box}>
      <Pressable onPress={() => setIsOpen(!isOpen)} accessibilityRole='button'>
        <Text style={styles.heading}>{headingText}</Text>
      </Pressable>
      {isOpen && <View style={styles.body}>{children}</View>}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { backgroundColor: TABLET_COLORS.panelBack, borderWidth: 1, borderColor: TABLET_COLORS.border, borderRadius: 4, padding: 16, gap: 8 },
  heading: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.heading, color: '#1f2937' },
  body: { gap: 2 }
})
