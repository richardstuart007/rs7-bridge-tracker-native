//==============================================================================================
//  1) DESCRIPTION
//    PartnersTable — the tablet's Partners tab on the player screen, as the web's
//    PartnersTable: the scoring choice, then one row per partner — Partner, NZ#, Sessions,
//    Avg, Last played — with sortable headings and pages of TABLE_PAGE_SIZE. Tap a row (or the
//    name): the partnership.
//
//    Parameters:
//      rows          — the partner rows, already in sort order
//      pl_plid       — the player whose screen it is
//      se_score_type — the scoring type shown
//      sortBy        — the column sorted by (its column key)
//      descending    — true when highest (or Z) first
//      onScoreType   — called with a scoring type tapped
//      onSort        — called with a sortable column's key when its heading is tapped
//
//  2) NOTES
//    The column keys are the screen's SORT_* values (sessions, score_avg, last_se_date,
//    pl_name), so a heading tap passes the sort straight back. NZ# is not sortable (web).
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//    2027-01-01 — Columns button (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useEffect } from 'react'
import { router } from 'expo-router'

import { ScoreTypeChips } from '@/components/ChoiceChips'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import LinkText from '@/components/LinkText'
import Panel from '@/components/Panel'
import TablePager, { usePager } from '@/components/TablePager'
import { COLUMNS_KEY_PARTNERS } from '@/constants'
import { formatScoreValue, formatSessionDate } from '@/format'
import type { PartnerRow } from '@/snapshotQueries'

type Props = {
  rows: PartnerRow[]
  pl_plid: number
  se_score_type: string
  sortBy: string
  descending: boolean
  onScoreType: (value: string) => void
  onSort: (key: string) => void
}

const COLUMNS: TableColumn[] = [
  { key: 'pl_name', heading: 'Partner', width: 200, grow: true, sortable: true },
  { key: 'pl_player_nzb', heading: 'NZ#', width: 90, muted: true },
  { key: 'sessions', heading: 'Sessions', width: 100, align: 'right', sortable: true },
  { key: 'score_avg', heading: 'Avg', width: 90, align: 'right', bold: true, sortable: true },
  { key: 'last_se_date', heading: 'Last played', width: 130, sortable: true }
]

export default function PartnersTable(props: Props) {
  const { rows, pl_plid, se_score_type, sortBy, descending, onScoreType, onSort } = props

  const pager = usePager(rows)

  //
  //  A new scoring type or sort goes back to page 1
  //
  useEffect(() => {
    pager.setPage(1)
  }, [se_score_type, sortBy, descending])

  const countText = `${rows.length} partners`
  const tableRows = pager.pageRows.map(row => partnerTableRow(row, pl_plid, se_score_type))
  const emptyMessage = `No ${se_score_type} sessions recorded.`

  return (
    <Panel heading='Partners' note={countText}>
      <ScoreTypeChips selected={se_score_type} onSelect={onScoreType} />
      <DataTable storageKey={COLUMNS_KEY_PARTNERS} columns={COLUMNS} rows={tableRows} emptyMessage={emptyMessage} sortKey={sortBy} descending={descending} onSort={onSort} />
      <TablePager pager={pager} />
    </Panel>
  )
}

//----------------------------------------------------------------------------------------------
//  partnerTableRow — one partner as table cells
//  Params:  row           — the partner row
//           pl_plid       — the player whose screen it is
//           se_score_type — the scoring type shown
//  Returns: the TableRow; tapping it opens the partnership
//----------------------------------------------------------------------------------------------
function partnerTableRow(row: PartnerRow, pl_plid: number, se_score_type: string): TableRow {
  const partner = row.partner
  const tableRow: TableRow = {
    key: String(partner.pl_plid),
    cells: {
      pl_name: <LinkText label={partner.pl_name} bold onPress={() => openPartnership(pl_plid, partner.pl_plid)} />,
      pl_player_nzb: partner.pl_player_nzb > 0 ? String(partner.pl_player_nzb) : '—',
      sessions: String(row.sessions),
      score_avg: formatScoreValue(se_score_type, row.score_avg),
      last_se_date: formatSessionDate(row.last_se_date)
    },
    onPress: () => openPartnership(pl_plid, partner.pl_plid)
  }
  return tableRow
}

//----------------------------------------------------------------------------------------------
//  openPartnership — opens the partnership of two players
//  Params:  pl_plid1 — the player whose screen it was opened from
//           pl_plid2 — their partner
//----------------------------------------------------------------------------------------------
function openPartnership(pl_plid1: number, pl_plid2: number): void {
  router.push({
    pathname: '/partnership/[pl_plid1]/[pl_plid2]',
    params: { pl_plid1: String(pl_plid1), pl_plid2: String(pl_plid2) }
  })
}
