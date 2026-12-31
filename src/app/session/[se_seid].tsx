//==============================================================================================
//  1) DESCRIPTION
//    SessionScreen — one session: a box with the event name, date, club, tournament and
//    scoring, the event's rounds (tap one to switch to it), then
//    the pairs' results with their place. A pair row opens the partnership; the pair holding
//    pl_plid (when given) is highlighted.
//    Tablet: as the web's session page — the tablet header, a box with the event name, date,
//    club, "Tournament type: X" and scoring, "Rounds in this event: 1 · 2 · Summary" (the
//    current one bold), then the results table (SessionResultsTable) in pages.
//
//    Parameters (route):
//      se_seid — the session
//      pl_plid — optional: the player whose pair is highlighted (from a History row)
//
//  2) NOTES
//    The web app's /session/[id] (SessionPageClient). Phone: without paging, every pair is
//    listed.
//    Switching rounds replaces this screen rather than stacking a new one, so Back returns to
//    where the session was opened from; pl_plid is kept.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-28 — "View on nzbridge" button removed
//    2026-12-29 — tablet layout as the web's session page (PLAN_performance-graphs step 7d)
//    2026-12-30 — rs7-shared-native's components: the round buttons are MyTab pills, the
//                 highlighted pair a MyListRow in HIGHLIGHT_COLOR
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the session, its rounds and results load from the SQLite snapshot
//                 (useSnapshotQuery), with "Loading…" until they arrive
//                 (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — tablet: taps work first time with the keyboard open (SCROLL_KEYBOARD_TAPS)
//                 (PLAN_use-the-new-shared-components)
//==============================================================================================

import { Fragment } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'
import MyScreenScroll from 'rs7-shared-native/MyScreenScroll'
import { MyTab } from 'rs7-shared-native/MyTab'

import InfoBox from '@/components/InfoBox'
import LinkText from '@/components/LinkText'
import Panel from '@/components/Panel'
import SessionResultsTable from '@/components/SessionResultsTable'
import TabletHeader from '@/components/TabletHeader'
import { APP_FONTS, BUTTON_COLOR, HIGHLIGHT_COLOR, SCROLL_KEYBOARD_TAPS } from '@/constants'
import { formatScoreValue, formatSessionDate } from '@/format'
import { useLayout } from '@/layoutContext'
import { useSnapshot } from '@/snapshotContext'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'
import { eventRounds, sessionBySeid, sessionResults } from '@/snapshotQueries'
import { useSnapshotQuery } from '@/useSnapshotQuery'

