//==============================================================================================
//  1) DESCRIPTION
//    HistoryList — a player's or a pair's sessions, newest first, in a ListBox, with the web's
//    History filters in a FilterPanel above. One ListRow per session: date and scoring; partner
//    (when shown) and score; club, event and "Summary" on a summary row; the pair's place
//    ("3 / 14") as the badge. Tapping a row opens that session with the player's pair
//    highlighted. Shows HISTORY_PAGE_SIZE rows at first; Show more adds as many again. Used by
//    Player (History) and Partnership, so both read the same.
//    Tablet: the web's ResultsHistory table — Date, Day, Partner (tap: the pair), Event, Club,
//    Tournament, Event Type, Scoring, Summary, Place, Score — with a filter under each heading
//    and pages of TABLE_PAGE_SIZE; heading "Player History · x of y".
//
//    Parameters:
//      rows        — the sessions (playerHistory), summaries included
//      pl_plid     — the player whose pair is highlighted on the session opened
//      showPartner — true to name the partner on each row and offer the Partner filter (the
//                    player's History; the Partnership screen leaves both out, as every row
//                    is the same pair)
//
//  2) NOTES
//    Filters as the web's ResultsHistory: date from (YYYY-MM-DD), day, partner, event name,
//    club, tournament A/B/C, event type, summary / session / all, scoring. The Partner, Club
//    and Event type choices list only what occurs in these rows.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — filters, place badge, club and Summary on each row (PLAN_web-parity)
//    2026-12-29 — tablet table with paging; phone detail on one line (PLAN_performance-graphs
//                 steps 7d, 7e)
//==============================================================================================

import { useEffect, useMemo, useState } from 'react'
import { router } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import ChoiceChips, { SCORE_TYPE_CHOICES_WITH_ALL, ScoreTypeChips, type Choice } from '@/components/ChoiceChips'
import ChoicePicker from '@/components/ChoicePicker'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import { TextFilterInput } from '@/components/FilterInputs'
import FilterPanel from '@/components/FilterPanel'
import LinkText from '@/components/LinkText'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import MultiPicker from '@/components/MultiPicker'
import Panel from '@/components/Panel'
import SummaryBadge from '@/components/SummaryBadge'
import TablePager, { usePager } from '@/components/TablePager'
import {
  DAYS_OF_WEEK,
  FILTER_ALL,
  HISTORY_PAGE_SIZE,
  HISTORY_SESSIONS_ONLY,
  HISTORY_SUMMARY_ONLY,
  TOURNAMENT_GROUPS
} from '@/constants'
import { formatScoreValue, formatSessionDate } from '@/format'
import { useLayout } from '@/layoutContext'
import { filterHistory, type HistoryRow } from '@/snapshotQueries'

