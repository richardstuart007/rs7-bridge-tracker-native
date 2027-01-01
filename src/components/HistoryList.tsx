//==============================================================================================
//  1) DESCRIPTION
//    HistoryList — a player's or a pair's sessions, newest first, in a MyListBox, with the web's
//    History filters in a FilterPanel above. One MyListRow per session: date and scoring; partner
//    (when shown) and score; club, event and "Summary" on a summary row; the pair's place
//    ("3 / 14") as the badge. Tapping a row opens that session with the player's pair
//    highlighted. Shows HISTORY_PAGE_SIZE rows at first; Show more adds as many again. Used by
//    Player (History) and Partnership, so both read the same.
//    Tablet: the web's ResultsHistory table — Date, Day, Partner (tap: the pair), Event, Club,
//    Tournament, Event Type, Summary, Place, Score — with a filter under each heading
//    and pages of TABLE_PAGE_SIZE; heading "Player History · x of y".
//
//    Parameters:
//      rows        — the sessions of the scoring type chosen (HistoryWithGraph), summaries included
//      history     — the History filters and the rows passing them (useHistoryFilters, held
//                    by HistoryWithGraph so the graph uses the same filters)
//      se_score_type — the scoring type chosen; a change goes back to page 1
//      pl_plid     — the player whose pair is highlighted on the session opened
//      showPartner — true to name the partner on each row and offer the Partner filter (the
//                    player's History; the Partnership screen leaves both out, as every row
//                    is the same pair)
//
//  2) NOTES
//    Filters as the web's ResultsHistory: date from (YYYY-MM-DD), day, partner, event name,
//    club, tournament A/B/C, event type, summary / session / all. The scoring type is chosen
//    above, in HistoryWithGraph. The Partner, Club and Event type choices list only what occurs
//    in the player's or pair's sessions.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — filters, place badge, club and Summary on each row (PLAN_web-parity)
//    2026-12-29 — tablet table with paging; phone detail on one line (PLAN_performance-graphs
//                 steps 7d, 7e)
//    2026-12-29 — filters come in through the history prop (useHistoryFilters), so the graph
//                 shares them (PLAN_build-the-performance-graphs)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-31 — the dropdowns are rs7-shared-native's MySelect and MySelectMulti (search on);
//                 the Partner, Club and Event type choices come from useHistoryFilters
//                 (PLAN_use-the-new-shared-components)
//    2027-01-01 — the Scoring column and the scoring filters removed: HistoryWithGraph's Score
//                 choice replaces them (PLAN_rankings-and-history-tables)
//    2027-01-01 — Columns button, filters that are set highlighted
//                 (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useEffect, useState } from 'react'
import { router } from 'expo-router'

import { MyButton } from 'rs7-shared-native/MyButton'
import ChoiceChips, { type Choice } from '@/components/ChoiceChips'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import { TextFilterInput } from '@/components/FilterInputs'
import FilterPanel from '@/components/FilterPanel'
import LinkText from '@/components/LinkText'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import MySelect from 'rs7-shared-native/MySelect'
import MySelectMulti from 'rs7-shared-native/MySelectMulti'
import Panel from '@/components/Panel'
import SummaryBadge from '@/components/SummaryBadge'
import TablePager, { usePager } from '@/components/TablePager'
import {
  COLUMNS_KEY_PARTNERSHIP_HISTORY,
  COLUMNS_KEY_PLAYER_HISTORY,
  DAYS_OF_WEEK,
  FILTER_ALL,
  HISTORY_PAGE_SIZE,
  HISTORY_SESSIONS_ONLY,
  HISTORY_SUMMARY_ONLY,
  TOURNAMENT_GROUPS
} from '@/constants'
import { formatScoreValue, formatSessionDate } from '@/format'
import { useLayout } from '@/layoutContext'
import type { HistoryRow } from '@/snapshotQueries'
import type { HistoryFiltersState } from '@/useHistoryFilters'

