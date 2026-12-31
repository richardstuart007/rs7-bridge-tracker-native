//==============================================================================================
//  1) DESCRIPTION
//    HomeScreen — the app's home screen, in three tabs (once a snapshot is held): Home — the
//    snapshot box ("Results up to", when it was exported, the Download button), a player
//    search, My players (starred, with recent form) and the latest events; Players — every
//    player with filters (PlayersTab); Rankings — players and partnerships (RankingsTab). With
//    no snapshot held yet it shows only the box, saying to tap Download. Below, the installed
//    app version and the Layout setting (Auto / Tablet / Phone); on Android, an update banner
//    at the top when a newer release exists.
//    In the tablet layout it is a replica of the web's home page: "Results up to", four tabs
//    (Home / Players / Sessions / Rankings), and Home is HomePanels (Find a player, My players
//    beside Latest sessions) with the snapshot box under them.
//
//  2) NOTES
//    The newer-release check runs once when the screen first mounts (Android GitHub APK only,
//    never in the test build); any failure simply means no banner. Copied from
//    rs7-bridgequiz-native's home screen.
//    The web app's equivalent is HomePageClient. The Sessions tab is tablet only.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — Home / Players / Rankings tabs (PLAN_web-parity)
//    2026-12-29 — tablet layout (web home page, Sessions tab) and the Layout setting in the
//                 footer (PLAN_performance-graphs steps 7a, 7d)
//    2026-12-30 — rs7-shared-native's components (MyButton, MyInput, MyListBox, MyListRow,
//                 MyScreenScroll, MyUpdateBanner) and appVersion
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the lists load from the SQLite snapshot (useSnapshotQuery), Latest events
//                 shows "Loading…" until they arrive; the box's counts come from the snapshot
//                 (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — taps work first time with the keyboard open (SCROLL_KEYBOARD_TAPS)
//                 (PLAN_use-the-new-shared-components)
//==============================================================================================

