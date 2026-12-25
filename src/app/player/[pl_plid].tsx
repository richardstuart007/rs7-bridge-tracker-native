//==============================================================================================
//  1) DESCRIPTION
//    PlayerScreen — one player: a summary box (name with the My players star; club, grade,
//    rank; recent form per scoring type), then a History / Partners / Stats switch. History
//    lists their sessions (tap: the session, their pair highlighted); Partners lists one row
//    per partner (tap: the partnership); Stats lists their ta1 rows.
//
//    Parameters (route):
//      pl_plid — the player
//
//  2) NOTES
//    The web app's /player/[id] (PlayerPageClient), without the graph, filters or export.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import { useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'

import HistoryList from '@/components/HistoryList'
import InfoBox from '@/components/InfoBox'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import ScreenScroll from '@/components/ScreenScroll'
import SectionTabs from '@/components/SectionTabs'
import StarButton from '@/components/StarButton'
import StatsList, { type StatsLine } from '@/components/StatsList'
import { formatRecentForm, formatSessionDate, formatStatsDetail, formatStatsTitle } from '@/format'
import { useSnapshot } from '@/snapshotContext'
import { playerHistory, playerPartners, playerStats, recentForm, type SnapshotIndex } from '@/snapshotQueries'

const SECTION_HISTORY = 'History'
const SECTION_PARTNERS = 'Partners'
const SECTION_STATS = 'Stats'
const SECTIONS = [SECTION_HISTORY, SECTION_PARTNERS, SECTION_STATS] as const

export default function PlayerScreen() {
  const [section, setSection] = useState<string>(SECTION_HISTORY)

  const params = useLocalSearchParams<{ pl_plid: string }>()
  const { snapshot } = useSnapshot()

  const pl_plid = Number(params.pl_plid)
  const player = snapshot?.playerByPlid.get(pl_plid)
  if (snapshot === null || player === undefined) {
    return (
      <ScreenScroll>
        <InfoBox title='Player not found' lines={['This player is not in the downloaded results.']} />
      </ScreenScroll>
    )
  }

  const club = snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''
  const summaryLines = [
    [club, player.pl_grade, player.pl_rank].filter(Boolean).join(' · '),
    ...recentForm(snapshot, pl_plid).map(row => formatRecentForm(row.se_score_type, row.score_avg, row.recent_score_avg))
  ]
  const showHistory = section === SECTION_HISTORY
  const showPartners = section === SECTION_PARTNERS
  const showStats = section === SECTION_STATS
  const historyRows = showHistory ? playerHistory(snapshot, pl_plid, null) : []
  const partnerRows = showPartners ? partnerLines(snapshot, pl_plid) : []
  const statsLines = showStats ? playerStatsLines(snapshot, pl_plid) : []
  const partnersHeading = `Partners · ${partnerRows.length}`

  return (
    <ScreenScroll gap={12}>
      <InfoBox title={player.pl_name} lines={summaryLines} right={<StarButton pl_plid={pl_plid} />} />
      <SectionTabs choices={SECTIONS} selected={section} onSelect={setSection} />
      {showHistory && <HistoryList rows={historyRows} pl_plid={pl_plid} showPartner />}
      {showPartners && (
        <ListBox heading={partnersHeading}>
          {partnerRows.map(row => (
            <ListRow key={row.pl_plid} title={row.title} detail={row.detail} onPress={() => openPartnership(pl_plid, row.pl_plid)} />
          ))}
        </ListBox>
      )}
      {showStats && <StatsList lines={statsLines} />}
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  partnerLines — one row per partner: their name, then sessions together and the last date
//  Params:  snapshot — the held snapshot
//           pl_plid  — the player
//  Returns: the rows, most sessions first (playerPartners)
//----------------------------------------------------------------------------------------------
function partnerLines(snapshot: SnapshotIndex, pl_plid: number): { pl_plid: number; title: string; detail: string }[] {
  const rows = playerPartners(snapshot, pl_plid).map(row => {
    const sessionsText = row.sessions === 1 ? '1 session' : `${row.sessions} sessions`
    const line = {
      pl_plid: row.partner.pl_plid,
      title: row.partner.pl_name,
      detail: `${sessionsText} · last ${formatSessionDate(row.last_se_date)}`
    }
    return line
  })
  return rows
}

//----------------------------------------------------------------------------------------------
//  playerStatsLines — the player's ta1 rows as StatsList lines
//  Params:  snapshot — the held snapshot
//           pl_plid  — the player
//  Returns: the lines in playerStats order
//----------------------------------------------------------------------------------------------
function playerStatsLines(snapshot: SnapshotIndex, pl_plid: number): StatsLine[] {
  const lines = playerStats(snapshot, pl_plid).map(row => {
    const line: StatsLine = {
      key: `${row.a1_score_type}_${row.a1_period}_${row.a1_group}`,
      title: formatStatsTitle(row.a1_score_type, row.a1_period, row.a1_group),
      detail: formatStatsDetail(row.a1_score_type, row.a1_score_avg, row.a1_sessions, row.a1_avg_rank, row.a1_group_total)
    }
    return line
  })
  return lines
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