type Props = {
  rows: HistoryRow[]
  history: HistoryFiltersState
  se_score_type: string
  pl_plid: number
  showPartner: boolean
}

const DAY_CHOICES: Choice<string>[] = [
  { value: FILTER_ALL, label: 'All' },
  ...DAYS_OF_WEEK.map(day => ({ value: day, label: day.slice(0, 3) }))
]
const SUMMARY_CHOICES: Choice<string>[] = [
  { value: FILTER_ALL, label: 'All' },
  { value: HISTORY_SESSIONS_ONLY, label: 'Sessions' },
  { value: HISTORY_SUMMARY_ONLY, label: 'Summaries' }
]
const TOURNAMENT_CHOICES: Choice<string>[] = TOURNAMENT_GROUPS.map(value => ({ value, label: value }))

export default function HistoryList(props: Props) {
  const { rows, history, se_score_type, pl_plid, showPartner } = props
  const {
    filter_se_date_from,
    setFilter_se_date_from,
    filter_se_day_of_week,
    setFilter_se_day_of_week,
    filter_partner_plid,
    setFilter_partner_plid,
    filter_se_event_name,
    setFilter_se_event_name,
    filter_se_club_nzb,
    setFilter_se_club_nzb,
    filter_se_tournament,
    setFilter_se_tournament,
    filter_se_event_type,
    setFilter_se_event_type,
    filter_se_is_summary,
    setFilter_se_is_summary,
    filteredRows,
    isFiltering,
    activeCount
  } = history

  const [shownCount, setShownCount] = useState(HISTORY_PAGE_SIZE)

  const { isTablet } = useLayout()

  //
  //  A filter or scoring change goes back to page 1 (rows is left out: the screen rebuilds it each time)
  //
  useEffect(() => {
    pager.setPage(1)
  }, [filter_se_date_from, filter_se_day_of_week, filter_partner_plid, filter_se_event_name, filter_se_club_nzb,
    filter_se_tournament, filter_se_event_type, filter_se_is_summary, se_score_type])

  const pager = usePager(filteredRows)

  const heading = activeCount > 0 ? `History · ${filteredRows.length} of ${rows.length} sessions` : `History · ${rows.length} sessions`
  const isEmpty = filteredRows.length === 0
  const emptyDetail = rows.length === 0 ? `No ${se_score_type} sessions.` : 'No session matches the filters.'
  const showMore = filteredRows.length > shownCount
  const shownRows = isTablet ? [] : filteredRows.slice(0, shownCount).map(row => historyListRow(row, showPartner))

  //
  //  Tablet: the web's ResultsHistory table; the Partner column only on a player's History
  //
  const columnsKey = showPartner ? COLUMNS_KEY_PLAYER_HISTORY : COLUMNS_KEY_PARTNERSHIP_HISTORY
  const tabletHeading = showPartner ? 'Player History' : 'History'
  const tabletNote = `${filteredRows.length} of ${rows.length}`
  const clearLink = activeCount > 0 ? <LinkText label='Clear filters' small onPress={clearFilters} /> : null
  const partnerColumns: TableColumn[] = showPartner
    ? [
        {
          key: 'partner',
          heading: 'Partner',
          width: 160,
          isFiltering: isFiltering.partner_plid,
          filter: <MySelectMulti options={history.choices.partners} selected={filter_partner_plid} onChange={setFilter_partner_plid} searchEnabled />
        }
      ]
    : []
  const tableColumns: TableColumn[] = [
    {
      key: 'se_date',
      heading: 'Date',
      width: 120,
      isFiltering: isFiltering.se_date_from,
      filter: <TextFilterInput label='From date' compact value={filter_se_date_from} onChangeText={setFilter_se_date_from} placeholder='YYYY-MM-DD' />
    },
    {
      key: 'se_day_of_week',
      heading: 'Day',
      width: 100,
      isFiltering: isFiltering.se_day_of_week,
      filter: <MySelect options={DAY_CHOICES} value={filter_se_day_of_week} onChange={setFilter_se_day_of_week} />
    },
    ...partnerColumns,
    {
      key: 'se_event_name',
      heading: 'Event',
      width: 200,
      grow: true,
      isFiltering: isFiltering.se_event_name,
      filter: <TextFilterInput label='Event' compact value={filter_se_event_name} onChangeText={setFilter_se_event_name} placeholder='Event' />
    },
    {
      key: 'cl_club',
      heading: 'Club',
      width: 140,
      muted: true,
      isFiltering: isFiltering.se_club_nzb,
      filter: <MySelectMulti options={history.choices.clubs} selected={filter_se_club_nzb} onChange={setFilter_se_club_nzb} searchEnabled />
    },
    {
      key: 'se_tournament',
      heading: 'Tournament',
      width: 110,
      isFiltering: isFiltering.se_tournament,
      filter: <MySelectMulti options={TOURNAMENT_CHOICES} selected={filter_se_tournament} onChange={setFilter_se_tournament} searchEnabled />
    },
    {
      key: 'se_event_type',
      heading: 'Event Type',
      width: 120,
      isFiltering: isFiltering.se_event_type,
      filter: <MySelectMulti options={history.choices.eventTypes} selected={filter_se_event_type} onChange={setFilter_se_event_type} searchEnabled />
    },
    {
      key: 'se_is_summary',
      heading: 'Summary',
      width: 110,
      isFiltering: isFiltering.se_is_summary,
      filter: <MySelect options={SUMMARY_CHOICES} value={filter_se_is_summary} onChange={setFilter_se_is_summary} />
    },
    { key: 'place', heading: 'Place', width: 80, align: 'right' },
    { key: 're_score_value', heading: 'Score', width: 90, align: 'right', bold: true }
  ]
  const tableRows = isTablet ? pager.pageRows.map(row => historyTableRow(row, pl_plid)) : []

  if (isTablet) {
    return (
      <Panel heading={tabletHeading} note={tabletNote} right={clearLink}>
        <DataTable storageKey={columnsKey} columns={tableColumns} rows={tableRows} emptyMessage={emptyDetail} />
        <TablePager pager={pager} />
      </Panel>
    )
  }

  return (
    <MyListBox heading={heading}>
      <FilterPanel activeCount={activeCount} onClear={clearFilters}>
        <TextFilterInput label='From date' value={filter_se_date_from} onChangeText={setFilter_se_date_from} placeholder='YYYY-MM-DD' />
        <ChoiceChips label='Day' choices={DAY_CHOICES} selected={filter_se_day_of_week} onSelect={setFilter_se_day_of_week} />
        {showPartner && <MySelectMulti label='Partner' options={history.choices.partners} selected={filter_partner_plid} onChange={setFilter_partner_plid} searchEnabled />}
        <TextFilterInput label='Event' value={filter_se_event_name} onChangeText={setFilter_se_event_name} placeholder='Any part of the name' />
        <MySelectMulti label='Club' options={history.choices.clubs} selected={filter_se_club_nzb} onChange={setFilter_se_club_nzb} searchEnabled />
        <MySelectMulti label='Tournament' options={TOURNAMENT_CHOICES} selected={filter_se_tournament} onChange={setFilter_se_tournament} searchEnabled />
        <MySelectMulti label='Event type' options={history.choices.eventTypes} selected={filter_se_event_type} onChange={setFilter_se_event_type} searchEnabled />
        <ChoiceChips label='Show' choices={SUMMARY_CHOICES} selected={filter_se_is_summary} onSelect={setFilter_se_is_summary} />
      </FilterPanel>
      {isEmpty && <MyListRow title='No sessions' detail={emptyDetail} />}
      {shownRows.map(row => (
        <MyListRow key={row.key} title={row.title} detail={row.detail} result={row.result} onPress={() => openSession(row.se_seid, pl_plid)} />
      ))}
      {showMore && <MyButton onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)}>Show more</MyButton>}
    </MyListBox>
  )

  //----------------------------------------------------------------------------------------------
  //  clearFilters — sets every History filter back to off (useHistoryFilters) and the phone list
  //  back to its first rows
  //----------------------------------------------------------------------------------------------
  function clearFilters(): void {
    history.clearFilters()
    setShownCount(HISTORY_PAGE_SIZE)
  }
}

