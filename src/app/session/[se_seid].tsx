//==============================================================================================
//  1) DESCRIPTION
//    SessionScreen — one session: a box with the event name, date, club, tournament and
//    scoring, a "View on nzbridge" button, the event's rounds (tap one to switch to it), then
//    the pairs' results with their place. A pair row opens the partnership; the pair holding
//    pl_plid (when given) is highlighted.
//
//    Parameters (route):
//      se_seid — the session
//      pl_plid — optional: the player whose pair is highlighted (from a History row)
//
//  2) NOTES
//    The web app's /session/[id] (SessionPageClient), without paging: every pair is listed.
//    Switching rounds replaces this screen rather than stacking a new one, so Back returns to
//    where the session was opened from; pl_plid is kept.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import { Linking, StyleSheet, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import InfoBox from '@/components/InfoBox'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import ScreenScroll from '@/components/ScreenScroll'
import { NZB_ORIGIN } from '@/constants'
import { formatScoreValue, formatSessionDate } from '@/format'
import { useSnapshot } from '@/snapshotContext'
import { eventRounds, sessionResults } from '@/snapshotQueries'

export default function SessionScreen() {
  const params = useLocalSearchParams<{ se_seid: string; pl_plid?: string }>()
  const { snapshot } = useSnapshot()

  const se_seid = Number(params.se_seid)
  const pl_plid = params.pl_plid === undefined ? null : Number(params.pl_plid)
  const session = snapshot?.sessionBySeid.get(se_seid)
  if (snapshot === null || session === undefined) {
    return (
      <ScreenScroll>
        <InfoBox title='Session not found' lines={['This session is not in the downloaded results.']} />
      </ScreenScroll>
    )
  }

  const club = snapshot.clubByNzb.get(session.se_club_nzb) ?? ''
  const summaryText = session.se_is_summary === true ? 'Event summary' : ''
  const infoLines = [
    formatSessionDate(session.se_date),
    [club, session.se_tournament, session.se_score_type, summaryText].filter(Boolean).join(' · ')
  ]
  const nzbridgeUrl = `${NZB_ORIGIN}/results.html?run_id=${session.se_run_id}`
  const rounds = eventRounds(snapshot, se_seid)
  const showRounds = rounds.length > 1
  let roundNumber = 0
  const roundButtons = rounds.map(round => {
    const isSummary = round.se_is_summary === true
    if (!isSummary) roundNumber += 1
    const button = {
      se_seid: round.se_seid,
      label: isSummary ? 'Summary' : `Round ${roundNumber}`,
      isSelected: round.se_seid === se_seid
    }
    return button
  })
  const resultRows = sessionResults(snapshot, se_seid).map(row => {
    const resultRow = {
      re_paid: row.re_paid,
      pl_plid1: row.pl_plid1,
      pl_plid2: row.pl_plid2,
      title: `${row.place}. ${row.pl_name1} & ${row.pl_name2}`,
      detail: formatScoreValue(session.se_score_type, row.re_score_value),
      highlighted: pl_plid !== null && (row.pl_plid1 === pl_plid || row.pl_plid2 === pl_plid)
    }
    return resultRow
  })
  const resultsHeading = `Results · ${resultRows.length} pairs`

  return (
    <ScreenScroll gap={12}>
      <InfoBox title={session.se_event_name} lines={infoLines}>
        <ActionButton label='View on nzbridge' small onPress={() => openUrl(nzbridgeUrl)} />
      </InfoBox>
      {showRounds && (
        <View style={styles.rounds}>
          {roundButtons.map(button => (
            <ActionButton
              key={button.se_seid}
              label={button.label}
              small
              selected={button.isSelected}
              onPress={() => openRound(button.se_seid, pl_plid)}
            />
          ))}
        </View>
      )}
      <ListBox heading={resultsHeading}>
        {resultRows.map(row => (
          <ListRow
            key={row.re_paid}
            title={row.title}
            detail={row.detail}
            highlighted={row.highlighted}
            onPress={() => openPartnership(row.pl_plid1, row.pl_plid2)}
          />
        ))}
      </ListBox>
    </ScreenScroll>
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

//----------------------------------------------------------------------------------------------
//  openUrl — opens a web page in the phone's browser
//  Params:  url — the address
//----------------------------------------------------------------------------------------------
async function openUrl(url: string): Promise<void> {
  try {
    await Linking.openURL(url)
  } catch (error) {
    console.error('Web page could not be opened: ' + (error as Error).message)
  }
}

const styles = StyleSheet.create({
  rounds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }
})
