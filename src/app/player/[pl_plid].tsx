//==============================================================================================
//  1) DESCRIPTION
//    PlayerScreen — one player: a summary box (name with the My players star; club, grade,
//    rank; recent form per scoring type), then a History / Partners / Stats switch. History
//    lists their sessions with filters and place (tap: the session, their pair highlighted);
//    Partners lists one row per partner for one scoring type, sortable (tap: the
//    partnership); Stats shows rating and points, a scoring choice and the all-time rows per
//    group.
//    Tablet: as the web's player page — the tablet header (Results up to, Find a player, Home),
//    the name with "NZ Bridge #n" and the labelled star, a fold-away "Player summary", then
//    Player History (Data / Graph switch, the History table) / Partners (sortable table) /
//    Player Stats (rating and points, scoring choice, table of Tournament Type, Avg, Rank,
//    Sessions, Consistency).
//
//    Parameters (route):
//      pl_plid — the player
//
//  2) NOTES
//    The web app's /player/[id] (PlayerPageClient), without the export. History has the Data /
//    Graph switch (HistoryWithGraph) on the phone too. Partners
//    follows the web's PartnersTable: starts on the most-played scoring type, sorted by
//    sessions, most first; tapping the sorted column again reverses it; a new column starts
//    highest first, partner name A–Z. Consistency (web PlayerPageClient): the CONSISTENCY_LEVELS
//    band of a1_pct_rank (the first whose max it is under) with the stddev, shown only from
//    CONSISTENCY_MIN_SESSIONS sessions; on the phone it ends the Stats line.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — History filters and place (HistoryList); Partners by scoring type, sortable,
//                 with average and Show more; Stats as the web: points, scoring choice,
//                 all time per group (PLAN_web-parity)
//    2026-12-29 — tablet layout as the web's player page; Consistency on Stats
//                 (PLAN_performance-graphs step 7d)
//    2026-12-29 — phone History gets the Data / Graph switch (PLAN_build-the-performance-graphs)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the player, recent form, History, Partners and Stats load from the SQLite
//                 snapshot (useSnapshotQuery), each with "Loading…" until it arrives; Partners'
//                 starting scoring type comes from the History loaded
//                 (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — taps work first time with the keyboard open (SCROLL_KEYBOARD_TAPS); tablet
//                 "Player summary" is a collapsible MyListBox in the tablet colours (was
//                 FoldBox) (PLAN_use-the-new-shared-components)
//    2027-01-01 — tablet Stats table: Columns button (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'

import { MyButton } from 'rs7-shared-native/MyButton'
import { ScoreTypeChips, SortChips, type Choice } from '@/components/ChoiceChips'
import DataTable, { type TableColumn, type TableRow } from '@/components/DataTable'
import HistoryWithGraph from '@/components/HistoryWithGraph'
import InfoBox from '@/components/InfoBox'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import Panel from '@/components/Panel'
import PartnersTable from '@/components/PartnersTable'
import MyScreenScroll from 'rs7-shared-native/MyScreenScroll'
import SectionTabs from '@/components/SectionTabs'
import StarButton from '@/components/StarButton'
import StatsList, { type StatsLine } from '@/components/StatsList'
import TabletHeader from '@/components/TabletHeader'
import {
  APP_FONTS,
  COLUMNS_KEY_STATS,
  CONSISTENCY_LEVELS,
  CONSISTENCY_MIN_SESSIONS,
  HISTORY_PAGE_SIZE,
  SCORING_TYPES,
  SCROLL_KEYBOARD_TAPS,
  STATS_GROUP_ALL,
  STATS_PERIOD_ALL,
  TOURNAMENT_GROUPS
} from '@/constants'
import { formatRecentForm, formatScoreValue, formatSessionDate } from '@/format'
import { useLayout } from '@/layoutContext'
import type { table_PlayerStats, table_Players } from '@/types'
import { useSnapshot } from '@/snapshotContext'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'
import {
  mostPlayedInHistory,
  playerByPlid,
  playerHistory,
  playerPartners,
  playerStats,
  recentForm,
  type PartnerRow,
  type SnapshotIndex
} from '@/snapshotQueries'
import { useSnapshotQuery } from '@/useSnapshotQuery'

