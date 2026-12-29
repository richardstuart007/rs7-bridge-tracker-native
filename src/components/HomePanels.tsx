//==============================================================================================
//  1) DESCRIPTION
//    HomePanels — the tablet's Home tab (web HomeStart): the Find a player box, then two panels
//    side by side — My players (star, name, club · grade, recent form per scoring type) on the
//    left and Latest sessions (event, club · rounds, date · scoring) on the right.
//
//    Parameters:
//      snapshot — the held snapshot
//
//  2) NOTES
//    Latest sessions lists events: an event's rounds are one row, opening its summary, else
//    round 1 (latestEvents). A player just un-starred drops out at once.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7d)
//    2026-12-30 — both panels load from the SQLite snapshot (useSnapshotQuery) and say
//                 "Loading…" until they arrive (PLAN_read-the-snapshot-from-the-db)
//==============================================================================================

import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'

import Panel from '@/components/Panel'
import PlayerSearchBox from '@/components/PlayerSearchBox'
import StarButton from '@/components/StarButton'
import { APP_FONTS, HOME_LATEST_SESSIONS_LIMIT, STATS_GROUP_ALL, STATS_PERIOD_ALL } from '@/constants'
import { formatRecentForm, formatSessionDate } from '@/format'
import { useMyPlayers } from '@/myPlayersContext'
import { latestEvents, playerByPlid, playerStats, recentForm, type SnapshotIndex } from '@/snapshotQueries'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'
import { useSnapshotQuery } from '@/useSnapshotQuery'

const SEARCH_WIDTH = 448

type PanelRow = {
  key: number
  main: string
  detail: string
  end: string[]
  star: ReactNode
  onPress: () => void
}

type Props = {
  snapshot: SnapshotIndex
}