type Props = {
  rows: HistoryRow[]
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
  const { rows, pl_plid, showPartner } = props

  const [shownCount, setShownCount] = useState(HISTORY_PAGE_SIZE)
  const [filter_se_date_from, setFilter_se_date_from] = useState('')
  const [filter_se_day_of_week, setFilter_se_day_of_week] = useState<string>(FILTER_ALL)
  const [filter_partner_plid, setFilter_partner_plid] = useState<Set<string>>(new Set())
  const [filter_se_event_name, setFilter_se_event_name] = useState('')
  const [filter_se_club_nzb, setFilter_se_club_nzb] = useState<Set<string>>(new Set())
  const [filter_se_tournament, setFilter_se_tournament] = useState<Set<string>>(new Set())
  const [filter_se_event_type, setFilter_se_event_type] = useState<Set<string>>(new Set())
  const [filter_se_is_summary, setFilter_se_is_summary] = useState<string>(FILTER_ALL)
  const [filter_se_score_type, setFilter_se_score_type] = useState<string>(FILTER_ALL)

  const { isTablet } = useLayout()

  //
  //  A filter change goes back to page 1 (rows is left out: the screen rebuilds it each time)
  //
  useEffect(() => {
    pager.setPage(1)
  }, [filter_se_date_from, filter_se_day_of_week, filter_partner_plid, filter_se_event_name, filter_se_club_nzb,
    filter_se_tournament, filter_se_event_type, filter_se_is_summary, filter_se_score_type])

  const choices = useMemo(() => historyChoices(rows), [rows])
  const filteredRows = useMemo(
    () =>
      filterHistory(rows, {
        se_date_from: filter_se_date_from.trim(),
        se_day_of_week: filter_se_day_of_week,
        partner_plid: filter_partner_plid,
        se_event_name: filter_se_event_name,
        se_club_nzb: filter_se_club_nzb,
        se_tournament: filter_se_tournament,
        se_event_type: filter_se_event_type,
        se_is_summary: filter_se_is_summary,
        se_score_type: filter_se_score_type
      }),
    [rows, filter_se_date_from, filter_se_day_of_week, filter_partner_plid, filter_se_event_name, filter_se_club_nzb,
      filter_se_tournament, filter_se_event_type, filter_se_is_summary, filter_se_score_type]
  )
  const pager = usePager(filteredRows)

  const activeCount = [
    filter_se_date_from.trim() !== '',
    filter_se_day_of_week !== FILTER_ALL,
    filter_partner_plid.size > 0,
    filter_se_event_name.trim() !== '',
    filter_se_club_nzb.size > 0,
    filter_se_tournament.size > 0,
    filter_se_event_type.size > 0,
    filter_se_is_summary !== FILTER_ALL,
    filter_se_score_type !== FILTER_ALL
  ].filter(Boolean).length
  const heading = activeCount > 0 ? `History · ${filteredRows.length} of ${rows.length} sessions` : `History · ${rows.length} sessions`
  const isEmpty = filteredRows.length === 0
  const emptyDetail = rows.length === 0 ? 'Nothing played in this snapshot.' : 'No session matches the filters.'
  const showMore = filteredRows.length > shownCount
  const shownRows = isTablet ? [] : filteredRows.slice(0, shownCount).map(row => historyListRow(row, showPartner))

  //
  //  Tablet: the web's ResultsHistory table; the Partner column only on a player's History
  //
  const tabletHeading = showPartner ? 'Player History' : 'History'
  const tabletNote = `${filteredRows.length} of ${rows.length}`
  const clearLink = activeCount > 0 ? <LinkText label='Clear filters' small onPress={clearFilters} /> : null
  const partnerColumns: TableColumn[] = showPartner
    ? [
        {
          key: 'partner',
          heading: 'Partner',
          width: 160,
          filter: <MultiPicker label='Partner' compact choices={choices.partners} selected={filter_partner_plid} onChange={setFilter_partner_plid} />
        }
      ]
    : []
  const tableColumns: TableColumn[] = [
    {
      key: 'se_date',
      heading: 'Date',
      width: 120,
      filter: <TextFilterInput label='From date' compact value={filter_se_date_from} onChangeText={setFilter_se_date_from} placeholder='YYYY-MM-DD' />
    },
    {
      key: 'se_day_of_week',
      heading: 'Day',
      width: 100,
      filter: <ChoicePicker label='Day' choices={DAY_CHOICES} selected={filter_se_day_of_week} onSelect={setFilter_se_day_of_week} />
    },
    ...partnerColumns,
    {
      key: 'se_event_name',
      heading: 'Event',
      width: 200,
      grow: true,
      filter: <TextFilterInput label='Event' compact value={filter_se_event_name} onChangeText={setFilter_se_event_name} placeholder='Event' />
    },
    {
      key: 'cl_club',
      heading: 'Club',
      width: 140,
      muted: true,
      filter: <MultiPicker label='Club' compact choices={choices.clubs} selected={filter_se_club_nzb} onChange={setFilter_se_club_nzb} />
    },
    {
      key: 'se_tournament',
      heading: 'Tournament',
      width: 110,
      filter: <MultiPicker label='Tournament' compact choices={TOURNAMENT_CHOICES} selected={filter_se_tournament} onChange={setFilter_se_tournament} />
    },
    {
      key: 'se_event_type',
      heading: 'Event Type',
      width: 120,
      filter: <MultiPicker label='Event type' compact choices={choices.eventTypes} selected={filter_se_event_type} onChange={setFilter_se_event_type} />
    },
    {
      key: 'se_score_type',
      heading: 'Scoring',
      width: 90,
      filter: <ChoicePicker label='Scoring' choices={SCORE_TYPE_CHOICES_WITH_ALL} selected={filter_se_score_type} onSelect={setFilter_se_score_type} />
    },
    {
      key: 'se_is_summary',
      heading: 'Summary',
      width: 110,
      filter: <ChoicePicker label='Show' choices={SUMMARY_CHOICES} selected={filter_se_is_summary} onSelect={setFilter_se_is_summary} />
    },
    { key: 'place', heading: 'Place', width: 80, align: 'right' },
    { key: 're_score_value', heading: 'Score', width: 90, align: 'right', bold: true }
  ]
  const tableRows = isTablet ? pager.pageRows.map(row => historyTableRow(row, pl_plid)) : []

  if (isTablet) {
    return (
      <Panel heading={tabletHeading} note={tabletNote} right={clearLink}>
        <DataTable columns={tableColumns} rows={tableRows} emptyMessage={emptyDetail} />
        <TablePager pager={pager} />
      </Panel>
    )
  }

  return (
    <ListBox heading={heading}>
      <FilterPanel activeCount={activeCount} onClear={clearFilters}>
        <TextFilterInput label='From date' value={filter_se_date_from} onChangeText={setFilter_se_date_from} placeholder='YYYY-MM-DD' />
        <ChoiceChips label='Day' choices={DAY_CHOICES} selected={filter_se_day_of_week} onSelect={setFilter_se_day_of_week} />
        {showPartner && <MultiPicker label='Partner' choices={choices.partners} selected={filter_partner_plid} onChange={setFilter_partner_plid} />}
        <TextFilterInput label='Event' value={filter_se_event_name} onChangeText={setFilter_se_event_name} placeholder='Any part of the name' />
        <MultiPicker label='Club' choices={choices.clubs} selected={filter_se_club_nzb} onChange={setFilter_se_club_nzb} />
        <MultiPicker label='Tournament' choices={TOURNAMENT_CHOICES} selected={filter_se_tournament} onChange={setFilter_se_tournament} />
        <MultiPicker label='Event type' choices={choices.eventTypes} selected={filter_se_event_type} onChange={setFilter_se_event_type} />
        <ChoiceChips label='Show' choices={SUMMARY_CHOICES} selected={filter_se_is_summary} onSelect={setFilter_se_is_summary} />
        <ScoreTypeChips selected={filter_se_score_type} onSelect={setFilter_se_score_type} withAll />
      </FilterPanel>
      {isEmpty && <ListRow title='No sessions' detail={emptyDetail} />}
      {shownRows.map(row => (
        <ListRow key={row.key} title={row.title} detail={row.detail} result={row.result} onPress={() => openSession(row.se_seid, pl_plid)} />
      ))}
      {showMore && <ActionButton label='Show more' onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)} />}
    </ListBox>
  )

  //----------------------------------------------------------------------------------------------
  //  clearFilters — sets every History filter back to off
  //----------------------------------------------------------------------------------------------
  function clearFilters(): void {
    setFilter_se_date_from('')
    setFilter_se_day_of_week(FILTER_ALL)
    setFilter_partner_plid(new Set())
    setFilter_se_event_name('')
    setFilter_se_club_nzb(new Set())
    setFilter_se_tournament(new Set())
    setFilter_se_event_type(new Set())
    setFilter_se_is_summary(FILTER_ALL)
    setFilter_se_score_type(FILTER_ALL)
    setShownCount(HISTORY_PAGE_SIZE)
  }
}

