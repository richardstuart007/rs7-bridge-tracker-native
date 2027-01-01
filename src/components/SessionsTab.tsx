//==============================================================================================
//  1) DESCRIPTION
//    SessionsTab — the tablet's Sessions tab (web HomePageClient's Sessions tab): every session,
//    newest first, in a table with Date, Day, Tournament, Scoring, Summary, Club and Event, a
//    filter under each heading, and pages of TABLE_PAGE_SIZE. Tapping a row opens the session.
//
//    Parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    Tablet only (user, 2026-12-29). Filters as the web: date from, day, tournament A/B/C,
//    scoring, summary / session, club, event name (listSessions). The web's dev-only Run ID
//    column is left out. Going to another filter value starts again at page 1.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//    2026-12-30 — the list loads from the SQLite snapshot (useSnapshotQuery), "Loading…" until
//                 it arrives (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — the several-value filters are rs7-shared-native's MySelectMulti (search on),
//                 filtering only when isSelectionFiltering says so (selectionFilter)
//                 (PLAN_use-the-new-shared-components)
//    2027-01-01 — Columns button, filters that are set highlighted
//                 (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useEffect, useMemo, useState } from 'react'
import { router } from 'expo-router'

import type { Choice } from '@/components/ChoiceChips'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import { TextFilterInput } from '@/components/FilterInputs'
import { isSelectionFiltering } from 'rs7-shared-native/isSelectionFiltering'
import MySelectMulti from 'rs7-shared-native/MySelectMulti'
import Panel from '@/components/Panel'
import TablePager, { usePager } from '@/components/TablePager'
import SummaryBadge from '@/components/SummaryBadge'
import {
  COLUMNS_KEY_SESSIONS,
  DAYS_OF_WEEK,
  HISTORY_SESSIONS_ONLY,
  HISTORY_SUMMARY_ONLY,
  SCORING_TYPES,
  TOURNAMENT_GROUPS
} from '@/constants'
import { formatSessionDate } from '@/format'
import { clubChoices } from '@/lookupChoices'
import { listSessions, type SessionListRow, type SnapshotIndex } from '@/snapshotQueries'
import { selectionFilter } from '@/selectionFilter'
import { useSnapshotQuery } from '@/useSnapshotQuery'

const DAY_CHOICES: Choice<string>[] = DAYS_OF_WEEK.map(value => ({ value, label: value }))
const TOURNAMENT_CHOICES: Choice<string>[] = TOURNAMENT_GROUPS.map(value => ({ value, label: value }))
const SCORING_CHOICES: Choice<string>[] = SCORING_TYPES.map(value => ({ value, label: value }))
const SUMMARY_CHOICES: Choice<string>[] = [
  { value: HISTORY_SUMMARY_ONLY, label: 'Summary' },
  { value: HISTORY_SESSIONS_ONLY, label: 'Session' }
]

type Props = {
  snapshot: SnapshotIndex
}

