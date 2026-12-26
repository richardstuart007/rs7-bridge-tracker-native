//==============================================================================================
//  1) DESCRIPTION
//    PlayersTab — Home's Players tab: every player, A–Z, with the web Players tab's filters
//    in a FilterPanel above. One ListRow per player: name (★ when in My players); rank, grade
//    and club; NZ number, rating and A points; all-time MP average and sessions. Tap: the
//    player's screen. Shows HISTORY_PAGE_SIZE rows at first; Show more adds as many again.
//
//    Parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    The web's Players tab (/api/admin/players): "Members only" (NZ number above 0) starts on
//    (PLAYERS_MEMBERS_ONLY_DEFAULT); average % is the MP average and sessions the total, both
//    over all groups and all time.
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//==============================================================================================

import { useEffect, useMemo, useState } from 'react'
import { router } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import ChoiceChips, { type Choice } from '@/components/ChoiceChips'
import { NumberInput, TextFilterInput } from '@/components/FilterInputs'
import FilterPanel from '@/components/FilterPanel'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import MultiPicker from '@/components/MultiPicker'
import { HISTORY_PAGE_SIZE, PLAYERS_MEMBERS_ONLY_DEFAULT } from '@/constants'
import { formatScoreValue } from '@/format'
import { clubChoices, gradeChoices, rankChoices } from '@/lookupChoices'
import { useMyPlayers } from '@/myPlayersContext'
import { listPlayers, type PlayerListRow, type SnapshotIndex } from '@/snapshotQueries'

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
  const [filter_pl_rank, setFilter_pl_rank] = useState<Set<string>>(new Set())
  const [filter_pl_grade, setFilter_pl_grade] = useState<Set<string>>(new Set())
  const [filter_pl_club_nzb, setFilter_pl_club_nzb] = useState<Set<string>>(new Set())
  const [filter_pl_rating_min, setFilter_pl_rating_min] = useState('')
  const [filter_pl_a_points_min, setFilter_pl_a_points_min] = useState('')
  const [filter_a1_sessions_min, setFilter_a1_sessions_min] = useState('')
  const [filter_members_only, setFilter_members_only] = useState(PLAYERS_MEMBERS_ONLY_DEFAULT)

  const { myPlids } = useMyPlayers()

  useEffect(() => {
    setShownCount(HISTORY_PAGE_SIZE)
  }, [filter_pl_name, filter_pl_player_nzb, filter_pl_rank, filter_pl_grade, filter_pl_club_nzb, filter_pl_rating_min,
    filter_pl_a_points_min, filter_a1_sessions_min, filter_members_only])

  const ranks = useMemo(() => rankChoices(snapshot), [snapshot])
  const grades = useMemo(() => gradeChoices(snapshot), [snapshot])
  const clubs = useMemo(() => clubChoices(snapshot), [snapshot])
  const players = useMemo(
    () =>
      listPlayers(snapshot, {
        pl_name: filter_pl_name,
        pl_player_nzb: filter_pl_player_nzb,
        pl_rank: filter_pl_rank,
        pl_grade: filter_pl_grade,
        pl_club_nzb: filter_pl_club_nzb,
        pl_rating_min: filter_pl_rating_min,
        pl_a_points_min: filter_pl_a_points_min,
        a1_sessions_min: filter_a1_sessions_min,
        members_only: filter_members_only
      }),
    [snapshot, filter_pl_name, filter_pl_player_nzb, filter_pl_rank, filter_pl_grade, filter_pl_club_nzb,
      filter_pl_rating_min, filter_pl_a_points_min, filter_a1_sessions_min, filter_members_only]
  )

  //
  //  "Members only" counts as a filter only when turned off, as it starts on
  //
  const activeCount = [
    filter_pl_name.trim() !== '',
    filter_pl_player_nzb.trim() !== '',
    filter_pl_rank.size > 0,
    filter_pl_grade.size > 0,
    filter_pl_club_nzb.size > 0,
    filter_pl_rating_min.trim() !== '',
    filter_pl_a_points_min.trim() !== '',
    filter_a1_sessions_min.trim() !== '',
    filter_members_only !== PLAYERS_MEMBERS_ONLY_DEFAULT
  ].filter(Boolean).length
  const membersOnlyValue = filter_members_only ? 'yes' : 'no'
  const heading = `Players · ${players.length} found`
  const isEmpty = players.length === 0
  const showMore = players.length > shownCount
  const myPlidSet = new Set(myPlids)
  const shownRows = players.slice(0, shownCount).map(row => playerListRow(row, myPlidSet))

  return (
    <ListBox heading={heading}>
      <FilterPanel activeCount={activeCount} onClear={clearFilters}>
        <TextFilterInput label='Name' value={filter_pl_name} onChangeText={setFilter_pl_name} placeholder='Any part of the name' />
        <NumberInput label='NZ number' value={filter_pl_player_nzb} onChangeText={setFilter_pl_player_nzb} />
        <ChoiceChips choices={MEMBERS_ONLY_CHOICES} selected={membersOnlyValue} onSelect={value => setFilter_members_only(value === 'yes')} />
        <MultiPicker label='Rank' choices={ranks} selected={filter_pl_rank} onChange={setFilter_pl_rank} />
        <MultiPicker label='Grade' choices={grades} selected={filter_pl_grade} onChange={setFilter_pl_grade} />
        <MultiPicker label='Club' choices={clubs} selected={filter_pl_club_nzb} onChange={setFilter_pl_club_nzb} />
        <NumberInput label='Min rating' value={filter_pl_rating_min} onChangeText={setFilter_pl_rating_min} />
        <NumberInput label='Min A points' value={filter_pl_a_points_min} onChangeText={setFilter_pl_a_points_min} />
        <NumberInput label='Min sessions' value={filter_a1_sessions_min} onChangeText={setFilter_a1_sessions_min} />
      </FilterPanel>
      {isEmpty && <ListRow title='No players' detail='No player matches the filters.' />}
      {shownRows.map(row => (
        <ListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPlayer(row.pl_plid)} />
      ))}
      {showMore && <ActionButton label='Show more' onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)} />}
    </ListBox>
  )

  //----------------------------------------------------------------------------------------------
  //  clearFilters — sets every Players filter back to its starting value
  //----------------------------------------------------------------------------------------------
  function clearFilters(): void {
    setFilter_pl_name('')
    setFilter_pl_player_nzb('')
    setFilter_pl_rank(new Set())
    setFilter_pl_grade(new Set())
    setFilter_pl_club_nzb(new Set())
    setFilter_pl_rating_min('')
    setFilter_pl_a_points_min('')
    setFilter_a1_sessions_min('')
    setFilter_members_only(PLAYERS_MEMBERS_ONLY_DEFAULT)
  }
}

