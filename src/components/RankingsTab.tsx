//==============================================================================================
//  1) DESCRIPTION
//    RankingsTab — Home's Rankings tab: a Players / Partnerships switch, then the shared
//    choices (Group, Period, Score) and that list's minimum sessions, then its filters in a
//    FilterPanel, then the list, best average first. A Players row: stored rank and name;
//    average, sessions, grade and club (tap: the player). A Partnerships row: stored rank and
//    both names; average and sessions (tap: the partnership). Shows HISTORY_PAGE_SIZE rows
//    at first; Show more adds as many again.
//    Tablet: the web's Rankings — the switch, Tournament Type and Score choices on one row, the
//    Period choice, then a table with its filter row above the headings (minimum sessions above
//    Sessions). Players: #, NZ#, Name, Avg, Sessions, Grade, Club. Partnerships: #, NZ#,
//    Player 1, NZ#, Player 2, Avg, Sessions, Pair ›. Pages of TABLE_PAGE_SIZE.
//
//    Parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    The web's Rankings (RankingsPageClient, /api/rankings), except that it starts on group
//    RANKING_GROUP_DEFAULT and period RANKING_PERIOD_DEFAULT (web: All, all time). Scoring MP at
//    first; changing the scoring type sets both minimums back to that type's first
//    option (RANKING_*_SESSIONS_MIN_OPTIONS / _XIMP). "(N total)" is the stored group total.
//    "My players only" stands in for the web's tracked-players filter: tracked is set on the
//    phone (My players), never by the download. It is phone only: the tablet leaves it out
//    (agreed 2026-12-29).
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — tablet table with paging (PLAN_performance-graphs step 7d)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — both rankings load from the SQLite snapshot (useSnapshotQuery), "Loading…"
//                 until they arrive (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — the dropdowns are rs7-shared-native's MySelect and MySelectMulti (search on);
//                 a grade or club selection filters only when isSelectionFiltering says so
//                 (PLAN_use-the-new-shared-components)
//    2027-01-01 — starts on group A, last 12 months; tablet: Score choice beside Tournament Type
//                 (was above Avg), names no longer take the spare width (Club and Pair › do)
//                 (PLAN_rankings-and-history-tables)
//    2027-01-01 — Columns button, filters that are set highlighted
//                 (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { router } from 'expo-router'

import { MyButton } from 'rs7-shared-native/MyButton'
import ChoiceChips, {
  GroupChips,
  PeriodChips,
  ScoreTypeChips,
  SessionsMinChips,
  sessionsMinChoices,
  type Choice
} from '@/components/ChoiceChips'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import { NumberInput, TextFilterInput } from '@/components/FilterInputs'
import FilterPanel from '@/components/FilterPanel'
import LinkText from '@/components/LinkText'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import { isSelectionFiltering } from 'rs7-shared-native/isSelectionFiltering'
import MySelect from 'rs7-shared-native/MySelect'
import MySelectMulti from 'rs7-shared-native/MySelectMulti'
import Panel from '@/components/Panel'
import SectionTabs from '@/components/SectionTabs'
import TablePager, { usePager } from '@/components/TablePager'
import {
  COLUMNS_KEY_RANKING_PARTNERS,
  COLUMNS_KEY_RANKING_PLAYERS,
  HISTORY_PAGE_SIZE,
  RANKING_GROUP_DEFAULT,
  RANKING_PARTNER_SESSIONS_MIN_OPTIONS,
  RANKING_PARTNER_SESSIONS_MIN_OPTIONS_XIMP,
  RANKING_PERIOD_DEFAULT,
  RANKING_SESSIONS_MIN_OPTIONS,
  RANKING_SESSIONS_MIN_OPTIONS_XIMP,
  SCORING_TYPES
} from '@/constants'
import { formatScoreValue } from '@/format'
import { useLayout } from '@/layoutContext'
import { clubChoices, gradeChoices } from '@/lookupChoices'
import { useMyPlayers } from '@/myPlayersContext'
import { rankPartners, rankPlayers, type Ranking, type RankPartnerRow, type RankPlayerRow, type SnapshotIndex } from '@/snapshotQueries'
import { selectionFilter } from '@/selectionFilter'
import { useSnapshotQuery } from '@/useSnapshotQuery'