const SECTION_HISTORY = 'History'
const SECTION_PARTNERS = 'Partners'
const SECTION_STATS = 'Stats'
const SECTIONS = [SECTION_HISTORY, SECTION_PARTNERS, SECTION_STATS] as const
//
//  The tablet names the same three tabs as the web does
//
const TABLET_SECTION_LABELS: Record<string, string> = {
  [SECTION_HISTORY]: 'Player History',
  [SECTION_PARTNERS]: 'Partners',
  [SECTION_STATS]: 'Player Stats'
}
const TABLET_SECTIONS = SECTIONS.map(value => TABLET_SECTION_LABELS[value])

const STATS_COLUMNS: TableColumn[] = [
  { key: 'a1_group', heading: 'Tournament Type', width: 140, align: 'center' },
  { key: 'a1_score_avg', heading: 'Avg', width: 90, align: 'right', bold: true },
  { key: 'a1_avg_rank', heading: 'Rank', width: 160, align: 'right', muted: true },
  { key: 'a1_sessions', heading: 'Sessions', width: 100, align: 'right' },
  { key: 'consistency', heading: 'Consistency', width: 180, grow: true }
]

const SORT_SESSIONS = 'sessions'
const SORT_AVERAGE = 'score_avg'
const SORT_LAST = 'last_se_date'
const SORT_NAME = 'pl_name'
const PARTNER_SORT_CHOICES: Choice<string>[] = [
  { value: SORT_SESSIONS, label: 'Sessions' },
  { value: SORT_AVERAGE, label: 'Average' },
  { value: SORT_LAST, label: 'Last' },
  { value: SORT_NAME, label: 'Name' }
]