//----------------------------------------------------------------------------------------------
//  historyChoices — the Partner, Club and Event type choices that occur in the rows, A–Z
//  Params:  rows — the History rows
//  Returns: { partners, clubs, eventTypes }
//----------------------------------------------------------------------------------------------
function historyChoices(rows: HistoryRow[]): { partners: Choice<string>[]; clubs: Choice<string>[]; eventTypes: Choice<string>[] } {
  const partners = new Map<string, string>()
  const clubs = new Map<string, string>()
  const eventTypes = new Map<string, string>()
  for (const row of rows) {
    if (row.partner !== null) partners.set(String(row.partner.pl_plid), row.partner.pl_name)
    clubs.set(String(row.session.se_club_nzb), row.cl_club || String(row.session.se_club_nzb))
    if (row.session.se_event_type) eventTypes.set(row.session.se_event_type, row.session.se_event_type)
  }
  const choices = { partners: sortedChoices(partners), clubs: sortedChoices(clubs), eventTypes: sortedChoices(eventTypes) }
  return choices
}

//----------------------------------------------------------------------------------------------
//  sortedChoices — a value → text map as choices, by text A–Z
//  Params:  map — the values and their text
//  Returns: the choices
//----------------------------------------------------------------------------------------------
function sortedChoices(map: Map<string, string>): Choice<string>[] {
  const choices = [...map.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))
  return choices
}

//----------------------------------------------------------------------------------------------
//  historyListRow — one History row as ListRow text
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
      se_score_type: session.se_score_type,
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
