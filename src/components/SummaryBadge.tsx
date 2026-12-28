//==============================================================================================
//  1) DESCRIPTION
//    SummaryBadge — the small amber "Summary" badge marking a summary session in a tablet
//    table (web: 'rounded bg-amber-100 text-amber-700').
//
//    Parameters: none
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//==============================================================================================

import { StyleSheet, Text, View } from 'react-native'

import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

export default function SummaryBadge() {
  return (
    <View style={styles.badge}>
      <Text style={styles.text}>Summary</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { backgroundColor: TABLET_COLORS.summaryBack, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 },
  text: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.summaryText }
})
