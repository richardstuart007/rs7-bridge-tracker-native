//==============================================================================================
//  1) DESCRIPTION
//    ListRow — one row of a list: a butter-yellow card with a name on one line and a detail
//    line below it, optionally ending in a badge at the right. Shown inside a ListBox. Tappable
//    when given onPress; pale blue when highlighted.
//
//    Parameters:
//      title   — the name, kept to one line, ending in "…" when it doesn't fit
//      detail  — the line below; may run to more than one line
//      result  — optional badge at the right-hand end of the detail line, e.g.
//                { text: '28/34 82%', color } — white with the text in its score-band colour
//      onPress — optional tap on the row; without it the row is not tappable
//      highlighted — optional; true draws the row in HIGHLIGHT_COLOR
//
//  3) CHANGE HISTORY
//    2026-10-25 — was SubjectRow (subject + sb_title); now one row per video (rf_desc), so
//                 Lebensohl's 5 parts are separate quizzes
//    2026-12-18 — props reference + questionCount → quiz (a quiz may be a whole subject)
//    2026-12-19 — renamed ReferenceRow → QuizRow
//    2026-12-19 — renamed QuizRow → ListRow, used for subjects and quizzes: props quiz →
//                 title, detail, icon; the name stays on one line ("…" when too long)
//    2026-12-20 — new prop result (last-result badge)
//    2026-12-20 — butter-yellow card with black text (was a QUIZ_COLOR row); larger text; icon prop
//                 and ROW_ICON_* removed (no › or ▶)
//    2026-12-20 — name bold italic, size 14 (was bold, 18)
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-21 — result badge after the detail, at the right (was before it)
//    2026-12-24 — copied into rs7-bridge-tracker-native; onPress optional, highlighted added
//==============================================================================================

import { Pressable, StyleSheet, Text, View } from 'react-native'

import { APP_FONTS, HIGHLIGHT_COLOR, ROW_COLOR } from '@/constants'

export type ListRowResult = {
  text: string
  color: string
}

type Props = {
  title: string
  detail: string
  result?: ListRowResult
  onPress?: () => void
  highlighted?: boolean
}

export default function ListRow(props: Props) {
  const { title, detail, result, onPress, highlighted = false } = props

  const isTappable = onPress !== undefined
  const isDisabled = !isTappable
  const accessibilityRole = isTappable ? 'button' : undefined
  const rowStyle = highlighted ? [styles.row, styles.highlighted] : styles.row

  const showResult = result !== undefined
  const resultText = result?.text ?? ''
  const resultTextStyle = [styles.resultText, { color: result?.color ?? '#000000' }]

  return (
    <Pressable onPress={onPress} disabled={isDisabled} accessibilityRole={accessibilityRole} style={rowStyle}>
      <View style={styles.textBlock}>
        <Text style={styles.name} numberOfLines={1} ellipsizeMode='tail'>
          {title}
        </Text>
        <View style={styles.detailRow}>
          <Text style={styles.status}>{detail}</Text>
          {showResult && (
            <View style={styles.resultBadge}>
              <Text style={resultTextStyle}>{resultText}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ROW_COLOR,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12
  },
  highlighted: { backgroundColor: HIGHLIGHT_COLOR },
  textBlock: { flex: 1, gap: 4 },
  name: { color: '#000000', fontFamily: APP_FONTS.boldItalic, fontSize: 14 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultBadge: { backgroundColor: '#ffffff', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 },
  resultText: { fontFamily: APP_FONTS.bold, fontSize: 13 },
  status: { color: '#000000', fontFamily: APP_FONTS.regular, fontSize: 14, flex: 1 }
})