export default function HomePanels(props: Props) {
  const { snapshot } = props

  const { myPlids } = useMyPlayers()
  const playersQuery = useSnapshotQuery(held => myPlayerRows(held, myPlids), [myPlids])
  const sessionsQuery = useSnapshotQuery(latestSessionRows, [])

  const playerRows = playersQuery.data ?? []
  const sessionRows = sessionsQuery.data ?? []
  const playersEmptyMessage = playersQuery.data === null ? 'Loading…' : 'No players yet. Find a player above, then tap the star on their page.'
  const sessionsEmptyMessage = sessionsQuery.data === null ? 'Loading…' : 'No sessions found.'

  return (
    <View style={styles.home}>
      <View style={styles.search}>
        <Text style={styles.heading}>Find a player</Text>
        <PlayerSearchBox snapshot={snapshot} placeholder='Type at least 2 letters of a name…' />
      </View>
      <View style={styles.columns}>
        <View style={styles.column}>
          <LinkPanel title='My players' rows={playerRows} emptyMessage={playersEmptyMessage} />
        </View>
        <View style={styles.column}>
          <LinkPanel title='Latest sessions' rows={sessionRows} emptyMessage={sessionsEmptyMessage} />
        </View>
      </View>
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  LinkPanel — a titled panel of tappable rows: main text with a detail line under it, lines
//  at the right and an optional star (web LinkPanel)
//  Params:  title; rows; emptyMessage — shown when there are no rows
//----------------------------------------------------------------------------------------------
function LinkPanel(props: { title: string; rows: PanelRow[]; emptyMessage: string }) {
  const { title, rows, emptyMessage } = props
  const isEmpty = rows.length === 0
  const shownRows = rows.map(row => ({ ...row, endLines: row.end.map((text, index) => ({ key: String(index), text })) }))
  return (
    <Panel heading={title}>
      {isEmpty && <Text style={styles.empty}>{emptyMessage}</Text>}
      {shownRows.map(row => (
        <View key={row.key} style={styles.row}>
          {row.star}
          <Pressable onPress={row.onPress} style={styles.rowLink}>
            <View style={styles.rowText}>
              <Text style={styles.main}>{row.main}</Text>
              <Text style={styles.detail}>{row.detail}</Text>
            </View>
            <View style={styles.end}>
              {row.endLines.map(line => (
                <Text key={line.key} style={styles.endText}>
                  {line.text}
                </Text>
              ))}
            </View>
          </Pressable>
        </View>
      ))}
    </Panel>
  )
}

//----------------------------------------------------------------------------------------------
//  myPlayerRows — one row per starred player still in the snapshot
//  Params:  snapshot — the held snapshot
//           myPlids  — the starred pl_plids
//  Returns: the rows, in starred order: name; club · grade; a recent-form line per scoring type
//           (or their session count when they have none)
//----------------------------------------------------------------------------------------------
async function myPlayerRows(snapshot: SnapshotIndex, myPlids: number[]): Promise<PanelRow[]> {
  const rows: PanelRow[] = []
  for (const pl_plid of myPlids) {
    const player = await playerByPlid(snapshot, pl_plid)
    if (player === null) continue
    const club = snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''
    const formRows = await recentForm(snapshot, pl_plid)
    const formLines = formRows.map(row => formatRecentForm(row.se_score_type, row.score_avg, row.recent_score_avg))
    //
    //  Until there is recent form, their all-groups all-time sessions (web: a1_sessions)
    //
    const statsRows = await playerStats(snapshot, pl_plid)
    const a1_sessions = statsRows
      .filter(stats => stats.a1_group === STATS_GROUP_ALL && stats.a1_period === STATS_PERIOD_ALL)
      .reduce((sum, stats) => sum + stats.a1_sessions, 0)
    const row: PanelRow = {
      key: pl_plid,
      main: player.pl_name,
      detail: [club, player.pl_grade].filter(Boolean).join(' · '),
      end: formLines.length > 0 ? formLines : [`${a1_sessions} sessions`],
      star: <StarButton pl_plid={pl_plid} small />,
      onPress: () => openPlayer(pl_plid)
    }
    rows.push(row)
  }
  return rows
}

//----------------------------------------------------------------------------------------------
//  latestSessionRows — the latest events as rows
//  Params:  snapshot — the held snapshot
//  Returns: HOME_LATEST_SESSIONS_LIMIT rows, newest first: event; club · N rounds (when more
//           than one); date · scoring
//----------------------------------------------------------------------------------------------
async function latestSessionRows(snapshot: SnapshotIndex): Promise<PanelRow[]> {
  const events = await latestEvents(snapshot, HOME_LATEST_SESSIONS_LIMIT)
  const rows = events.map(event => {
    const roundsText = event.rounds > 1 ? `${event.rounds} rounds` : ''
    const row: PanelRow = {
      key: event.se_seid,
      main: event.se_event_name || 'Session',
      detail: [event.cl_club, roundsText].filter(Boolean).join(' · '),
      end: [`${formatSessionDate(event.se_date)} · ${event.se_score_type}`],
      star: null,
      onPress: () => openSession(event.se_seid)
    }
    return row
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  openPlayer — opens a player's page
//  Params:  pl_plid — the player
//----------------------------------------------------------------------------------------------
function openPlayer(pl_plid: number): void {
  router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
}

//----------------------------------------------------------------------------------------------
//  openSession — opens a session's page
//  Params:  se_seid — the session
//----------------------------------------------------------------------------------------------
function openSession(se_seid: number): void {
  router.push({ pathname: '/session/[se_seid]', params: { se_seid: String(se_seid) } })
}

const styles = StyleSheet.create({
  home: { gap: 16 },
  search: { width: SEARCH_WIDTH, maxWidth: '100%', gap: 4 },
  heading: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.heading, color: '#1f2937' },
  columns: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  column: { flex: 1 },
  empty: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: TABLET_COLORS.rowBorder },
  rowLink: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 6 },
  rowText: { flex: 1 },
  main: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.link },
  detail: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.muted },
  end: { alignItems: 'flex-end' },
  endText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: '#4b5563' }
})
