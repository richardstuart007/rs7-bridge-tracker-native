//==============================================================================================
//  1) DESCRIPTION
//    TablePager — the paging footer under a tablet table: rs7-shared-native's MyPaginationFooter
//    (the rows-per-page choice, the row count, and the page numbers with ← →), as the web's.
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
//      totalRows                   — how many rows on all pages
//      pageRows                    — the rows of the page shown
//
//  2) NOTES
//    The footer always shows, also with one page (user, 2026-12-30). A page past the end (the
//    rows shrank) shows the last page. A screen whose filters change sets page 1 itself.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//    2026-12-30 — the bar is MyPaginationFooter, always shown; usePager also gives totalRows
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { useState } from 'react'
import MyPaginationFooter from 'rs7-shared-native/MyPaginationFooter'

import { TABLE_PAGE_SIZE, TABLE_ROWS_OPTIONS } from '@/constants'

export type Pager<Row> = {
  page: number
  setPage: (page: number) => void
  rowsPerPage: number
  setRowsPerPage: (rowsPerPage: number) => void
  totalPages: number
  totalRows: number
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
  const totalRows = rows.length
  const pager: Pager<Row> = { page: shownPage, setPage, rowsPerPage, setRowsPerPage, totalPages, totalRows, pageRows }
  return pager
}

type Props = {
  pager: Pager<unknown>
}

export default function TablePager(props: Props) {
  const { pager } = props

  return (
    <MyPaginationFooter
      totalPages={pager.totalPages}
      statecurrentPage={pager.page}
      setStateCurrentPage={pager.setPage}
      rowsPerPage={pager.rowsPerPage}
      setRowsPerPage={pager.setRowsPerPage}
      rowsOptions={TABLE_ROWS_OPTIONS}
      totalRows={pager.totalRows}
    />
  )
}