export default function SessionsTab(props: Props) {
  const { snapshot } = props

  const [filter_se_date_from, setFilter_se_date_from] = useState('')
  const [filter_se_day_of_week, setFilter_se_day_of_week] = useState<string[]>([])
  const [filter_se_tournament, setFilter_se_tournament] = useState<string[]>([])
  const [filter_se_score_type, setFilter_se_score_type] = useState<string[]>([])
  const [filter_se_is_summary, setFilter_se_is_summary] = useState<string[]>([])
  const [filter_se_club_nzb, setFilter_se_club_nzb] = useState<string[]>([])
  const [filter_se_event_name, setFilter_se_event_name] = useState('')

  const clubs = useMemo(() => clubChoices(snapshot), [snapshot])
  const sessionsQuery = useSnapshotQuery(
    held =>
      listSessions(held, {
        se_date_from: filter_se_date_from,
        se_day_of_week: selectionFilter(filter_se_day_of_week, DAY_CHOICES),
        se_tournament: selectionFilter(filter_se_tournament, TOURNAMENT_CHOICES),
        se_score_type: selectionFilter(filter_se_score_type, SCORING_CHOICES),
        se_is_summary: selectionFilter(filter_se_is_summary, SUMMARY_CHOICES),
        se_club_nzb: selectionFilter(filter_se_club_nzb, clubs),
        se_event_name: filter_se_event_name
      }),
    [filter_se_date_from, filter_se_day_of_week, filter_se_tournament, filter_se_score_type, filter_se_is_summary,
      filter_se_club_nzb, filter_se_event_name]
  )
  const sessions = sessionsQuery.data ?? []
  const emptyMessage = sessionsQuery.data === null ? 'Loading…' : 'No sessions found.'
  const pager = usePager(sessions)

  useEffect(() => {
    pager.setPage(1)
  }, [filter_se_date_from, filter_se_day_of_week, filter_se_tournament, filter_se_score_type, filter_se_is_summary,
    filter_se_club_nzb, filter_se_event_name])

  const columns: TableColumn[] = [
    {
      key: 'se_date',
      heading: 'Date',
      width: 120,
      isFiltering: filter_se_date_from.trim() !== '',
      filter: <TextFilterInput label='From date' compact value={filter_se_date_from} onChangeText={setFilter_se_date_from} placeholder='YYYY-MM-DD' />
    },
    {
      key: 'se_day_of_week',
      heading: 'Day',
      width: 110,
      isFiltering: isSelectionFiltering(filter_se_day_of_week, DAY_CHOICES.length),
      filter: <MySelectMulti options={DAY_CHOICES} selected={filter_se_day_of_week} onChange={setFilter_se_day_of_week} searchEnabled />
    },
    {
      key: 'se_tournament',
      heading: 'Tournament',
      width: 110,
      muted: true,
      isFiltering: isSelectionFiltering(filter_se_tournament, TOURNAMENT_CHOICES.length),
      filter: <MySelectMulti options={TOURNAMENT_CHOICES} selected={filter_se_tournament} onChange={setFilter_se_tournament} searchEnabled />
    },
    {
      key: 'se_score_type',
      heading: 'Scoring',
      width: 90,
      muted: true,
      isFiltering: isSelectionFiltering(filter_se_score_type, SCORING_CHOICES.length),
      filter: <MySelectMulti options={SCORING_CHOICES} selected={filter_se_score_type} onChange={setFilter_se_score_type} searchEnabled />
    },
    {
      key: 'se_is_summary',
      heading: 'Summary',
      width: 100,
      isFiltering: isSelectionFiltering(filter_se_is_summary, SUMMARY_CHOICES.length),
      filter: <MySelectMulti options={SUMMARY_CHOICES} selected={filter_se_is_summary} onChange={setFilter_se_is_summary} searchEnabled />
    },
    {
      key: 'cl_club',
      heading: 'Club',
      width: 160,
      muted: true,
      isFiltering: isSelectionFiltering(filter_se_club_nzb, clubs.length),
      filter: <MySelectMulti options={clubs} selected={filter_se_club_nzb} onChange={setFilter_se_club_nzb} searchEnabled />
    },
    {
      key: 'se_event_name',
      heading: 'Event',
      width: 220,
      grow: true,
      isFiltering: filter_se_event_name.trim() !== '',
      filter: <TextFilterInput label='Event' compact value={filter_se_event_name} onChangeText={setFilter_se_event_name} placeholder='Search…' />
    }
  ]
  const rows = pager.pageRows.map(sessionTableRow)
  const note = `page ${pager.page} of ${pager.totalPages}`

  return (
    <Panel heading='Sessions' note={note}>
      <DataTable storageKey={COLUMNS_KEY_SESSIONS} columns={columns} rows={rows} emptyMessage={emptyMessage} />
      <TablePager pager={pager} />
    </Panel>
  )
}

//----------------------------------------------------------------------------------------------
//  sessionTableRow — one Sessions row as table cells
//  Params:  row — the Sessions row
//  Returns: the TableRow; tapping it opens the session
//----------------------------------------------------------------------------------------------
function sessionTableRow(row: SessionListRow): TableRow {
  const session = row.session
  const summaryCell = session.se_is_summary === true ? <SummaryBadge /> : '—'
  const tableRow: TableRow = {
    key: String(session.se_seid),
    cells: {
      se_date: formatSessionDate(session.se_date, false),
      se_day_of_week: session.se_day_of_week,
      se_tournament: session.se_tournament || '—',
      se_score_type: session.se_score_type,
      se_is_summary: summaryCell,
      cl_club: row.cl_club || '—',
      se_event_name: session.se_event_name || '—'
    },
    onPress: () => openSession(session.se_seid)
  }
  return tableRow
}

//----------------------------------------------------------------------------------------------
//  openSession — opens a session's page
//  Params:  se_seid — the session
//----------------------------------------------------------------------------------------------
function openSession(se_seid: number): void {
  router.push({ pathname: '/session/[se_seid]', params: { se_seid: String(se_seid) } })
}