//----------------------------------------------------------------------------------------------
//  playerListRow — one Players row as ListRow text
//  Params:  row       — the Players row
//           myPlidSet — the starred pl_plids
//  Returns: pl_plid, title (★ when starred) and the three detail lines
//----------------------------------------------------------------------------------------------
function playerListRow(row: PlayerListRow, myPlidSet: Set<number>): { pl_plid: number; title: string; detail: string } {
  const player = row.player
  const star = myPlidSet.has(player.pl_plid) ? '★ ' : ''
  const nzbText = player.pl_player_nzb > 0 ? `NZ ${player.pl_player_nzb}` : 'No NZ number'
  const lines = [
    [player.pl_rank, player.pl_grade, row.cl_club].filter(Boolean).join(' · '),
    `${nzbText} · rating ${Number(player.pl_rating).toFixed(2)} · A pts ${Number(player.pl_a_points).toFixed(2)}`,
    `${formatScoreValue('MP', row.a1_avg_pct)} · ${row.a1_sessions} sessions`
  ].filter(Boolean)
  const listRow = { pl_plid: player.pl_plid, title: `${star}${player.pl_name}`, detail: lines.join('\n') }
  return listRow
}

//----------------------------------------------------------------------------------------------
//  openPlayer — opens a player's screen
//  Params:  pl_plid — the player
//----------------------------------------------------------------------------------------------
function openPlayer(pl_plid: number): void {
  router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
}
