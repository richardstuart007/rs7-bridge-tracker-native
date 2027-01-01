//==============================================================================================
//  1) DESCRIPTION
//    PlayersTab — Home's Players tab: every player, A–Z, with the web Players tab's filters.
//    Phone: the filters in a FilterPanel above, one two-line MyListRow per player (name ★ when in
//    My players · MP average · sessions; grade · club); HISTORY_PAGE_SIZE rows at first, Show
//    more adds as many again. Tablet: the web's table — Name, NZ#, Rank, Grade, Club, Rating,
//    A Pts, Avg %, Sessions, Mine (star) — with a filter under each heading and pages of
//    TABLE_PAGE_SIZE. Tap a player: their screen.
//
//    Parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    The web's Players tab (/api/admin/players): "Members only" (NZ number above 0) starts on
//    (PLAYERS_MEMBERS_ONLY_DEFAULT); average % is the MP average and sessions the total, both
//    over all groups and all time. The minimum rating, A points and sessions filters are
//    tablet only (agreed 2026-12-29).
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — tablet table with paging; phone rows two lines, minimum filters tablet only
//                 (PLAN_performance-graphs steps 7d, 7e)
//    2026-12-30 — rs7-shared-native's components; tablet "Members only" is a MyTab pill
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the list loads from the SQLite snapshot (useSnapshotQuery), "Loading…" until
//                 it arrives (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — the several-value filters are rs7-shared-native's MySelectMulti (search on),
//                 filtering only when isSelectionFiltering says so (selectionFilter)
//                 (PLAN_use-the-new-shared-components)
//    2027-01-01 — Columns button, filters that are set highlighted
//                 (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { MyButton } from 'rs7-shared-native/MyButton'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import { MyTab } from 'rs7-shared-native/MyTab'

import ChoiceChips, { type Choice } from '@/components/ChoiceChips'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import { NumberInput, TextFilterInput } from '@/components/FilterInputs'
import FilterPanel from '@/components/FilterPanel'
import LinkText from '@/components/LinkText'
import { isSelectionFiltering } from 'rs7-shared-native/isSelectionFiltering'
import MySelectMulti from 'rs7-shared-native/MySelectMulti'
import Panel from '@/components/Panel'
import StarButton from '@/components/StarButton'
import TablePager, { usePager } from '@/components/TablePager'
import { BUTTON_COLOR, COLUMNS_KEY_PLAYERS, HISTORY_PAGE_SIZE, PLAYERS_MEMBERS_ONLY_DEFAULT } from '@/constants'
import { formatScoreValue } from '@/format'
import { useLayout } from '@/layoutContext'
import { clubChoices, gradeChoices, rankChoices } from '@/lookupChoices'
import { useMyPlayers } from '@/myPlayersContext'
import { listPlayers, type PlayerListRow, type SnapshotIndex } from '@/snapshotQueries'
import { selectionFilter } from '@/selectionFilter'
import { useSnapshotQuery } from '@/useSnapshotQuery'

type Props = {
  snapshot: SnapshotIndex
}

const MEMBERS_ONLY_CHOICES: Choice<string>[] = [
  { value: 'yes', label: 'Members only' },
  { value: 'no', label: 'Everyone' }
]