export default function SessionScreen() {
  const params = useLocalSearchParams<{ se_seid: string; pl_plid?: string }>()
  const { snapshot } = useSnapshot()
  const { isTablet } = useLayout()

  const se_seid = Number(params.se_seid)
  const pl_plid = params.pl_plid === undefined ? null : Number(params.pl_plid)
  const sessionQuery = useSnapshotQuery(held => sessionBySeid(held, se_seid), [se_seid])
  const roundsQuery = useSnapshotQuery(held => eventRounds(held, se_seid), [se_seid])
  const resultsQuery = useSnapshotQuery(held => sessionResults(held, se_seid), [se_seid])

  const session = sessionQuery.data
  if (sessionQuery.loading) {
    return (
      <MyScreenScroll>
        <InfoBox title='Loading…' />
      </MyScreenScroll>
    )
  }
  if (snapshot === null || session === null) {
    return (
      <MyScreenScroll>
        <InfoBox title='Session not found' lines={['This session is not in the downloaded results.']} />
      </MyScreenScroll>
    )
  }

  const club = snapshot.clubByNzb.get(session.se_club_nzb) ?? ''
  const summaryText = session.se_is_summary === true ? 'Event summary' : ''
  const infoLines = [
    formatSessionDate(session.se_date),
    [club, session.se_tournament, session.se_score_type, summaryText].filter(Boolean).join(' · ')
  ]
  const rounds = roundsQuery.data ?? []
  const showRounds = rounds.length > 1
  let roundNumber = 0
  const roundButtons = rounds.map(round => {
    const isSummary = round.se_is_summary === true
    if (!isSummary) roundNumber += 1
    const button = {
      se_seid: round.se_seid,
      label: isSummary ? 'Summary' : `Round ${roundNumber}`,
      shortLabel: isSummary ? 'Summary' : String(roundNumber),
      isSelected: round.se_seid === se_seid
    }
    return button
  })
  const results = resultsQuery.data ?? []
  const isResultsLoading = resultsQuery.data === null
  const showResults = !isResultsLoading
  const resultRows = results.map(row => {
    const highlighted = pl_plid !== null && (row.pl_plid1 === pl_plid || row.pl_plid2 === pl_plid)
    const resultRow = {
      re_paid: row.re_paid,
      pl_plid1: row.pl_plid1,
      pl_plid2: row.pl_plid2,
      title: `${row.place}. ${row.pl_name1} & ${row.pl_name2}`,
      detail: formatScoreValue(session.se_score_type, row.re_score_value),
      backgroundColor: highlighted ? HIGHLIGHT_COLOR : undefined
    }
    return resultRow
  })
  const resultsHeading = `Results · ${resultRows.length} pairs`

  //
  //  Tablet: the web's session page; each round a link, the current one bold
  //
  const tournamentText = session.se_tournament ? `Tournament type: ${session.se_tournament}` : ''
  const detailTexts = [formatSessionDate(session.se_date), club, tournamentText, session.se_score_type, summaryText]
    .filter(Boolean)
    .map(line => (
      <Text key={line} style={styles.line}>
        {line}
      </Text>
    ))
  const roundLinks = roundButtons.map((button, index) => {
    const separator = index > 0 ? <Text style={styles.line}> · </Text> : null
    const link = button.isSelected ? (
      <Text style={styles.currentRound}>{button.shortLabel}</Text>
    ) : (
      <LinkText label={button.shortLabel} onPress={() => openRound(button.se_seid, pl_plid)} />
    )
    const entry = (
      <Fragment key={button.se_seid}>
        {separator}
        {link}
      </Fragment>
    )
    return entry
  })

  if (isTablet) {
    return (
      <MyScreenScroll gap={12} keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}>
        <TabletHeader snapshot={snapshot} />
        <Panel heading={session.se_event_name}>
          {detailTexts}
          {showRounds && (
            <View style={styles.roundLinks}>
              <Text style={styles.line}>Rounds in this event: </Text>
              {roundLinks}
            </View>
          )}
        </Panel>
        {isResultsLoading && <InfoBox title='Loading…' />}
        {showResults && <SessionResultsTable rows={results} se_score_type={session.se_score_type} pl_plid={pl_plid} />}
      </MyScreenScroll>
    )
  }

  return (
    <MyScreenScroll gap={12}>
      <InfoBox title={session.se_event_name} lines={infoLines} />
      {showRounds && (
        <View style={styles.rounds}>
          {roundButtons.map(button => (
            <MyTab
              key={button.se_seid}
              variant='pill'
              active={button.isSelected}
              activeColor={BUTTON_COLOR}
              onPress={() => openRound(button.se_seid, pl_plid)}
            >
              {button.label}
            </MyTab>
          ))}
        </View>
      )}
      <MyListBox heading={resultsHeading}>
        {isResultsLoading && <MyListRow title='Loading…' detail='Reading the downloaded results.' />}
        {resultRows.map(row => (
          <MyListRow
            key={row.re_paid}
            title={row.title}
            detail={row.detail}
            backgroundColor={row.backgroundColor}
            onPress={() => openPartnership(row.pl_plid1, row.pl_plid2)}
          />
        ))}
      </MyListBox>
    </MyScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  openRound — switches to another round of the same event, keeping the highlighted player
//  Params:  se_seid — the round's session
//           pl_plid — the highlighted player, or null
//----------------------------------------------------------------------------------------------
function openRound(se_seid: number, pl_plid: number | null): void {
  const params = pl_plid === null ? { se_seid: String(se_seid) } : { se_seid: String(se_seid), pl_plid: String(pl_plid) }
  router.replace({ pathname: '/session/[se_seid]', params })
}

//----------------------------------------------------------------------------------------------
//  openPartnership — opens a pair's partnership screen
//  Params:  pl_plid1, pl_plid2 — the pair's players
//----------------------------------------------------------------------------------------------
function openPartnership(pl_plid1: number, pl_plid2: number): void {
  router.push({
    pathname: '/partnership/[pl_plid1]/[pl_plid2]',
    params: { pl_plid1: String(pl_plid1), pl_plid2: String(pl_plid2) }
  })
}

const styles = StyleSheet.create({
  rounds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roundLinks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 6 },
  line: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.body },
  currentRound: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.text }
})
