//==============================================================================================
//  1) DESCRIPTION
//    SessionResultsTable — the tablet's session results, as the web's SessionPageClient table:
//    Place, Player 1, NZ#, Player 2, NZ#, Score, "Pair ›", pages of TABLE_PAGE_SIZE. A name
//    opens that player; "Pair ›" (or the row) the partnership. The pair holding pl_plid is
//    highlighted.
//
//    Parameters:
//      rows          — the session's results (sessionResults), in place order
//      se_score_type — the session's scoring type (formats the score)
//      pl_plid       — the player whose pair is highlighted, or null
//
//  2) NOTES
//    Opens on page 1, as the web.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//    2027-01-01 — Columns button (PLAN_rankings-and-history-tables)
//==============================================================================================

import { router } from 'expo-router'

import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import LinkText from '@/components/LinkText'
import Panel from '@/components/Panel'
import TablePager, { usePager } from '@/components/TablePager'
import { COLUMNS_KEY_RESULTS } from '@/constants'
import { formatScoreValue } from '@/format'
import type { SessionResultRow } from '@/snapshotQueries'

type Props = {
  rows: SessionResultRow[]
  se_score_type: string
  pl_plid: number | null
}

const COLUMNS: TableColumn[] = [
  { key: 'place', heading: 'Place', width: 70, align: 'right', muted: true },
  { key: 'pl_name1', heading: 'Player 1', width: 180, grow: true },
  { key: 'pl_player_nzb1', heading: 'NZ#', pickerLabel: 'NZ# (Player 1)', width: 90, muted: true },
  { key: 'pl_name2', heading: 'Player 2', width: 180, grow: true },
  { key: 'pl_player_nzb2', heading: 'NZ#', pickerLabel: 'NZ# (Player 2)', width: 90, muted: true },
  { key: 're_score_value', heading: 'Score', width: 90, align: 'right', bold: true },
  { key: 'pair', heading: '', pickerLabel: 'Pair', width: 70, align: 'right' }
]

export default function SessionResultsTable(props: Props) {
  const { rows, se_score_type, pl_plid } = props

  const pager = usePager(rows)

  const countText = `${rows.length} pairs`
  const tableRows = pager.pageRows.map(row => resultTableRow(row, se_score_type, pl_plid))

  return (
    <Panel heading='Results' note={countText}>
      <DataTable storageKey={COLUMNS_KEY_RESULTS} columns={COLUMNS} rows={tableRows} emptyMessage='No results recorded.' />
      <TablePager pager={pager} />
    </Panel>
  )
}

//----------------------------------------------------------------------------------------------
//  resultTableRow — one pair's result as table cells
//  Params:  row           — the result row
//           se_score_type — the session's scoring type
//           pl_plid       — the player whose pair is highlighted, or null
//  Returns: the TableRow; tapping it opens the partnership
//----------------------------------------------------------------------------------------------
function resultTableRow(row: SessionResultRow, se_score_type: string, pl_plid: number | null): TableRow {
  const tableRow: TableRow = {
    key: String(row.re_paid),
    cells: {
      place: String(row.place),
      pl_name1: <LinkText label={row.pl_name1} onPress={() => openPlayer(row.pl_plid1)} />,
      pl_player_nzb1: row.pl_player_nzb1 > 0 ? String(row.pl_player_nzb1) : '—',
      pl_name2: <LinkText label={row.pl_name2} onPress={() => openPlayer(row.pl_plid2)} />,
      pl_player_nzb2: row.pl_player_nzb2 > 0 ? String(row.pl_player_nzb2) : '—',
      re_score_value: formatScoreValue(se_score_type, row.re_score_value),
      pair: <LinkText label='Pair ›' small onPress={() => openPartnership(row.pl_plid1, row.pl_plid2)} />
    },
    onPress: () => openPartnership(row.pl_plid1, row.pl_plid2),
    highlighted: pl_plid !== null && (row.pl_plid1 === pl_plid || row.pl_plid2 === pl_plid)
  }
  return tableRow
}

//----------------------------------------------------------------------------------------------
//  openPlayer — opens a player's screen
//  Params:  pl_plid — the player
//----------------------------------------------------------------------------------------------
function openPlayer(pl_plid: number): void {
  router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
}

//----------------------------------------------------------------------------------------------
//  openPartnership — opens a pair's partnership screen
//  Params:  pl_plid1, pl_plid2 — the pair's players
//----------------------------------------------------------------------------------------------
function openPartnership(pl_plid1: number, pl_plid2: number): void {
  router.push({
    pathname: '/partnership/[pl_plid1]/[pl_plid2]',
    params: { pl_plid1: String(pl_plid1), pl_plid2: String(pl_plid2) }
  })
}