export default function PlayersTab(props: Props) {
  const { snapshot } = props

  const [shownCount, setShownCount] = useState(HISTORY_PAGE_SIZE)
  const [filter_pl_name, setFilter_pl_name] = useState('')
  const [filter_pl_player_nzb, setFilter_pl_player_nzb] = useState('')
  const [filter_pl_rank, setFilter_pl_rank] = useState<string[]>([])
  const [filter_pl_grade, setFilter_pl_grade] = useState<string[]>([])
  const [filter_pl_club_nzb, setFilter_pl_club_nzb] = useState<string[]>([])
  const [filter_pl_rating_min, setFilter_pl_rating_min] = useState('')
  const [filter_pl_a_points_min, setFilter_pl_a_points_min] = useState('')
  const [filter_a1_sessions_min, setFilter_a1_sessions_min] = useState('')
  const [filter_members_only, setFilter_members_only] = useState(PLAYERS_MEMBERS_ONLY_DEFAULT)

  const { myPlids } = useMyPlayers()
  const { isTablet } = useLayout()

  useEffect(() => {
    setShownCount(HISTORY_PAGE_SIZE)
    pager.setPage(1)
  }, [filter_pl_name, filter_pl_player_nzb, filter_pl_rank, filter_pl_grade, filter_pl_club_nzb, filter_pl_rating_min,
    filter_pl_a_points_min, filter_a1_sessions_min, filter_members_only])

  const ranks = useMemo(() => rankChoices(snapshot), [snapshot])
  const grades = useMemo(() => gradeChoices(snapshot), [snapshot])
  const clubs = useMemo(() => clubChoices(snapshot), [snapshot])
  const playersQuery = useSnapshotQuery(
    held =>
      listPlayers(held, {
        pl_name: filter_pl_name,
        pl_player_nzb: filter_pl_player_nzb,
        pl_rank: selectionFilter(filter_pl_rank, ranks),
        pl_grade: selectionFilter(filter_pl_grade, grades),
        pl_club_nzb: selectionFilter(filter_pl_club_nzb, clubs),
        pl_rating_min: filter_pl_rating_min,
        pl_a_points_min: filter_pl_a_points_min,
        a1_sessions_min: filter_a1_sessions_min,
        members_only: filter_members_only
      }),
    [filter_pl_name, filter_pl_player_nzb, filter_pl_rank, filter_pl_grade, filter_pl_club_nzb,
      filter_pl_rating_min, filter_pl_a_points_min, filter_a1_sessions_min, filter_members_only]
  )
  const players = playersQuery.data ?? []
  const isLoading = playersQuery.data === null
  const pager = usePager(players)

  //
  //  "Members only" counts as a filter only when turned off, as it starts on
  //
  const isFiltering = {
    pl_name: filter_pl_name.trim() !== '',
    pl_player_nzb: filter_pl_player_nzb.trim() !== '',
    pl_rank: isSelectionFiltering(filter_pl_rank, ranks.length),
    pl_grade: isSelectionFiltering(filter_pl_grade, grades.length),
    pl_club_nzb: isSelectionFiltering(filter_pl_club_nzb, clubs.length),
    pl_rating: filter_pl_rating_min.trim() !== '',
    pl_a_points: filter_pl_a_points_min.trim() !== '',
    a1_sessions: filter_a1_sessions_min.trim() !== '',
    members_only: filter_members_only !== PLAYERS_MEMBERS_ONLY_DEFAULT
  }
  const activeCount = Object.values(isFiltering).filter(Boolean).length
  const membersOnlyValue = filter_members_only ? 'yes' : 'no'
  const heading = `Players · ${players.length} found`
  const isEmpty = !isLoading && players.length === 0
  const emptyMessage = isLoading ? 'Loading…' : 'No player matches the filters.'
  const showMore = players.length > shownCount
  const myPlidSet = new Set(myPlids)
  const shownRows = isTablet ? [] : players.slice(0, shownCount).map(row => playerListRow(row, myPlidSet))
  const showClear = activeCount > 0
  const foundText = `${players.length} found`
  const clearLink = showClear ? <LinkText label='Clear filters' small onPress={clearFilters} /> : null
  const tableColumns: TableColumn[] = [
    {
      key: 'pl_name',
      heading: 'Name',
      width: 180,
      grow: true,
      isFiltering: isFiltering.pl_name,
      filter: <TextFilterInput label='Name' compact value={filter_pl_name} onChangeText={setFilter_pl_name} placeholder='Name' />
    },
    {
      key: 'pl_player_nzb',
      heading: 'NZ#',
      width: 120,
      muted: true,
      isFiltering: isFiltering.pl_player_nzb || isFiltering.members_only,
      filter: (
        <View style={styles.nzbFilter}>
          <NumberInput label='NZ number' compact value={filter_pl_player_nzb} onChangeText={setFilter_pl_player_nzb} />
          <MyTab variant='pill' active={filter_members_only} activeColor={BUTTON_COLOR} onPress={() => setFilter_members_only(!filter_members_only)}>
            Members only
          </MyTab>
        </View>
      )
    },
    { key: 'pl_rank', heading: 'Rank', width: 110, isFiltering: isFiltering.pl_rank, filter: <MySelectMulti options={ranks} selected={filter_pl_rank} onChange={setFilter_pl_rank} searchEnabled /> },
    { key: 'pl_grade', heading: 'Grade', width: 100, isFiltering: isFiltering.pl_grade, filter: <MySelectMulti options={grades} selected={filter_pl_grade} onChange={setFilter_pl_grade} searchEnabled /> },
    {
      key: 'cl_club',
      heading: 'Club',
      width: 150,
      muted: true,
      isFiltering: isFiltering.pl_club_nzb,
      filter: <MySelectMulti options={clubs} selected={filter_pl_club_nzb} onChange={setFilter_pl_club_nzb} searchEnabled />
    },
    {
      key: 'pl_rating',
      heading: 'Rating',
      width: 90,
      align: 'right',
      isFiltering: isFiltering.pl_rating,
      filter: <NumberInput label='Min rating' compact value={filter_pl_rating_min} onChangeText={setFilter_pl_rating_min} placeholder='Min' />
    },
    {
      key: 'pl_a_points',
      heading: 'A Pts',
      width: 90,
      align: 'right',
      isFiltering: isFiltering.pl_a_points,
      filter: <NumberInput label='Min A points' compact value={filter_pl_a_points_min} onChangeText={setFilter_pl_a_points_min} placeholder='Min' />
    },
    { key: 'a1_avg_pct', heading: 'Avg %', width: 90, align: 'right', bold: true },
    {
      key: 'a1_sessions',
      heading: 'Sessions',
      width: 90,
      align: 'right',
      isFiltering: isFiltering.a1_sessions,
      filter: <NumberInput label='Min sessions' compact value={filter_a1_sessions_min} onChangeText={setFilter_a1_sessions_min} placeholder='Min' />
    },
    { key: 'mine', heading: 'Mine', width: 60, align: 'center' }
  ]
  const tableRows = isTablet ? pager.pageRows.map(playerTableRow) : []

  if (isTablet) {
    return (
      <Panel heading='Players' note={foundText} right={clearLink}>
        <DataTable storageKey={COLUMNS_KEY_PLAYERS} columns={tableColumns} rows={tableRows} emptyMessage={emptyMessage} />
        <TablePager pager={pager} />
      </Panel>
    )
  }

  return (
    <MyListBox heading={heading}>
      <FilterPanel activeCount={activeCount} onClear={clearFilters}>
        <TextFilterInput label='Name' value={filter_pl_name} onChangeText={setFilter_pl_name} placeholder='Any part of the name' />
        <NumberInput label='NZ number' value={filter_pl_player_nzb} onChangeText={setFilter_pl_player_nzb} />
        <ChoiceChips choices={MEMBERS_ONLY_CHOICES} selected={membersOnlyValue} onSelect={value => setFilter_members_only(value === 'yes')} />
        <MySelectMulti label='Rank' options={ranks} selected={filter_pl_rank} onChange={setFilter_pl_rank} searchEnabled />
        <MySelectMulti label='Grade' options={grades} selected={filter_pl_grade} onChange={setFilter_pl_grade} searchEnabled />
        <MySelectMulti label='Club' options={clubs} selected={filter_pl_club_nzb} onChange={setFilter_pl_club_nzb} searchEnabled />
      </FilterPanel>
      {isLoading && <MyListRow title='Loading…' detail='Reading the downloaded results.' />}
      {isEmpty && <MyListRow title='No players' detail='No player matches the filters.' />}
      {shownRows.map(row => (
        <MyListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPlayer(row.pl_plid)} />
      ))}
      {showMore && <MyButton onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)}>Show more</MyButton>}
    </MyListBox>
  )

  //----------------------------------------------------------------------------------------------
  //  clearFilters — sets every Players filter back to its starting value
  //----------------------------------------------------------------------------------------------
  function clearFilters(): void {
    setFilter_pl_name('')
    setFilter_pl_player_nzb('')
    setFilter_pl_rank([])
    setFilter_pl_grade([])
    setFilter_pl_club_nzb([])
    setFilter_pl_rating_min('')
    setFilter_pl_a_points_min('')
    setFilter_a1_sessions_min('')
    setFilter_members_only(PLAYERS_MEMBERS_ONLY_DEFAULT)
  }
}

