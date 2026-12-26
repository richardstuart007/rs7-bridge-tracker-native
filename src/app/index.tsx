//==============================================================================================
//  1) DESCRIPTION
//    HomeScreen — the app's home screen, in three tabs (once a snapshot is held): Home — the
//    snapshot box ("Results up to", when it was exported, the Download button), a player
//    search, My players (starred, with recent form) and the latest events; Players — every
//    player with filters (PlayersTab); Rankings — players and partnerships (RankingsTab). With
//    no snapshot held yet it shows only the box, saying to tap Download. Below, the installed
//    app version; on Android, an update banner at the top when a newer release exists.
//
//  2) NOTES
//    The newer-release check runs once when the screen first mounts (Android GitHub APK only,
//    never in the test build); any failure simply means no banner. Copied from
//    rs7-bridgequiz-native's home screen.
//    The web app's equivalent is HomePageClient's Home / Players / Rankings tabs (its Sessions
//    tab is out of scope).
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — Home / Players / Rankings tabs (PLAN_web-parity)
//==============================================================================================

import { useEffect, useState } from 'react'
import { Platform, StyleSheet, Text, TextInput } from 'react-native'
import { router } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import InfoBox from '@/components/InfoBox'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import PlayersTab from '@/components/PlayersTab'
import RankingsTab from '@/components/RankingsTab'
import ScreenScroll from '@/components/ScreenScroll'
import SectionTabs from '@/components/SectionTabs'
import UpdateBanner from '@/components/UpdateBanner'
import { appVersion, isNewerVersion, latestReleaseVersion } from '@/appVersion'
import { APP_BAR_COLOR, APP_FONTS, HOME_LATEST_SESSIONS_LIMIT, PLAYER_SEARCH_MIN_CHARS, TEST_BUILD } from '@/constants'
import { formatRecentForm, formatSessionDate } from '@/format'
import { useMyPlayers } from '@/myPlayersContext'
import { useSnapshot } from '@/snapshotContext'
import { latestEvents, recentForm, searchPlayers, type SnapshotIndex } from '@/snapshotQueries'

const TAB_HOME = 'Home'
const TAB_PLAYERS = 'Players'
const TAB_RANKINGS = 'Rankings'
const TABS = [TAB_HOME, TAB_PLAYERS, TAB_RANKINGS] as const

