//==============================================================================================
//  1) DESCRIPTION
//    TablePager — the paging bar under a tablet table, as the web's MyPaginationFooter: ‹ Prev,
//    the page numbers (with … for long runs), Next ›, and the rows-per-page choice.
//    usePager — the page state for a list of rows: which page, rows per page, and that page's
//    rows.
//
//    TablePager parameters:
//      pager — what usePager returned
//
//    usePager parameters:
//      rows — every row of the table (already filtered and sorted)
//    usePager returns:
//      page, setPage               — the page shown (from 1)
//      rowsPerPage, setRowsPerPage — rows per page (TABLE_PAGE_SIZE at first); changing it goes
//                                    back to page 1
//      totalPages                  — how many pages
//      pageRows                    — the rows of the page shown
//
//  2) NOTES
//    As on the web, the bar only shows when there is more than one page. A page past the end
//    (the rows shrank) shows the last page. A screen whose filters change sets page 1 itself.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import ActionButton from '@/components/ActionButton'
import ChoiceChips from '@/components/ChoiceChips'
import { APP_FONTS, TABLE_PAGE_SIZE, TABLE_ROWS_OPTIONS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

const GAP = '…'
const ROWS_CHOICES = TABLE_ROWS_OPTIONS.map(value => ({ value, label: `${value} rows` }))

export type Pager<Row> = {
  page: number
  setPage: (page: number) => void
  rowsPerPage: number
  setRowsPerPage: (rowsPerPage: number) => void
  totalPages: number
  pageRows: Row[]
}

export function usePager<Row>(rows: Row[]): Pager<Row> {
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPageState] = useState(TABLE_PAGE_SIZE)

  //----------------------------------------------------------------------------------------------
  //  setRowsPerPage — changes the rows per page and goes back to page 1
  //  Params:  value — the rows per page chosen
  //----------------------------------------------------------------------------------------------
  function setRowsPerPage(value: number): void {
    setRowsPerPageState(value)
    setPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage))
  const shownPage = Math.min(page, totalPages)
  const pageRows = rows.slice((shownPage - 1) * rowsPerPage, shownPage * rowsPerPage)
  const pager: Pager<Row> = { page: shownPage, setPage, rowsPerPage, setRowsPerPage, totalPages, pageRows }
  return pager
}

type Props = {
  pager: Pager<unknown>
}

export default function TablePager(props: Props) {
  const { pager } = props

  const showBar = pager.totalPages > 1
  const isFirst = pager.page <= 1
  const isLast = pager.page >= pager.totalPages
  //
  //  Each entry is a page button, or … between page numbers
  //
  const pageEntries = pageList(pager.page, pager.totalPages).map((entry, index) => {
    const key = `${index}_${entry}`
    const pageNumber = typeof entry === 'number' ? entry : 0
    const shown =
      entry === GAP ? (
        <Text key={key} style={styles.gap}>
          {GAP}
        </Text>
      ) : (
        <ActionButton key={key} label={String(entry)} small selected={entry === pager.page} onPress={() => pager.setPage(pageNumber)} />
      )
    return shown
  })

  if (!showBar) return null

  return (
    <View style={styles.bar}>
      <View style={styles.pages}>
        <ActionButton label='‹ Prev' small disabled={isFirst} onPress={() => pager.setPage(pager.page - 1)} />
        {pageEntries}
        <ActionButton label='Next ›' small disabled={isLast} onPress={() => pager.setPage(pager.page + 1)} />
      </View>
      <ChoiceChips choices={ROWS_CHOICES} selected={pager.rowsPerPage} onSelect={pager.setRowsPerPage} />
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  pageList — the page numbers to show, as the web's MyPagination: every page when there are 7
//  or fewer, else the first and last with the pages round the current one and … between
//  Params:  page       — the page shown
//           totalPages — how many pages
//  Returns: page numbers and GAP markers, in order
//----------------------------------------------------------------------------------------------
function pageList(page: number, totalPages: number): (number | string)[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1)
  if (page <= 4) return [1, 2, 3, 4, 5, GAP, totalPages]
  if (page >= totalPages - 3) return [1, GAP, totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  const list = [1, GAP, page - 1, page, page + 1, GAP, totalPages]
  return list
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 8 },
  pages: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  gap: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.muted, paddingHorizontal: 4 }
})