//----------------------------------------------------------------------------------------------
//  playerListRow — one Players row as two-line MyListRow text (phone)
//  Params:  row       — the Players row
//           myPlidSet — the starred pl_plids
//  Returns: pl_plid, title (★ when starred, name, MP average, sessions) and detail (grade ·
//           club)
//----------------------------------------------------------------------------------------------
function playerListRow(row: PlayerListRow, myPlidSet: Set<number>): { pl_plid: number; title: string; detail: string } {
  const player = row.player
  const star = myPlidSet.has(player.pl_plid) ? '★ ' : ''
  const title = `${star}${player.pl_name} · ${formatScoreValue('MP', row.a1_avg_pct)} · ${row.a1_sessions} sessions`
  const detail = [player.pl_grade, row.cl_club].filter(Boolean).join(' · ')
  const listRow = { pl_plid: player.pl_plid, title, detail }
  return listRow
}

//----------------------------------------------------------------------------------------------
//  playerTableRow — one Players row as table cells (tablet)
//  Params:  row — the Players row
//  Returns: the TableRow; tapping it opens the player
//----------------------------------------------------------------------------------------------
function playerTableRow(row: PlayerListRow): TableRow {
  const player = row.player
  const nameCell = <LinkText label={player.pl_name} bold onPress={() => openPlayer(player.pl_plid)} />
  const tableRow: TableRow = {
    key: String(player.pl_plid),
    cells: {
      pl_name: nameCell,
      pl_player_nzb: player.pl_player_nzb > 0 ? String(player.pl_player_nzb) : '—',
      pl_rank: player.pl_rank || '—',
      pl_grade: player.pl_grade || '—',
      cl_club: row.cl_club || '—',
      pl_rating: Number(player.pl_rating).toFixed(2),
      pl_a_points: Number(player.pl_a_points).toFixed(2),
      a1_avg_pct: formatScoreValue('MP', row.a1_avg_pct),
      a1_sessions: String(row.a1_sessions),
      mine: <StarButton pl_plid={player.pl_plid} small />
    },
    onPress: () => openPlayer(player.pl_plid)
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

const styles = StyleSheet.create({
  nzbFilter: { gap: 4 }
})