//
//  A ranking not yet loaded: no rows, no total
//
const NO_RANKING = { rows: [], group_total: null }

type Props = {
  snapshot: SnapshotIndex
}

const TAB_PLAYERS = 'Players'
const TAB_PARTNERSHIPS = 'Partnerships'
const TABS = [TAB_PLAYERS, TAB_PARTNERSHIPS] as const

const MY_PLAYERS_CHOICES: Choice<string>[] = [
  { value: 'no', label: 'Everyone' },
  { value: 'yes', label: 'My players only' }
]

export default function RankingsTab(props: Props) {
  const { snapshot } = props

  const [tab, setTab] = useState<string>(TAB_PLAYERS)
  const [score_type, setScore_type] = useState<string>(SCORING_TYPES[0])
  const [group, setGroup] = useState<string>(RANKING_GROUP_DEFAULT)
  const [period, setPeriod] = useState<string>(RANKING_PERIOD_DEFAULT)
  const [playersMin, setPlayersMin] = useState(playersMinOptions(SCORING_TYPES[0])[0])
  const [partnersMin, setPartnersMin] = useState(partnersMinOptions(SCORING_TYPES[0])[0])
  const [shownCount, setShownCount] = useState(HISTORY_PAGE_SIZE)

  const [filter_pl_name, setFilter_pl_name] = useState('')
  const [filter_pl_player_nzb, setFilter_pl_player_nzb] = useState('')
  const [filter_pl_grade, setFilter_pl_grade] = useState<string[]>([])
  const [filter_pl_club_nzb, setFilter_pl_club_nzb] = useState<string[]>([])
  const [filter_my_players, setFilter_my_players] = useState(false)

  const [filter_pl_name1, setFilter_pl_name1] = useState('')
  const [filter_pl_player_nzb1, setFilter_pl_player_nzb1] = useState('')
  const [filter_pl_name2, setFilter_pl_name2] = useState('')
  const [filter_pl_player_nzb2, setFilter_pl_player_nzb2] = useState('')
  const [filter_my_players_pairs, setFilter_my_players_pairs] = useState(false)

  const { myPlids } = useMyPlayers()
  const { isTablet } = useLayout()

  useEffect(() => {
    setShownCount(HISTORY_PAGE_SIZE)
    playersPager.setPage(1)
    partnersPager.setPage(1)
  }, [tab, score_type, group, period, playersMin, partnersMin, filter_pl_name, filter_pl_player_nzb, filter_pl_grade,
    filter_pl_club_nzb, filter_my_players, filter_pl_name1, filter_pl_player_nzb1, filter_pl_name2, filter_pl_player_nzb2,
    filter_my_players_pairs])

  const grades = useMemo(() => gradeChoices(snapshot), [snapshot])
  const clubs = useMemo(() => clubChoices(snapshot), [snapshot])
  const isPlayers = tab === TAB_PLAYERS
  const isPartnerships = tab === TAB_PARTNERSHIPS

  const playersQuery = useSnapshotQuery(
    held =>
      rankPlayers(
        held,
        { group, period, score_type, sessions_min: playersMin },
        {
          pl_name: filter_pl_name,
          pl_player_nzb: filter_pl_player_nzb,
          pl_grade: selectionFilter(filter_pl_grade, grades),
          pl_club_nzb: selectionFilter(filter_pl_club_nzb, clubs),
          myPlids: filter_my_players ? new Set(myPlids) : null
        }
      ),
    [group, period, score_type, playersMin, filter_pl_name, filter_pl_player_nzb, filter_pl_grade, filter_pl_club_nzb,
      filter_my_players, myPlids]
  )
  const partnersQuery = useSnapshotQuery(
    held =>
      rankPartners(
        held,
        { group, period, score_type, sessions_min: partnersMin },
        {
          pl_name1: filter_pl_name1,
          pl_player_nzb1: filter_pl_player_nzb1,
          pl_name2: filter_pl_name2,
          pl_player_nzb2: filter_pl_player_nzb2,
          myPlids: filter_my_players_pairs ? new Set(myPlids) : null
        }
      ),
    [group, period, score_type, partnersMin, filter_pl_name1, filter_pl_player_nzb1, filter_pl_name2,
      filter_pl_player_nzb2, filter_my_players_pairs, myPlids]
  )
  const playersRanking: Ranking<RankPlayerRow> = playersQuery.data ?? NO_RANKING
  const partnersRanking: Ranking<RankPartnerRow> = partnersQuery.data ?? NO_RANKING
  const playersPager = usePager(playersRanking.rows)
  const partnersPager = usePager(partnersRanking.rows)

  const isFilteringPlayers = {
    pl_name: filter_pl_name.trim() !== '',
    pl_player_nzb: filter_pl_player_nzb.trim() !== '',
    pl_grade: isSelectionFiltering(filter_pl_grade, grades.length),
    pl_club_nzb: isSelectionFiltering(filter_pl_club_nzb, clubs.length),
    my_players: filter_my_players
  }
  const isFilteringPartners = {
    pl_name1: filter_pl_name1.trim() !== '',
    pl_player_nzb1: filter_pl_player_nzb1.trim() !== '',
    pl_name2: filter_pl_name2.trim() !== '',
    pl_player_nzb2: filter_pl_player_nzb2.trim() !== '',
    my_players: filter_my_players_pairs
  }
  const playersActiveCount = Object.values(isFilteringPlayers).filter(Boolean).length
  const partnersActiveCount = Object.values(isFilteringPartners).filter(Boolean).length
  const myPlayersValue = filter_my_players ? 'yes' : 'no'
  const myPlayersPairsValue = filter_my_players_pairs ? 'yes' : 'no'

  const ranking = isPlayers ? playersRanking : partnersRanking
  const groupTotalText = ranking.group_total === null ? '' : ` (${ranking.group_total} total)`
  const heading = `${tab} · ${ranking.rows.length}${groupTotalText}`
  const isLoading = (isPlayers ? playersQuery.data : partnersQuery.data) === null
  const isEmpty = !isLoading && ranking.rows.length === 0
  const emptyMessage = isLoading ? 'Loading…' : 'Nothing matches these choices and filters.'
  const showMore = ranking.rows.length > shownCount
  const playerRows = isPlayers ? playersRanking.rows.slice(0, shownCount).map(row => rankPlayerListRow(row, score_type)) : []
  const partnerRows = isPartnerships ? partnersRanking.rows.slice(0, shownCount).map(row => rankPartnerListRow(row, score_type)) : []
  const minOptions = isPlayers ? playersMinOptions(score_type) : partnersMinOptions(score_type)
  const minSelected = isPlayers ? playersMin : partnersMin

  //
  //  Tablet: one table per switch position, the filter row above the headings as on the web
  //
  const tabletNote = `${ranking.rows.length} shown${groupTotalText}`
  const activeCount = isPlayers ? playersActiveCount : partnersActiveCount
  const clearAction = isPlayers ? clearPlayersFilters : clearPartnersFilters
  const clearLink = activeCount > 0 ? <LinkText label='Clear filters' small onPress={clearAction} /> : null
  //
  //  MySelect takes text values: the minimums go in as text and come back as numbers (changeMinText)
  //
  const minChoices = sessionsMinChoices(minOptions).map(choice => ({ value: String(choice.value), label: choice.label }))
  const minSelectedText = String(minSelected)
  //
  //  There is always a minimum: it is marked as a filter only when changed from its first choice
  //
  const isFilteringMin = minSelected !== minOptions[0]
  const minFilter = <MySelect options={minChoices} value={minSelectedText} onChange={changeMinText} />
  const playersColumns: TableColumn[] = [
    { key: 'rank', heading: '#', width: 50, muted: true },
    {
      key: 'pl_player_nzb',
      heading: 'NZ#',
      width: 90,
      muted: true,
      isFiltering: isFilteringPlayers.pl_player_nzb,
      filter: <NumberInput label='NZ number' compact value={filter_pl_player_nzb} onChangeText={setFilter_pl_player_nzb} />
    },
    {
      key: 'pl_name',
      heading: 'Name',
      width: 160,
      isFiltering: isFilteringPlayers.pl_name,
      filter: <TextFilterInput label='Name' compact value={filter_pl_name} onChangeText={setFilter_pl_name} placeholder='Name' />
    },
    { key: 'a1_score_avg', heading: 'Avg', width: 70, align: 'right', bold: true },
    { key: 'a1_sessions', heading: 'Sessions', width: 100, align: 'right', isFiltering: isFilteringMin, filter: minFilter },
    { key: 'pl_grade', heading: 'Grade', width: 120, isFiltering: isFilteringPlayers.pl_grade, filter: <MySelectMulti options={grades} selected={filter_pl_grade} onChange={setFilter_pl_grade} searchEnabled /> },
    {
      key: 'cl_club',
      heading: 'Club',
      width: 160,
      grow: true,
      muted: true,
      isFiltering: isFilteringPlayers.pl_club_nzb,
      filter: <MySelectMulti options={clubs} selected={filter_pl_club_nzb} onChange={setFilter_pl_club_nzb} searchEnabled />
    }
  ]
  const partnersColumns: TableColumn[] = [
    { key: 'rank', heading: '#', width: 50, muted: true },
    {
      key: 'pl_player_nzb1',
      heading: 'NZ#',
      pickerLabel: 'NZ# (Player 1)',
      width: 90,
      muted: true,
      isFiltering: isFilteringPartners.pl_player_nzb1,
      filter: <NumberInput label='NZ number 1' compact value={filter_pl_player_nzb1} onChangeText={setFilter_pl_player_nzb1} />
    },
    {
      key: 'pl_name1',
      heading: 'Player 1',
      width: 150,
      isFiltering: isFilteringPartners.pl_name1,
      filter: <TextFilterInput label='Player 1' compact value={filter_pl_name1} onChangeText={setFilter_pl_name1} placeholder='Player 1' />
    },
    {
      key: 'pl_player_nzb2',
      heading: 'NZ#',
      pickerLabel: 'NZ# (Player 2)',
      width: 90,
      muted: true,
      isFiltering: isFilteringPartners.pl_player_nzb2,
      filter: <NumberInput label='NZ number 2' compact value={filter_pl_player_nzb2} onChangeText={setFilter_pl_player_nzb2} />
    },
    {
      key: 'pl_name2',
      heading: 'Player 2',
      width: 150,
      isFiltering: isFilteringPartners.pl_name2,
      filter: <TextFilterInput label='Player 2' compact value={filter_pl_name2} onChangeText={setFilter_pl_name2} placeholder='Player 2' />
    },
    { key: 'a2_score_avg', heading: 'Avg', width: 70, align: 'right', bold: true },
    { key: 'a2_sessions', heading: 'Sessions', width: 100, align: 'right', isFiltering: isFilteringMin, filter: minFilter },
    { key: 'pair', heading: '', pickerLabel: 'Pair', width: 70, grow: true }
  ]
  const playersTableRows = isTablet && isPlayers ? playersPager.pageRows.map(row => rankPlayerTableRow(row, score_type)) : []
  const partnersTableRows = isTablet && isPartnerships ? partnersPager.pageRows.map(row => rankPartnerTableRow(row, score_type)) : []
  const tableColumns = isPlayers ? playersColumns : partnersColumns
  const tableRows = isPlayers ? playersTableRows : partnersTableRows
  const columnsKey = isPlayers ? COLUMNS_KEY_RANKING_PLAYERS : COLUMNS_KEY_RANKING_PARTNERS
  const pager = isPlayers ? playersPager : partnersPager

  if (isTablet) {
    return (
      <Panel heading='Rankings' note={tabletNote} right={clearLink}>
        <View style={styles.tabletChoices}>
          <SectionTabs choices={TABS} selected={tab} onSelect={setTab} />
          <View style={styles.choiceRow}>
            <GroupChips label='Tournament Type' selected={group} onSelect={setGroup} />
            <ScoreTypeChips selected={score_type} onSelect={changeScoreType} />
          </View>
          <PeriodChips selected={period} onSelect={setPeriod} />
        </View>
        <DataTable storageKey={columnsKey} columns={tableColumns} rows={tableRows} filtersFirst emptyMessage={emptyMessage} />
        <TablePager pager={pager} />
      </Panel>
    )
  }

  return (
    <MyListBox heading={heading}>
      <SectionTabs choices={TABS} selected={tab} onSelect={setTab} />
      <GroupChips selected={group} onSelect={setGroup} />
      <PeriodChips selected={period} onSelect={setPeriod} />
      <ScoreTypeChips selected={score_type} onSelect={changeScoreType} />
      <SessionsMinChips options={minOptions} selected={minSelected} onSelect={changeMin} />
      {isPlayers && (
        <FilterPanel activeCount={playersActiveCount} onClear={clearPlayersFilters}>
          <TextFilterInput label='Name' value={filter_pl_name} onChangeText={setFilter_pl_name} placeholder='Any part of the name' />
          <NumberInput label='NZ number' value={filter_pl_player_nzb} onChangeText={setFilter_pl_player_nzb} />
          <MySelectMulti label='Grade' options={grades} selected={filter_pl_grade} onChange={setFilter_pl_grade} searchEnabled />
          <MySelectMulti label='Club' options={clubs} selected={filter_pl_club_nzb} onChange={setFilter_pl_club_nzb} searchEnabled />
          <ChoiceChips choices={MY_PLAYERS_CHOICES} selected={myPlayersValue} onSelect={value => setFilter_my_players(value === 'yes')} />
        </FilterPanel>
      )}
      {isPartnerships && (
        <FilterPanel activeCount={partnersActiveCount} onClear={clearPartnersFilters}>
          <TextFilterInput label='Player 1' value={filter_pl_name1} onChangeText={setFilter_pl_name1} placeholder='Any part of the name' />
          <NumberInput label='NZ number 1' value={filter_pl_player_nzb1} onChangeText={setFilter_pl_player_nzb1} />
          <TextFilterInput label='Player 2' value={filter_pl_name2} onChangeText={setFilter_pl_name2} placeholder='Any part of the name' />
          <NumberInput label='NZ number 2' value={filter_pl_player_nzb2} onChangeText={setFilter_pl_player_nzb2} />
          <ChoiceChips
            choices={MY_PLAYERS_CHOICES}
            selected={myPlayersPairsValue}
            onSelect={value => setFilter_my_players_pairs(value === 'yes')}
          />
        </FilterPanel>
      )}
      {isLoading && <MyListRow title='Loading…' detail='Reading the downloaded results.' />}
      {isEmpty && <MyListRow title='None' detail='Nothing matches these choices and filters.' />}
      {playerRows.map(row => (
        <MyListRow key={row.key} title={row.title} detail={row.detail} onPress={() => openPlayer(row.pl_plid)} />
      ))}
      {partnerRows.map(row => (
        <MyListRow key={row.key} title={row.title} detail={row.detail} onPress={() => openPartnership(row.pl_plid1, row.pl_plid2)} />
      ))}
      {showMore && <MyButton onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)}>Show more</MyButton>}
    </MyListBox>
  )

  //----------------------------------------------------------------------------------------------
  //  changeScoreType — switches the scoring type and sets both minimums back to that type's
  //  first option (web changeScoreType)
  //  Params:  value — the se_score_type tapped
  //----------------------------------------------------------------------------------------------
  function changeScoreType(value: string): void {
    setScore_type(value)
    setPlayersMin(playersMinOptions(value)[0])
    setPartnersMin(partnersMinOptions(value)[0])
  }

  //----------------------------------------------------------------------------------------------
  //  changeMin — sets the minimum sessions of the list shown
  //  Params:  value — the minimum tapped
  //----------------------------------------------------------------------------------------------
  function changeMin(value: number): void {
    if (isPlayers) setPlayersMin(value)
    else setPartnersMin(value)
  }

  //----------------------------------------------------------------------------------------------
  //  changeMinText — changeMin for the tablet's MySelect, which passes the minimum as text
  //  Params:  value — the minimum chosen, as text
  //----------------------------------------------------------------------------------------------
  function changeMinText(value: string): void {
    const minimum = Number(value)
    changeMin(minimum)
  }

  //----------------------------------------------------------------------------------------------
  //  clearPlayersFilters — sets every Players filter back to off
  //----------------------------------------------------------------------------------------------
  function clearPlayersFilters(): void {
    setFilter_pl_name('')
    setFilter_pl_player_nzb('')
    setFilter_pl_grade([])
    setFilter_pl_club_nzb([])
    setFilter_my_players(false)
  }

  //----------------------------------------------------------------------------------------------
  //  clearPartnersFilters — sets every Partnerships filter back to off
  //----------------------------------------------------------------------------------------------
  function clearPartnersFilters(): void {
    setFilter_pl_name1('')
    setFilter_pl_player_nzb1('')
    setFilter_pl_name2('')
    setFilter_pl_player_nzb2('')
    setFilter_my_players_pairs(false)
  }
}

