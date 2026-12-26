//==============================================================================================
//  1) DESCRIPTION
//    RankingsTab — Home's Rankings tab: a Players / Partnerships switch, then the shared
//    choices (Group, Period, Score) and that list's minimum sessions, then its filters in a
//    FilterPanel, then the list, best average first. A Players row: stored rank and name;
//    average, sessions, grade and club (tap: the player). A Partnerships row: stored rank and
//    both names; average and sessions (tap: the partnership). Shows HISTORY_PAGE_SIZE rows
//    at first; Show more adds as many again.
//
//    Parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    The web's Rankings (RankingsPageClient, /api/rankings): group All by default, period all
//    time, scoring MP; changing the scoring type sets both minimums back to that type's first
//    option (RANKING_*_SESSIONS_MIN_OPTIONS / _XIMP). "(N total)" is the stored group total.
//    "My players only" stands in for the web's tracked-players filter: tracked is set on the
//    phone (My players), never by the download.
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//==============================================================================================

import { useEffect, useMemo, useState } from 'react'
import { router } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import ChoiceChips, { GroupChips, PeriodChips, ScoreTypeChips, SessionsMinChips, type Choice } from '@/components/ChoiceChips'
import { NumberInput, TextFilterInput } from '@/components/FilterInputs'
import FilterPanel from '@/components/FilterPanel'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import MultiPicker from '@/components/MultiPicker'
import SectionTabs from '@/components/SectionTabs'
import {
  HISTORY_PAGE_SIZE,
  RANKING_PARTNER_SESSIONS_MIN_OPTIONS,
  RANKING_PARTNER_SESSIONS_MIN_OPTIONS_XIMP,
  RANKING_SESSIONS_MIN_OPTIONS,
  RANKING_SESSIONS_MIN_OPTIONS_XIMP,
  SCORING_TYPES,
  STATS_GROUP_ALL,
  STATS_PERIOD_ALL
} from '@/constants'
import { formatScoreValue } from '@/format'
import { clubChoices, gradeChoices } from '@/lookupChoices'
import { useMyPlayers } from '@/myPlayersContext'
import { rankPartners, rankPlayers, type RankPartnerRow, type RankPlayerRow, type SnapshotIndex } from '@/snapshotQueries'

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
  const [group, setGroup] = useState<string>(STATS_GROUP_ALL)
  const [period, setPeriod] = useState<string>(STATS_PERIOD_ALL)
  const [playersMin, setPlayersMin] = useState(playersMinOptions(SCORING_TYPES[0])[0])
  const [partnersMin, setPartnersMin] = useState(partnersMinOptions(SCORING_TYPES[0])[0])
  const [shownCount, setShownCount] = useState(HISTORY_PAGE_SIZE)

  const [filter_pl_name, setFilter_pl_name] = useState('')
  const [filter_pl_player_nzb, setFilter_pl_player_nzb] = useState('')
  const [filter_pl_grade, setFilter_pl_grade] = useState<Set<string>>(new Set())
  const [filter_pl_club_nzb, setFilter_pl_club_nzb] = useState<Set<string>>(new Set())
  const [filter_my_players, setFilter_my_players] = useState(false)

  const [filter_pl_name1, setFilter_pl_name1] = useState('')
  const [filter_pl_player_nzb1, setFilter_pl_player_nzb1] = useState('')
  const [filter_pl_name2, setFilter_pl_name2] = useState('')
  const [filter_pl_player_nzb2, setFilter_pl_player_nzb2] = useState('')
  const [filter_my_players_pairs, setFilter_my_players_pairs] = useState(false)

  const { myPlids } = useMyPlayers()

  useEffect(() => {
    setShownCount(HISTORY_PAGE_SIZE)
  }, [tab, score_type, group, period, playersMin, partnersMin, filter_pl_name, filter_pl_player_nzb, filter_pl_grade,
    filter_pl_club_nzb, filter_my_players, filter_pl_name1, filter_pl_player_nzb1, filter_pl_name2, filter_pl_player_nzb2,
    filter_my_players_pairs])

  const grades = useMemo(() => gradeChoices(snapshot), [snapshot])
  const clubs = useMemo(() => clubChoices(snapshot), [snapshot])
  const isPlayers = tab === TAB_PLAYERS
  const isPartnerships = tab === TAB_PARTNERSHIPS

  const playersRanking = useMemo(
    () =>
      rankPlayers(
        snapshot,
        { group, period, score_type, sessions_min: playersMin },
        {
          pl_name: filter_pl_name,
          pl_player_nzb: filter_pl_player_nzb,
          pl_grade: filter_pl_grade,
          pl_club_nzb: filter_pl_club_nzb,
          myPlids: filter_my_players ? new Set(myPlids) : null
        }
      ),
    [snapshot, group, period, score_type, playersMin, filter_pl_name, filter_pl_player_nzb, filter_pl_grade, filter_pl_club_nzb,
      filter_my_players, myPlids]
  )
  const partnersRanking = useMemo(
    () =>
      rankPartners(
        snapshot,
        { group, period, score_type, sessions_min: partnersMin },
        {
          pl_name1: filter_pl_name1,
          pl_player_nzb1: filter_pl_player_nzb1,
          pl_name2: filter_pl_name2,
          pl_player_nzb2: filter_pl_player_nzb2,
          myPlids: filter_my_players_pairs ? new Set(myPlids) : null
        }
      ),
    [snapshot, group, period, score_type, partnersMin, filter_pl_name1, filter_pl_player_nzb1, filter_pl_name2,
      filter_pl_player_nzb2, filter_my_players_pairs, myPlids]
  )

  const playersActiveCount = [
    filter_pl_name.trim() !== '',
    filter_pl_player_nzb.trim() !== '',
    filter_pl_grade.size > 0,
    filter_pl_club_nzb.size > 0,
    filter_my_players
  ].filter(Boolean).length
  const partnersActiveCount = [
    filter_pl_name1.trim() !== '',
    filter_pl_player_nzb1.trim() !== '',
    filter_pl_name2.trim() !== '',
    filter_pl_player_nzb2.trim() !== '',
    filter_my_players_pairs
  ].filter(Boolean).length
  const myPlayersValue = filter_my_players ? 'yes' : 'no'
  const myPlayersPairsValue = filter_my_players_pairs ? 'yes' : 'no'

  const ranking = isPlayers ? playersRanking : partnersRanking
  const groupTotalText = ranking.group_total === null ? '' : ` (${ranking.group_total} total)`
  const heading = `${tab} · ${ranking.rows.length}${groupTotalText}`
  const isEmpty = ranking.rows.length === 0
  const showMore = ranking.rows.length > shownCount
  const playerRows = isPlayers ? playersRanking.rows.slice(0, shownCount).map(row => rankPlayerListRow(row, score_type)) : []
  const partnerRows = isPartnerships ? partnersRanking.rows.slice(0, shownCount).map(row => rankPartnerListRow(row, score_type)) : []
  const minOptions = isPlayers ? playersMinOptions(score_type) : partnersMinOptions(score_type)
  const minSelected = isPlayers ? playersMin : partnersMin

  return (
    <ListBox heading={heading}>
      <SectionTabs choices={TABS} selected={tab} onSelect={setTab} />
      <GroupChips selected={group} onSelect={setGroup} />
      <PeriodChips selected={period} onSelect={setPeriod} />
      <ScoreTypeChips selected={score_type} onSelect={changeScoreType} />
      <SessionsMinChips options={minOptions} selected={minSelected} onSelect={changeMin} />
      {isPlayers && (
        <FilterPanel activeCount={playersActiveCount} onClear={clearPlayersFilters}>
          <TextFilterInput label='Name' value={filter_pl_name} onChangeText={setFilter_pl_name} placeholder='Any part of the name' />
          <NumberInput label='NZ number' value={filter_pl_player_nzb} onChangeText={setFilter_pl_player_nzb} />
          <MultiPicker label='Grade' choices={grades} selected={filter_pl_grade} onChange={setFilter_pl_grade} />
          <MultiPicker label='Club' choices={clubs} selected={filter_pl_club_nzb} onChange={setFilter_pl_club_nzb} />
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
      {isEmpty && <ListRow title='None' detail='Nothing matches these choices and filters.' />}
      {playerRows.map(row => (
        <ListRow key={row.key} title={row.title} detail={row.detail} onPress={() => openPlayer(row.pl_plid)} />
      ))}
      {partnerRows.map(row => (
        <ListRow key={row.key} title={row.title} detail={row.detail} onPress={() => openPartnership(row.pl_plid1, row.pl_plid2)} />
      ))}
      {showMore && <ActionButton label='Show more' onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)} />}
    </ListBox>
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
  //  clearPlayersFilters — sets every Players filter back to off
  //----------------------------------------------------------------------------------------------
  function clearPlayersFilters(): void {
    setFilter_pl_name('')
    setFilter_pl_player_nzb('')
    setFilter_pl_grade(new Set())
    setFilter_pl_club_nzb(new Set())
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
//  rankPlayerListRow — one Rankings Players row as ListRow text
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
//  rankPartnerListRow — one Rankings Partnerships row as ListRow text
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