export default function HomeScreen() {
  const [latestVersion, setLatestVersion] = useState<string | null>(null)
  const [searchText, setSearchText] = useState('')
  const [tab, setTab] = useState<string>(TAB_HOME)

  const { snapshot, status, downloadError, downloadSnapshot } = useSnapshot()
  const { myPlids } = useMyPlayers()

  useEffect(() => {
    async function checkForUpdate() {
      if (Platform.OS !== 'android' || TEST_BUILD) return
      const version = await latestReleaseVersion()
      setLatestVersion(version)
    }
    checkForUpdate()
  }, [])

  const installedVersion = appVersion()
  const showUpdateBanner = latestVersion !== null && isNewerVersion(latestVersion, installedVersion)
  const bannerVersion = latestVersion ?? ''
  const versionText = `rs7 Bridge Tracker v${installedVersion}`

  const isBusy = status !== 'idle'
  const downloadLabel = status === 'downloading' ? 'Downloading…' : 'Download latest results'
  const boxTitle = snapshotTitle(snapshot, status)
  const boxLines = snapshotLines(snapshot)
  const showDownloadError = downloadError !== null
  const downloadErrorText = downloadError ?? ''

  const hasSnapshot = snapshot !== null
  //
  //  Without a snapshot only the Home tab's box shows
  //
  const isHome = !hasSnapshot || tab === TAB_HOME
  const showHomeLists = hasSnapshot && isHome
  const showPlayersTab = hasSnapshot && tab === TAB_PLAYERS
  const showRankingsTab = hasSnapshot && tab === TAB_RANKINGS
  const searchRows = snapshot === null || !isHome ? [] : searchPlayers(snapshot, searchText)
  const showSearchRows = searchText.trim().length >= PLAYER_SEARCH_MIN_CHARS
  const showNoMatch = showSearchRows && searchRows.length === 0
  const myPlayerRows = snapshot === null || !isHome ? [] : myPlayerLines(snapshot, myPlids)
  const showMyPlayers = isHome && myPlayerRows.length > 0
  const eventRows = snapshot === null || !isHome ? [] : eventLines(snapshot)
  const playersTab = showPlayersTab && snapshot !== null ? <PlayersTab snapshot={snapshot} /> : null
  const rankingsTab = showRankingsTab && snapshot !== null ? <RankingsTab snapshot={snapshot} /> : null

  return (
    <ScreenScroll gap={12}>
      {showUpdateBanner && <UpdateBanner latestVersion={bannerVersion} onPress={openUpdate} />}
      {hasSnapshot && <SectionTabs choices={TABS} selected={tab} onSelect={setTab} />}
      {isHome && (
        <InfoBox title={boxTitle} lines={boxLines}>
          <ActionButton label={downloadLabel} onPress={downloadSnapshot} disabled={isBusy} />
          {showDownloadError && <Text style={styles.error}>{downloadErrorText}</Text>}
        </InfoBox>
      )}
      {playersTab}
      {rankingsTab}
      {showHomeLists && (
        <ListBox heading='Find a player'>
          <TextInput
            style={styles.search}
            value={searchText}
            onChangeText={setSearchText}
            placeholder='Type part of a name'
            autoCorrect={false}
            autoCapitalize='words'
          />
          {showNoMatch && <Text style={styles.note}>No player matches.</Text>}
          {searchRows.map(player => (
            <ListRow key={player.pl_plid} title={player.pl_name} detail={player.pl_grade} onPress={() => openPlayer(player.pl_plid)} />
          ))}
        </ListBox>
      )}
      {showMyPlayers && (
        <ListBox heading='My players'>
          {myPlayerRows.map(row => (
            <ListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPlayer(row.pl_plid)} />
          ))}
        </ListBox>
      )}
      {showHomeLists && (
        <ListBox heading='Latest events'>
          {eventRows.map(row => (
            <ListRow key={row.se_seid} title={row.title} detail={row.detail} onPress={() => openSession(row.se_seid)} />
          ))}
        </ListBox>
      )}
      <Text style={styles.version}>{versionText}</Text>
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  snapshotTitle — the snapshot box's title
//  Params:  snapshot — the held snapshot, or null
//           status   — the snapshot status
//  Returns: 'Results up to ...', or a waiting / no-data message
//----------------------------------------------------------------------------------------------
function snapshotTitle(snapshot: SnapshotIndex | null, status: string): string {
  if (status === 'loading') return 'Loading results…'
  if (snapshot === null) return 'No data yet: tap Download'
  const title = `Results up to ${formatSessionDate(snapshot.data.texp_export.exp_results_to)}`
  return title
}

//----------------------------------------------------------------------------------------------
//  snapshotLines — the snapshot box's lines: when it was exported, and what it holds
//  Params:  snapshot — the held snapshot, or null
//  Returns: the lines; [] when none is held
//----------------------------------------------------------------------------------------------
function snapshotLines(snapshot: SnapshotIndex | null): string[] {
  if (snapshot === null) return []
  const exported = new Date(snapshot.data.texp_export.exp_exported_at).toLocaleString()
  const counts = `${snapshot.data.tpl_players.length} players · ${snapshot.data.tse_sessions.length} sessions`
  const lines = [`Exported ${exported}`, counts]
  return lines
}

//----------------------------------------------------------------------------------------------
//  myPlayerLines — one row per starred player still in the snapshot: name, then grade and
//  club, then one recent-form line per scoring type
//  Params:  snapshot — the held snapshot
//           myPlids  — the starred pl_plids
//  Returns: the rows, in starred order
//----------------------------------------------------------------------------------------------
function myPlayerLines(snapshot: SnapshotIndex, myPlids: number[]): { pl_plid: number; title: string; detail: string }[] {
  const rows = myPlids.flatMap(pl_plid => {
    const player = snapshot.playerByPlid.get(pl_plid)
    if (player === undefined) return []
    const club = snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''
    const form = recentForm(snapshot, pl_plid).map(row => formatRecentForm(row.se_score_type, row.score_avg, row.recent_score_avg))
    const detail = [[player.pl_grade, club].filter(Boolean).join(' · '), ...form].join('\n')
    const row = { pl_plid, title: player.pl_name, detail }
    return [row]
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  eventLines — the latest events as rows: event name, then date, club, rounds and scoring
//  Params:  snapshot — the held snapshot
//  Returns: HOME_LATEST_SESSIONS_LIMIT rows, newest first
//----------------------------------------------------------------------------------------------
function eventLines(snapshot: SnapshotIndex): { se_seid: number; title: string; detail: string }[] {
  const rows = latestEvents(snapshot, HOME_LATEST_SESSIONS_LIMIT).map(event => {
    const roundsText = event.rounds === 1 ? '1 round' : `${event.rounds} rounds`
    const detail = [formatSessionDate(event.se_date), event.cl_club, roundsText, event.se_score_type].filter(Boolean).join(' · ')
    const row = { se_seid: event.se_seid, title: event.se_event_name, detail }
    return row
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  openPlayer — opens a player's screen
//  Params:  pl_plid — the player
//----------------------------------------------------------------------------------------------
function openPlayer(pl_plid: number): void {
  router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
}

//----------------------------------------------------------------------------------------------
//  openSession — opens a session's screen
//  Params:  se_seid — the session
//----------------------------------------------------------------------------------------------
function openSession(se_seid: number): void {
  router.push({ pathname: '/session/[se_seid]', params: { se_seid: String(se_seid) } })
}

//----------------------------------------------------------------------------------------------
//  openUpdate — navigates to the Update help screen
//----------------------------------------------------------------------------------------------
function openUpdate(): void {
  router.push('/update')
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: APP_BAR_COLOR,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontFamily: APP_FONTS.regular,
    fontSize: 16
  },
  note: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#000000' },
  error: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#b91c1c' },
  version: { color: '#9ca3af', fontFamily: APP_FONTS.regular, fontSize: 12, textAlign: 'center', marginTop: 12 }
})