import { useEffect, useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { appVersion, isNewerVersion, latestReleaseVersion } from 'rs7-shared-native/appVersion'
import { MyButton } from 'rs7-shared-native/MyButton'
import { MyInput } from 'rs7-shared-native/MyInput'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import MyScreenScroll from 'rs7-shared-native/MyScreenScroll'
import MyUpdateBanner from 'rs7-shared-native/MyUpdateBanner'

import ChoiceChips from '@/components/ChoiceChips'
import HomePanels from '@/components/HomePanels'
import InfoBox from '@/components/InfoBox'
import PlayersTab from '@/components/PlayersTab'
import RankingsTab from '@/components/RankingsTab'
import SectionTabs from '@/components/SectionTabs'
import SessionsTab from '@/components/SessionsTab'
import { ResultsUpTo } from '@/components/TabletHeader'
import {
  APP_FONTS,
  GITHUB_LATEST_RELEASE_URL,
  HOME_LATEST_SESSIONS_LIMIT,
  LAYOUT_SETTINGS,
  PLAYER_SEARCH_MIN_CHARS,
  SCROLL_KEYBOARD_TAPS,
  TEST_BUILD
} from '@/constants'
import { formatRecentForm, formatSessionDate } from '@/format'
import { useLayout } from '@/layoutContext'
import { useMyPlayers } from '@/myPlayersContext'
import { useSnapshot } from '@/snapshotContext'
import { latestEvents, playerByPlid, recentForm, searchPlayers, type SnapshotIndex } from '@/snapshotQueries'
import type { table_Players } from '@/types'
import { useSnapshotQuery } from '@/useSnapshotQuery'

const TAB_HOME = 'Home'
const TAB_PLAYERS = 'Players'
const TAB_SESSIONS = 'Sessions'
const TAB_RANKINGS = 'Rankings'
const TABS_PHONE = [TAB_HOME, TAB_PLAYERS, TAB_RANKINGS] as const
const TABS_TABLET = [TAB_HOME, TAB_PLAYERS, TAB_SESSIONS, TAB_RANKINGS] as const
const LAYOUT_CHOICES = LAYOUT_SETTINGS.map(value => ({ value, label: value }))

export default function HomeScreen() {
  const [latestVersion, setLatestVersion] = useState<string | null>(null)
  const [searchText, setSearchText] = useState('')
  const [tab, setTab] = useState<string>(TAB_HOME)

  const { snapshot, status, downloadError, downloadSnapshot } = useSnapshot()
  const { myPlids } = useMyPlayers()
  const { isTablet, layoutSetting, setLayoutSetting } = useLayout()

  useEffect(() => {
    async function checkForUpdate() {
      if (Platform.OS !== 'android' || TEST_BUILD) return
      const version = await latestReleaseVersion(GITHUB_LATEST_RELEASE_URL)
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
  const tabs = isTablet ? TABS_TABLET : TABS_PHONE
  //
  //  Without a snapshot only the Home tab's box shows; the Sessions tab, left open when the
  //  layout changes to phone, falls back to Home
  //
  const shownTab = tabs.some(choice => choice === tab) ? tab : TAB_HOME
  const isHome = !hasSnapshot || shownTab === TAB_HOME
  const showPhoneHome = isHome && !isTablet
  const showTabletHome = isHome && isTablet
  const showHomeLists = hasSnapshot && showPhoneHome
  const showPlayersTab = hasSnapshot && shownTab === TAB_PLAYERS
  const showSessionsTab = hasSnapshot && shownTab === TAB_SESSIONS
  const showRankingsTab = hasSnapshot && shownTab === TAB_RANKINGS
  const searchQuery = useSnapshotQuery(held => phoneSearch(held, searchText, showPhoneHome), [searchText, showPhoneHome])
  const myPlayersQuery = useSnapshotQuery(held => myPlayerLines(held, myPlids, showPhoneHome), [myPlids, showPhoneHome])
  const eventsQuery = useSnapshotQuery(held => eventLines(held, showPhoneHome), [showPhoneHome])
  const searchRows = searchQuery.data ?? []
  const showSearchRows = searchText.trim().length >= PLAYER_SEARCH_MIN_CHARS
  const showNoMatch = showSearchRows && searchQuery.data !== null && searchRows.length === 0
  const myPlayerRows = myPlayersQuery.data ?? []
  const showMyPlayers = showPhoneHome && myPlayerRows.length > 0
  const eventRows = eventsQuery.data ?? []
  const showEventsLoading = eventsQuery.data === null
  const resultsUpTo = isTablet && snapshot !== null ? <ResultsUpTo snapshot={snapshot} /> : null
  const homePanels = showTabletHome && snapshot !== null ? <HomePanels snapshot={snapshot} /> : null
  const playersTab = showPlayersTab && snapshot !== null ? <PlayersTab snapshot={snapshot} /> : null
  const sessionsTab = showSessionsTab && snapshot !== null ? <SessionsTab snapshot={snapshot} /> : null
  const rankingsTab = showRankingsTab && snapshot !== null ? <RankingsTab snapshot={snapshot} /> : null
  const snapshotBox = (
    <InfoBox title={boxTitle} lines={boxLines}>
      <MyButton onPress={downloadSnapshot} disabled={isBusy}>
        {downloadLabel}
      </MyButton>
      {showDownloadError && <Text style={styles.error}>{downloadErrorText}</Text>}
    </InfoBox>
  )

  return (
    <MyScreenScroll gap={12} keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}>
      {showUpdateBanner && <MyUpdateBanner latestVersion={bannerVersion} onPress={openUpdate} />}
      {resultsUpTo}
      {hasSnapshot && <SectionTabs choices={tabs} selected={shownTab} onSelect={setTab} />}
      {showPhoneHome && snapshotBox}
      {homePanels}
      {showTabletHome && snapshotBox}
      {playersTab}
      {sessionsTab}
      {rankingsTab}
      {showHomeLists && (
        <MyListBox heading='Find a player'>
          <MyInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder='Type part of a name'
            autoCorrect={false}
            autoCapitalize='words'
          />
          {showNoMatch && <Text style={styles.note}>No player matches.</Text>}
          {searchRows.map(player => (
            <MyListRow key={player.pl_plid} title={player.pl_name} detail={player.pl_grade} onPress={() => openPlayer(player.pl_plid)} />
          ))}
        </MyListBox>
      )}
      {showMyPlayers && (
        <MyListBox heading='My players'>
          {myPlayerRows.map(row => (
            <MyListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPlayer(row.pl_plid)} />
          ))}
        </MyListBox>
      )}
      {showHomeLists && (
        <MyListBox heading='Latest events'>
          {showEventsLoading && <MyListRow title='Loading…' detail='Reading the downloaded results.' />}
          {eventRows.map(row => (
            <MyListRow key={row.se_seid} title={row.title} detail={row.detail} onPress={() => openSession(row.se_seid)} />
          ))}
        </MyListBox>
      )}
      <Text style={styles.version}>{versionText}</Text>
      <View style={styles.layoutSetting}>
        <ChoiceChips label='Layout' choices={LAYOUT_CHOICES} selected={layoutSetting} onSelect={setLayoutSetting} />
      </View>
    </MyScreenScroll>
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
  const counts = `${snapshot.pl_count} players · ${snapshot.se_count} sessions`
  const lines = [`Exported ${exported}`, counts]
  return lines
}

//----------------------------------------------------------------------------------------------
//  phoneSearch — the phone Home's player search
//  Params:  snapshot — the held snapshot
//           text     — what was typed
//           isShown  — false when the phone Home isn't showing (nothing is read)
//  Returns: the matching players (searchPlayers)
//----------------------------------------------------------------------------------------------
async function phoneSearch(snapshot: SnapshotIndex, text: string, isShown: boolean): Promise<table_Players[]> {
  if (!isShown) return []
  const players = await searchPlayers(snapshot, text)
  return players
}

//----------------------------------------------------------------------------------------------
//  myPlayerLines — one row per starred player still in the snapshot: name, then grade and
//  club, then one recent-form line per scoring type
//  Params:  snapshot — the held snapshot
//           myPlids  — the starred pl_plids
//           isShown  — false when the phone Home isn't showing (nothing is read)
//  Returns: the rows, in starred order
//----------------------------------------------------------------------------------------------
async function myPlayerLines(
  snapshot: SnapshotIndex,
  myPlids: number[],
  isShown: boolean
): Promise<{ pl_plid: number; title: string; detail: string }[]> {
  const rows: { pl_plid: number; title: string; detail: string }[] = []
  if (!isShown) return rows
  for (const pl_plid of myPlids) {
    const player = await playerByPlid(snapshot, pl_plid)
    if (player === null) continue
    const club = snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''
    const formRows = await recentForm(snapshot, pl_plid)
    const form = formRows.map(row => formatRecentForm(row.se_score_type, row.score_avg, row.recent_score_avg))
    const detail = [[player.pl_grade, club].filter(Boolean).join(' · '), ...form].join('\n')
    rows.push({ pl_plid, title: player.pl_name, detail })
  }
  return rows
}

//----------------------------------------------------------------------------------------------
//  eventLines — the latest events as rows: event name, then date, club, rounds and scoring
//  Params:  snapshot — the held snapshot
//           isShown  — false when the phone Home isn't showing (nothing is read)
//  Returns: HOME_LATEST_SESSIONS_LIMIT rows, newest first
//----------------------------------------------------------------------------------------------
async function eventLines(snapshot: SnapshotIndex, isShown: boolean): Promise<{ se_seid: number; title: string; detail: string }[]> {
  if (!isShown) return []
  const events = await latestEvents(snapshot, HOME_LATEST_SESSIONS_LIMIT)
  const rows = events.map(event => {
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
  note: { fontFamily: APP_FONTS.regular, fontSize: 14, color: '#000000' },
  error: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#b91c1c' },
  version: { color: '#9ca3af', fontFamily: APP_FONTS.regular, fontSize: 12, textAlign: 'center', marginTop: 12 },
  layoutSetting: { alignItems: 'center' }
})