//----------------------------------------------------------------------------------------------
//  historyListRow — one History row as MyListRow text
//  Params:  row         — the History row
//           showPartner — true to name the partner
//  Returns: key, se_seid, title (date · scoring), detail on one line (partner, score, club,
//           Summary) and the place badge
//----------------------------------------------------------------------------------------------
function historyListRow(row: HistoryRow, showPartner: boolean) {
  const session = row.session
  const score = formatScoreValue(session.se_score_type, row.re_score_value)
  const partnerText = showPartner && row.partner !== null ? `with ${row.partner.pl_name}` : ''
  const summaryText = session.se_is_summary === true ? 'Summary' : ''
  const detail = [partnerText, score, row.cl_club, summaryText].filter(Boolean).join(' · ')
  const placeText = row.place === null ? '—' : `${row.place} / ${row.pairs}`
  const listRow = {
    key: `${session.se_seid}_${row.re_paid}`,
    se_seid: session.se_seid,
    title: `${formatSessionDate(session.se_date)} · ${session.se_score_type}`,
    detail,
    result: { text: placeText, color: '#000000' }
  }
  return listRow
}

//----------------------------------------------------------------------------------------------
//  historyTableRow — one History row as table cells (tablet)
//  Params:  row     — the History row
//           pl_plid — the player whose pair is highlighted on the session opened
//  Returns: the TableRow; tapping it opens the session, the partner opens the pair
//----------------------------------------------------------------------------------------------
function historyTableRow(row: HistoryRow, pl_plid: number): TableRow {
  const session = row.session
  const partner = row.partner
  const partnerCell = partner === null ? '—' : <LinkText label={partner.pl_name} onPress={() => openPartnership(pl_plid, partner.pl_plid)} />
  const summaryCell = session.se_is_summary === true ? <SummaryBadge /> : '—'
  const tableRow: TableRow = {
    key: `${session.se_seid}_${row.re_paid}`,
    cells: {
      se_date: formatSessionDate(session.se_date),
      se_day_of_week: session.se_day_of_week || '—',
      partner: partnerCell,
      se_event_name: session.se_event_name || '—',
      cl_club: row.cl_club || '—',
      se_tournament: session.se_tournament || '—',
      se_event_type: session.se_event_type || '—',
      se_is_summary: summaryCell,
      place: row.place === null ? '—' : `${row.place} / ${row.pairs}`,
      re_score_value: formatScoreValue(session.se_score_type, row.re_score_value)
    },
    onPress: () => openSession(session.se_seid, pl_plid)
  }
  return tableRow
}

//----------------------------------------------------------------------------------------------
//  openPartnership — opens the partnership of two players
//  Params:  pl_plid1, pl_plid2 — the two players
//----------------------------------------------------------------------------------------------
function openPartnership(pl_plid1: number, pl_plid2: number): void {
  router.push({
    pathname: '/partnership/[pl_plid1]/[pl_plid2]',
    params: { pl_plid1: String(pl_plid1), pl_plid2: String(pl_plid2) }
  })
}

//----------------------------------------------------------------------------------------------
//  openSession — opens a session with a player's pair highlighted
//  Params:  se_seid — the session
//           pl_plid — the player
//----------------------------------------------------------------------------------------------
function openSession(se_seid: number, pl_plid: number): void {
  router.push({ pathname: '/session/[se_seid]', params: { se_seid: String(se_seid), pl_plid: String(pl_plid) } })
}