export default function PlayerScreen() {
  const [section, setSection] = useState<string>(SECTION_HISTORY)
  const [partners_score_type, setPartners_score_type] = useState<string | null>(null)
  const [partnersSort, setPartnersSort] = useState<string>(SORT_SESSIONS)
  const [partnersDescending, setPartnersDescending] = useState(true)
  const [partnersShownCount, setPartnersShownCount] = useState(HISTORY_PAGE_SIZE)
  const [stats_score_type, setStats_score_type] = useState<string>(SCORING_TYPES[0])

  const params = useLocalSearchParams<{ pl_plid: string }>()
  const { snapshot } = useSnapshot()
  const { isTablet } = useLayout()

  const pl_plid = Number(params.pl_plid)
  const playerQuery = useSnapshotQuery(held => playerByPlid(held, pl_plid), [pl_plid])
  const formQuery = useSnapshotQuery(held => recentForm(held, pl_plid), [pl_plid])
  const historyQuery = useSnapshotQuery(held => playerHistory(held, pl_plid, null), [pl_plid])
  const statsQuery = useSnapshotQuery(held => playerStats(held, pl_plid), [pl_plid])
  //
  //  Partners start on the most-played scoring type (mostPlayedScoreType's rule, over the
  //  History already loaded); '' until History has arrived
  //
  const shownScoreType = partners_score_type ?? (historyQuery.data === null ? '' : mostPlayedInHistory(historyQuery.data))
  const partnersQuery = useSnapshotQuery(held => partnersFor(held, pl_plid, shownScoreType), [pl_plid, shownScoreType])

  const player = playerQuery.data
  if (playerQuery.loading) {
    return (
      <MyScreenScroll>
        <InfoBox title='Loading…' />
      </MyScreenScroll>
    )
  }
  if (snapshot === null || player === null) {
    return (
      <MyScreenScroll>
        <InfoBox title='Player not found' lines={['This player is not in the downloaded results.']} />
      </MyScreenScroll>
    )
  }

  const club = snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''
  const formRows = formQuery.data ?? []
  const summaryLines = [
    [club, player.pl_grade, player.pl_rank].filter(Boolean).join(' · '),
    ...formRows.map(row => formatRecentForm(row.se_score_type, row.score_avg, row.recent_score_avg))
  ]
  const showHistory = section === SECTION_HISTORY
  const showPartners = section === SECTION_PARTNERS
  const showStats = section === SECTION_STATS
  const isHistoryLoading = historyQuery.data === null
  const isPartnersLoading = partnersQuery.data === null
  const isStatsLoading = statsQuery.data === null
  const showHistoryLoading = showHistory && isHistoryLoading
  const showHistoryRows = showHistory && !isHistoryLoading
  const showPartnersLoading = showPartners && isPartnersLoading
  const showPartnersRows = showPartners && !isPartnersLoading
  const showStatsLoading = showStats && isStatsLoading
  const showStatsRows = showStats && !isStatsLoading
  const historyRows = historyQuery.data ?? []
  const partnersRows = partnersQuery.data ?? []
  const statsRows = statsQuery.data ?? []
  const allPartnerRows = showPartners && !isTablet ? partnerLines(partnersRows, shownScoreType, partnersSort, partnersDescending) : []
  const partnerRows = allPartnerRows.slice(0, partnersShownCount)
  const showMorePartners = allPartnerRows.length > partnersShownCount
  const noPartners = showPartnersRows && allPartnerRows.length === 0
  const noPartnersDetail = `No ${shownScoreType} sessions recorded.`
  const statsLines = showStats && !isTablet ? playerStatsLines(statsRows, stats_score_type) : []
  const pointsText = pointsLine(player)
  const showPoints = showStats && pointsText !== ''
  const partnersHeading = `Partners · ${allPartnerRows.length}`

  //
  //  Tablet: the web's player page
  //
  const nzbText = player.pl_player_nzb > 0 ? `NZ Bridge #${player.pl_player_nzb}` : ''
  const showNzb = nzbText !== ''
  const tabletSection = TABLET_SECTION_LABELS[section]
  const tabletPartnerRows = isTablet && showPartners ? orderedPartners(partnersRows, partnersSort, partnersDescending) : []
  const statsEmptyMessage = isStatsLoading ? 'Loading…' : `No ${stats_score_type} sessions recorded.`
  const statsTableRows = isTablet && showStats ? playerStatsTableRows(statsRows, stats_score_type) : []
  const summaryTexts = summaryLines.filter(Boolean).map((line, index) => (
    <Text key={index} style={styles.summaryText}>
      {line}
    </Text>
  ))

  if (isTablet) {
    return (
      <MyScreenScroll gap={12} keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}>
        <TabletHeader snapshot={snapshot} />
        <Panel>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{player.pl_name}</Text>
            <StarButton pl_plid={pl_plid} showLabel />
          </View>
          {showNzb && <Text style={styles.nzb}>{nzbText}</Text>}
        </Panel>
        <MyListBox
          heading='Player summary'
          collapsible
          borderColor={TABLET_COLORS.border}
          backgroundColor={TABLET_COLORS.panelBack}
          headingColor={TABLET_COLORS.text}
        >
          <View style={styles.summaryLines}>{summaryTexts}</View>
        </MyListBox>
        <SectionTabs choices={TABLET_SECTIONS} selected={tabletSection} onSelect={selectTabletSection} />
        {showHistoryLoading && <InfoBox title='Loading…' />}
        {showHistoryRows && <HistoryWithGraph rows={historyRows} pl_plid={pl_plid} showPartner />}
        {showPartnersLoading && <InfoBox title='Loading…' />}
        {showPartnersRows && (
          <PartnersTable
            rows={tabletPartnerRows}
            pl_plid={pl_plid}
            se_score_type={shownScoreType}
            sortBy={partnersSort}
            descending={partnersDescending}
            onScoreType={changePartnersScoreType}
            onSort={sortPartners}
          />
        )}
        {showStats && (
          <Panel heading='Player Stats'>
            {showPoints && <Text style={styles.summaryText}>{pointsText}</Text>}
            <ScoreTypeChips selected={stats_score_type} onSelect={setStats_score_type} />
            <DataTable storageKey={COLUMNS_KEY_STATS} columns={STATS_COLUMNS} rows={statsTableRows} emptyMessage={statsEmptyMessage} />
          </Panel>
        )}
      </MyScreenScroll>
    )
  }

  return (
    <MyScreenScroll gap={12} keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}>
      <InfoBox title={player.pl_name} lines={summaryLines} right={<StarButton pl_plid={pl_plid} />} />
      <SectionTabs choices={SECTIONS} selected={section} onSelect={setSection} />
      {showHistoryLoading && <InfoBox title='Loading…' />}
      {showHistoryRows && <HistoryWithGraph rows={historyRows} pl_plid={pl_plid} showPartner />}
      {showPartners && (
        <MyListBox heading={partnersHeading}>
          <ScoreTypeChips selected={shownScoreType} onSelect={changePartnersScoreType} />
          <SortChips choices={PARTNER_SORT_CHOICES} selected={partnersSort} descending={partnersDescending} onSelect={sortPartners} />
          {showPartnersLoading && <MyListRow title='Loading…' detail='Reading the downloaded results.' />}
          {noPartners && <MyListRow title='No partners' detail={noPartnersDetail} />}
          {partnerRows.map(row => (
            <MyListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPartnership(pl_plid, row.pl_plid)} />
          ))}
          {showMorePartners && <MyButton onPress={() => setPartnersShownCount(partnersShownCount + HISTORY_PAGE_SIZE)}>Show more</MyButton>}
        </MyListBox>
      )}
      {showStatsLoading && <InfoBox title='Loading…' />}
      {showStatsRows && (
        <StatsList lines={statsLines}>
          {showPoints && <MyListRow title='Points' detail={pointsText} />}
          <ScoreTypeChips selected={stats_score_type} onSelect={setStats_score_type} />
        </StatsList>
      )}
    </MyScreenScroll>
  )

  //----------------------------------------------------------------------------------------------
  //  selectTabletSection — opens the tab of a tablet tab label
  //  Params:  label — the label tapped ('Player History', 'Partners', 'Player Stats')
  //----------------------------------------------------------------------------------------------
  function selectTabletSection(label: string): void {
    const value = SECTIONS.find(candidate => TABLET_SECTION_LABELS[candidate] === label) ?? SECTION_HISTORY
    setSection(value)
  }

  //----------------------------------------------------------------------------------------------
  //  changePartnersScoreType — shows the partners for another scoring type, from the top
  //  Params:  value — the se_score_type tapped
  //----------------------------------------------------------------------------------------------
  function changePartnersScoreType(value: string): void {
    setPartners_score_type(value)
    setPartnersShownCount(HISTORY_PAGE_SIZE)
  }

  //----------------------------------------------------------------------------------------------
  //  sortPartners — sorts by a column, or reverses it if already sorted by it; a new column
  //  starts highest first, the partner's name A–Z (web PartnersTable sortBy)
  //  Params:  value — the column tapped
  //----------------------------------------------------------------------------------------------
  function sortPartners(value: string): void {
    const nextDescending = value === partnersSort ? !partnersDescending : value !== SORT_NAME
    setPartnersSort(value)
    setPartnersDescending(nextDescending)
    setPartnersShownCount(HISTORY_PAGE_SIZE)
  }
}