//----------------------------------------------------------------------------------------------
//  playersMinOptions — the Players minimum-sessions choices for a scoring type
//  Params:  se_score_type — the scoring type
//  Returns: RANKING_SESSIONS_MIN_OPTIONS_XIMP for XIMP, else RANKING_SESSIONS_MIN_OPTIONS
//----------------------------------------------------------------------------------------------
function playersMinOptions(se_score_type: string): number[] {
  const options = se_score_type === 'XIMP' ? RANKING_SESSIONS_MIN_OPTIONS_XIMP : RANKING_SESSIONS_MIN_OPTIONS
  return options
}

//----------------------------------------------------------------------------------------------
//  partnersMinOptions — the Partnerships minimum-sessions choices for a scoring type
//  Params:  se_score_type — the scoring type
//  Returns: RANKING_PARTNER_SESSIONS_MIN_OPTIONS_XIMP for XIMP, else
//           RANKING_PARTNER_SESSIONS_MIN_OPTIONS
//----------------------------------------------------------------------------------------------
function partnersMinOptions(se_score_type: string): number[] {
  const options = se_score_type === 'XIMP' ? RANKING_PARTNER_SESSIONS_MIN_OPTIONS_XIMP : RANKING_PARTNER_SESSIONS_MIN_OPTIONS
  return options
}

