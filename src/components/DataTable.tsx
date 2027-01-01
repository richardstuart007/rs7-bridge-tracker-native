//==============================================================================================
//  1) DESCRIPTION
//    DataTable — the tablet layout's table, as on the web: a row of column headings, a grey
//    row of filters directly above (or below) the headings they belong to, then one line per
//    row. A Columns button above it chooses which columns show. Every tablet table uses it.
//
//    Parameters:
//      storageKey   — the name this table's hidden columns are saved under (COLUMNS_KEY_...)
//      columns      — the columns (TableColumn): key, heading, width, and optionally pickerLabel
//                     (its name in the Columns popup, when the heading is blank or used twice),
//                     grow, align, filter (the control shown in the filter row), isFiltering (true
//                     when that filter is set), sortable, muted, bold
//      rows         — the rows (TableRow): key, a cell per column key (text, or a control such
//                     as a link or star), optional onPress (tap the row) and highlighted
//      emptyMessage — shown in place of the rows when there are none
//      filtersFirst — optional; true puts the filter row above the headings (web Rankings),
//                     false (default) below them (web Players, Sessions, History)
//      sortKey      — optional; the column sorted by (shown with ▲ / ▼)
//      descending   — optional; true when the sort is highest first
//      onSort       — optional; called with a sortable column's key when its heading is tapped
//
//  2) NOTES
//    Columns keep their width; a grow column takes any spare width. When the columns are wider
//    than the screen (a tablet held upright) the table scrolls sideways, as the web's tables do
//    in a narrow window. The filter row only shows when a column has a filter.
//    A filter fills its column, whatever the column's align: a dropdown left to its own width
//    shrinks until its text has no room. One that is set has pale blue behind it.
//    A hidden column's filter stays on, and hiding the sorted column keeps the order. When no
//    grow column shows, the last one shown takes the spare width. The hidden columns are saved by
//    key, so don't rename a column's key. Nothing is drawn until the saved choice is read.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//    2027-01-01 — filters fill their column, so a dropdown's text shows
//                 (PLAN_rankings-and-history-tables)
//    2027-01-01 — Columns button: any column can be hidden, remembered per table; a filter that is
//                 set is highlighted (PLAN_rankings-and-history-tables)
//==============================================================================================

import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native'

import { MyColumnPicker_highlightDftColor } from 'rs7-shared-native/constants'
import MyColumnPicker from 'rs7-shared-native/MyColumnPicker'
import { useHiddenColumns } from 'rs7-shared-native/useHiddenColumns'
import { APP_FONTS } from '@/constants'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

export type TableColumn = {
  key: string
  heading: string
  pickerLabel?: string
  width: number
  grow?: boolean
  align?: 'left' | 'right' | 'center'
  filter?: ReactNode
  isFiltering?: boolean
  sortable?: boolean
  muted?: boolean
  bold?: boolean
}

export type TableRow = {
  key: string
  cells: Record<string, string | ReactNode>
  onPress?: () => void
  highlighted?: boolean
}

type Props = {
  storageKey: string
  columns: TableColumn[]
  rows: TableRow[]
  emptyMessage: string
  filtersFirst?: boolean
  sortKey?: string
  descending?: boolean
  onSort?: (key: string) => void
}