//----------------------------------------------------------------------------------------------
//  partnersFor — the player's partners for one scoring type (playerPartners)
//  Params:  snapshot      — the held snapshot
//           pl_plid       — the player
//           se_score_type — the scoring type; '' while the starting one isn't known yet
//  Returns: the partner rows, unsorted; [] for ''
//----------------------------------------------------------------------------------------------
async function partnersFor(snapshot: SnapshotIndex, pl_plid: number, se_score_type: string): Promise<PartnerRow[]> {
  if (se_score_type === '') return []
  const rows = await playerPartners(snapshot, pl_plid, se_score_type)
  return rows
}

//----------------------------------------------------------------------------------------------
//  partnerLines — one row per partner for one scoring type: their name, then sessions
//  together, average and the last date
//  Params:  partnersRows  — the partner rows (playerPartners)
//           se_score_type — the scoring type
//           sortBy        — the column sorted by (SORT_*)
//           descending    — true for highest (or Z) first
//  Returns: the rows in that order
//----------------------------------------------------------------------------------------------
function partnerLines(
  partnersRows: PartnerRow[],
  se_score_type: string,
  sortBy: string,
  descending: boolean
): { pl_plid: number; title: string; detail: string }[] {
  const ordered = orderedPartners(partnersRows, sortBy, descending)
  const rows = ordered.map(row => {
    const sessionsText = row.sessions === 1 ? '1 session' : `${row.sessions} sessions`
    const line = {
      pl_plid: row.partner.pl_plid,
      title: row.partner.pl_name,
      detail: `${sessionsText} · ${formatScoreValue(se_score_type, row.score_avg)} · last ${formatSessionDate(row.last_se_date)}`
    }
    return line
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  orderedPartners — the player's partners for one scoring type, in the order chosen
//  Params:  partnersRows — the partner rows (playerPartners)
//           sortBy       — the column sorted by (SORT_*)
//           descending   — true for highest (or Z) first
//  Returns: the partner rows in that order, as a new list (phone list and tablet table alike)
//----------------------------------------------------------------------------------------------
function orderedPartners(partnersRows: PartnerRow[], sortBy: string, descending: boolean): PartnerRow[] {
  const ascending = [...partnersRows].sort((a, b) => comparePartners(a, b, sortBy))
  const ordered = descending ? ascending.reverse() : ascending
  return ordered
}

//----------------------------------------------------------------------------------------------
//  comparePartners — ascending order of two partner rows by one column (web comparePartners)
//  Params:  a, b   — the rows
//           sortBy — the column (SORT_*)
//  Returns: negative, 0 or positive, as Array.sort expects
//----------------------------------------------------------------------------------------------
function comparePartners(a: PartnerRow, b: PartnerRow, sortBy: string): number {
  const order =
    sortBy === SORT_SESSIONS
      ? a.sessions - b.sessions
      : sortBy === SORT_AVERAGE
        ? a.score_avg - b.score_avg
        : sortBy === SORT_LAST
          ? a.last_se_date.localeCompare(b.last_se_date)
          : a.partner.pl_name.localeCompare(b.partner.pl_name)
  return order
}

//----------------------------------------------------------------------------------------------
//  playerStatsLines — the player's all-time ta1 rows for one scoring type, as StatsList lines
//  Params:  statsRows     — the player's ta1 rows (playerStats)
//           a1_score_type — the scoring type chosen
//  Returns: one line per group present, A, B, C then All: average (— with no sessions),
//           'rank x of N' or 'Not enough sessions', sessions, and Consistency when shown
//----------------------------------------------------------------------------------------------
function playerStatsLines(statsRows: table_PlayerStats[], a1_score_type: string): StatsLine[] {
  const lines: StatsLine[] = allTimeGroupRows(statsRows, a1_score_type).map(row => {
    const groupText = row.a1_group === STATS_GROUP_ALL ? 'All groups' : `Group ${row.a1_group}`
    const averageText = row.a1_sessions > 0 ? formatScoreValue(a1_score_type, row.a1_score_avg) : '—'
    const isRanked = row.a1_avg_rank !== null && row.a1_group_total !== null
    const rankText = isRanked ? `rank ${row.a1_avg_rank} of ${row.a1_group_total}` : 'Not enough sessions'
    const consistency = consistencyOf(row)
    const consistencyText = consistency === null ? '' : ` · ${consistency.text}`
    const line = {
      key: `${a1_score_type}_${row.a1_group}`,
      title: groupText,
      detail: `${averageText} · ${rankText} · ${row.a1_sessions} sessions${consistencyText}`
    }
    return line
  })
  return lines
}

//----------------------------------------------------------------------------------------------
//  playerStatsTableRows — the player's all-time ta1 rows for one scoring type, as tablet table
//  rows (web Player Stats table)
//  Params:  statsRows     — the player's ta1 rows (playerStats)
//           a1_score_type — the scoring type chosen
//  Returns: one row per group present, A, B, C then All
//----------------------------------------------------------------------------------------------
function playerStatsTableRows(statsRows: table_PlayerStats[], a1_score_type: string): TableRow[] {
  const rows: TableRow[] = allTimeGroupRows(statsRows, a1_score_type).map(row => {
    const hasSessions = row.a1_sessions > 0
    const isRanked = row.a1_avg_rank !== null && row.a1_group_total !== null
    const rankText = isRanked ? `${row.a1_avg_rank} of ${row.a1_group_total}` : 'Not enough sessions'
    const consistency = consistencyOf(row)
    const consistencyCell = consistency === null ? '' : <Text style={[styles.consistency, { color: consistency.color }]}>{consistency.text}</Text>
    const tableRow: TableRow = {
      key: `${a1_score_type}_${row.a1_group}`,
      cells: {
        a1_group: row.a1_group === STATS_GROUP_ALL ? 'All' : row.a1_group,
        a1_score_avg: hasSessions ? formatScoreValue(a1_score_type, row.a1_score_avg) : '—',
        a1_avg_rank: hasSessions ? rankText : '',
        a1_sessions: hasSessions ? String(row.a1_sessions) : '',
        consistency: consistencyCell
      }
    }
    return tableRow
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  allTimeGroupRows — the player's all-time ta1 rows for one scoring type, A, B, C then All
//  (only the groups present), as the web's Stats tab
//  Params:  statsRows     — the player's ta1 rows (playerStats)
//           a1_score_type — the scoring type chosen
//  Returns: the rows in group order
//----------------------------------------------------------------------------------------------
function allTimeGroupRows(statsRows: table_PlayerStats[], a1_score_type: string): table_PlayerStats[] {
  const allTimeRows = statsRows.filter(
    row => row.a1_period === STATS_PERIOD_ALL && row.a1_score_type === a1_score_type
  )
  const groupOrder: string[] = [...TOURNAMENT_GROUPS, STATS_GROUP_ALL]
  const ordered: table_PlayerStats[] = []
  for (const a1_group of groupOrder) {
    const row = allTimeRows.find(candidate => candidate.a1_group === a1_group)
    if (row !== undefined) ordered.push(row)
  }
  return ordered
}

//----------------------------------------------------------------------------------------------
//  consistencyOf — a stats row's Consistency, as the web's Stats tab
//  Params:  row — the ta1 row
//  Returns: { text: 'Consistent (0.12)', color } from the CONSISTENCY_LEVELS band of
//           a1_pct_rank; null below CONSISTENCY_MIN_SESSIONS sessions or with no pct_rank
//----------------------------------------------------------------------------------------------
function consistencyOf(row: table_PlayerStats): { text: string; color: string } | null {
  const pctRank = row.a1_pct_rank
  if (row.a1_sessions < CONSISTENCY_MIN_SESSIONS || pctRank === null) return null
  const level = CONSISTENCY_LEVELS.find(candidate => pctRank < candidate.max)
  if (level === undefined) return null
  const stddevText = Number(row.a1_score_stddev ?? 0).toFixed(2)
  const consistency = { text: `${level.text} (${stddevText})`, color: level.color }
  return consistency
}

//----------------------------------------------------------------------------------------------
//  pointsLine — the player's rating and A/B/C points, as on the web's Stats tab
//  Params:  player — the tpl_players row
//  Returns: e.g. 'Rating 1234 · A 12.5 · B 40', only the parts above 0; '' when none
//----------------------------------------------------------------------------------------------
function pointsLine(player: table_Players): string {
  const parts: string[] = []
  if (player.pl_rating > 0) parts.push(`Rating ${player.pl_rating}`)
  if (player.pl_a_points > 0) parts.push(`A ${player.pl_a_points}`)
  if (player.pl_b_points > 0) parts.push(`B ${player.pl_b_points}`)
  if (player.pl_c_points > 0) parts.push(`C ${player.pl_c_points}`)
  const text = parts.join(' · ')
  return text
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

const styles = StyleSheet.create({
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.title, color: TABLET_COLORS.text },
  nzb: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.muted, marginTop: 2 },
  summaryLines: { gap: 2 },
  summaryText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.body },
  consistency: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.small }
})