//----------------------------------------------------------------------------------------------
//  rankPlayerListRow — one Rankings Players row as MyListRow text
//  Params:  row        — the ranking row
//           score_type — the scoring type shown
//  Returns: key, pl_plid, title (stored rank and name) and detail
//----------------------------------------------------------------------------------------------
function rankPlayerListRow(row: RankPlayerRow, score_type: string): { key: string; pl_plid: number; title: string; detail: string } {
  const rankText = row.stats.a1_avg_rank === null ? '—' : String(row.stats.a1_avg_rank)
  const detail = [
    formatScoreValue(score_type, row.stats.a1_score_avg),
    `${row.stats.a1_sessions} sessions`,
    row.player.pl_grade,
    row.cl_club
  ]
    .filter(Boolean)
    .join(' · ')
  const listRow = { key: String(row.player.pl_plid), pl_plid: row.player.pl_plid, title: `${rankText}  ${row.player.pl_name}`, detail }
  return listRow
}

//----------------------------------------------------------------------------------------------
//  rankPartnerListRow — one Rankings Partnerships row as MyListRow text
//  Params:  row        — the ranking row
//           score_type — the scoring type shown
//  Returns: key, both pl_plids, title (stored rank and both names) and detail
//----------------------------------------------------------------------------------------------
function rankPartnerListRow(
  row: RankPartnerRow,
  score_type: string
): { key: string; pl_plid1: number; pl_plid2: number; title: string; detail: string } {
  const rankText = row.stats.a2_avg_rank === null ? '—' : String(row.stats.a2_avg_rank)
  const detail = `${formatScoreValue(score_type, row.stats.a2_score_avg)} · ${row.stats.a2_sessions} sessions`
  const listRow = {
    key: String(row.pa_paid),
    pl_plid1: row.player1.pl_plid,
    pl_plid2: row.player2.pl_plid,
    title: `${rankText}  ${row.player1.pl_name} & ${row.player2.pl_name}`,
    detail
  }
  return listRow
}