export default function DataTable(props: Props) {
  const { storageKey, columns: allColumns, rows, emptyMessage, filtersFirst = false, sortKey, descending = false, onSort } = props

  const { hiddenKeys, setHiddenKeys, loaded } = useHiddenColumns(storageKey)
  if (!loaded) return null

  const pickerColumns = allColumns.map(column => ({
    key: column.key,
    label: column.pickerLabel ?? column.heading,
    isFiltering: column.isFiltering
  }))
  const columns = shownColumns(allColumns, hiddenKeys)
  const hasColumns = columns.length > 0
  const totalWidth = columns.reduce((sum, column) => sum + column.width, 0)
  const tableStyle = [styles.table, { minWidth: totalWidth }]
  const showFilters = columns.some(column => column.filter !== undefined)
  const showFiltersFirst = showFilters && filtersFirst
  const showFiltersAfter = showFilters && !filtersFirst
  const isEmpty = rows.length === 0
  const arrow = descending ? ' ▼' : ' ▲'

  const headingCells = columns.map(column => {
    const isSorted = column.key === sortKey
    const isSortable = column.sortable === true && onSort !== undefined
    const cell = {
      key: column.key,
      style: cellStyle(column),
      text: isSorted ? `${column.heading}${arrow}` : column.heading,
      textStyle: [styles.headingText, alignText(column), isSortable && styles.sortableText],
      isSortable
    }
    return cell
  })
  const filterCells = columns.map(column => ({ key: column.key, style: filterCellStyle(column), node: column.filter ?? null }))
  const bodyRows = rows.map(row => {
    const rowStyle = [styles.row, row.highlighted === true && styles.highlighted]
    const cells = columns.map(column => {
      const content = row.cells[column.key]
      const isText = typeof content === 'string' || typeof content === 'number'
      const textStyle = [styles.cellText, alignText(column), column.muted === true && styles.muted, column.bold === true && styles.bold]
      //
      //  Text is drawn in the column's style; a control (link, star) is drawn as given
      //
      const shown = isText ? <Text style={textStyle}>{String(content)}</Text> : (content ?? null)
      const cell = { key: column.key, style: cellStyle(column), shown }
      return cell
    })
    const bodyRow = { key: row.key, style: rowStyle, cells, onPress: row.onPress, isDisabled: row.onPress === undefined }
    return bodyRow
  })

  const filterRow = (
    <View style={[styles.row, styles.filterRow]}>
      {filterCells.map(cell => (
        <View key={cell.key} style={cell.style}>
          {cell.node}
        </View>
      ))}
    </View>
  )

  return (
    <View style={styles.container}>
      <View style={styles.pickerRow}>
        <MyColumnPicker columns={pickerColumns} hiddenKeys={hiddenKeys} onChange={setHiddenKeys} />
      </View>
      {!hasColumns && <Text style={styles.empty}>All columns are hidden.</Text>}
      {hasColumns && (
        <ScrollView horizontal contentContainerStyle={styles.scroll}>
          <View style={tableStyle}>
            {showFiltersFirst && filterRow}
            <View style={[styles.row, styles.headingRow]}>
              {headingCells.map(cell => (
                <Pressable key={cell.key} style={cell.style} disabled={!cell.isSortable} onPress={() => onSort?.(cell.key)}>
                  <Text style={cell.textStyle}>{cell.text}</Text>
                </Pressable>
              ))}
            </View>
            {showFiltersAfter && filterRow}
            {isEmpty && <Text style={styles.empty}>{emptyMessage}</Text>}
            {bodyRows.map(row => (
              <Pressable key={row.key} style={row.style} disabled={row.isDisabled} onPress={row.onPress}>
                {row.cells.map(cell => (
                  <View key={cell.key} style={cell.style}>
                    {cell.shown}
                  </View>
                ))}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  shownColumns — the columns not hidden, one of them always taking the spare width
//  Params:  allColumns — the table's columns
//           hiddenKeys — the keys of the hidden ones
//  Returns: the shown columns in order; the last one grows when no other does
//----------------------------------------------------------------------------------------------
function shownColumns(allColumns: TableColumn[], hiddenKeys: string[]): TableColumn[] {
  const shown = allColumns.filter(column => !hiddenKeys.includes(column.key))
  const hasGrow = shown.some(column => column.grow === true)
  const lastIndex = shown.length - 1
  const columns = hasGrow ? shown : shown.map((column, index) => (index === lastIndex ? { ...column, grow: true } : column))
  return columns
}

//----------------------------------------------------------------------------------------------
//  cellStyle — a column's cell size and alignment
//  Params:  column — the column
//  Returns: its width (or a growing width) and how its content lines up
//----------------------------------------------------------------------------------------------
function cellStyle(column: TableColumn): ViewStyle {
  const alignItems = column.align === 'right' ? 'flex-end' : column.align === 'center' ? 'center' : 'flex-start'
  const size: ViewStyle = column.grow === true ? { flexGrow: 1, flexBasis: column.width } : { width: column.width }
  const style: ViewStyle = { ...size, alignItems, justifyContent: 'center', paddingHorizontal: 6 }
  return style
}

//----------------------------------------------------------------------------------------------
//  filterCellStyle — a column's filter cell: the column's size, its control filling the width,
//  pale blue behind it when the filter is set
//  Params:  column — the column
//  Returns: the cell style
//----------------------------------------------------------------------------------------------
function filterCellStyle(column: TableColumn): ViewStyle {
  const backgroundColor = column.isFiltering === true ? MyColumnPicker_highlightDftColor : undefined
  const style: ViewStyle = { ...cellStyle(column), alignItems: 'stretch', paddingVertical: 4, backgroundColor }
  return style
}

//----------------------------------------------------------------------------------------------
//  alignText — a column's text alignment
//  Params:  column — the column
//  Returns: the text style
//----------------------------------------------------------------------------------------------
function alignText(column: TableColumn): TextStyle {
  const style: TextStyle = { textAlign: column.align ?? 'left' }
  return style
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  pickerRow: { alignItems: 'flex-start' },
  scroll: { flexGrow: 1 },
  table: { flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: TABLET_COLORS.rowBorder, minHeight: 34 },
  headingRow: { borderBottomColor: TABLET_COLORS.border },
  filterRow: { backgroundColor: TABLET_COLORS.headerBack, alignItems: 'flex-start' },
  highlighted: { backgroundColor: TABLET_COLORS.highlight },
  headingText: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.muted, paddingVertical: 6 },
  sortableText: { color: TABLET_COLORS.link },
  cellText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.body, paddingVertical: 6 },
  muted: { color: TABLET_COLORS.muted },
  bold: { fontFamily: APP_FONTS.bold, color: TABLET_COLORS.text },
  empty: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.faint, textAlign: 'center', paddingVertical: 16 }
})