//----------------------------------------------------------------------------------------------
//  rankPlayerTableRow — one Rankings Players row as table cells (tablet)
//  Params:  row        — the ranking row
//           score_type — the scoring type shown
//  Returns: the TableRow; tapping it opens the player
//----------------------------------------------------------------------------------------------
function rankPlayerTableRow(row: RankPlayerRow, score_type: string): TableRow {
  const player = row.player
  const nameCell = <LinkText label={player.pl_name} bold onPress={() => openPlayer(player.pl_plid)} />
  const tableRow: TableRow = {
    key: String(player.pl_plid),
    cells: {
      rank: row.stats.a1_avg_rank === null ? '—' : String(row.stats.a1_avg_rank),
      pl_player_nzb: player.pl_player_nzb > 0 ? String(player.pl_player_nzb) : '—',
      pl_name: nameCell,
      a1_score_avg: formatScoreValue(score_type, row.stats.a1_score_avg),
      a1_sessions: String(row.stats.a1_sessions),
      pl_grade: player.pl_grade || '—',
      cl_club: row.cl_club || '—'
    },
    onPress: () => openPlayer(player.pl_plid)
  }
  return tableRow
}

//----------------------------------------------------------------------------------------------
//  rankPartnerTableRow — one Rankings Partnerships row as table cells (tablet)
//  Params:  row        — the ranking row
//           score_type — the scoring type shown
//  Returns: the TableRow; tapping it (or "Pair ›") opens the partnership, a name the player
//----------------------------------------------------------------------------------------------
function rankPartnerTableRow(row: RankPartnerRow, score_type: string): TableRow {
  const player1 = row.player1
  const player2 = row.player2
  const tableRow: TableRow = {
    key: String(row.pa_paid),
    cells: {
      rank: row.stats.a2_avg_rank === null ? '—' : String(row.stats.a2_avg_rank),
      pl_player_nzb1: player1.pl_player_nzb > 0 ? String(player1.pl_player_nzb) : '—',
      pl_name1: <LinkText label={player1.pl_name} onPress={() => openPlayer(player1.pl_plid)} />,
      pl_player_nzb2: player2.pl_player_nzb > 0 ? String(player2.pl_player_nzb) : '—',
      pl_name2: <LinkText label={player2.pl_name} onPress={() => openPlayer(player2.pl_plid)} />,
      a2_score_avg: formatScoreValue(score_type, row.stats.a2_score_avg),
      a2_sessions: String(row.stats.a2_sessions),
      pair: <LinkText label='Pair ›' small onPress={() => openPartnership(player1.pl_plid, player2.pl_plid)} />
    },
    onPress: () => openPartnership(player1.pl_plid, player2.pl_plid)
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
//  openPartnership — opens the partnership of two players
//  Params:  pl_plid1, pl_plid2 — the two players
//----------------------------------------------------------------------------------------------
function openPartnership(pl_plid1: number, pl_plid2: number): void {
  router.push({
    pathname: '/partnership/[pl_plid1]/[pl_plid2]',
    params: { pl_plid1: String(pl_plid1), pl_plid2: String(pl_plid2) }
  })
}

const styles = StyleSheet.create({
  tabletChoices: { gap: 8, marginBottom: 8 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 24, rowGap: 8 }
})
