//==============================================================================================
//  1) DESCRIPTION
//    HistoryList — a player's or a pair's sessions, newest first, in a ListBox: one ListRow per
//    session (event name; date, partner when shown, score). Tapping a row opens that session
//    with the player's pair highlighted. Shows HISTORY_PAGE_SIZE rows at first; Show more adds
//    as many again. Used by Player (History) and Partnership, so both read the same.
//
//    Parameters:
//      rows        — the sessions (playerHistory)
//      pl_plid     — the player whose pair is highlighted on the session opened
//      showPartner — true to name the partner on each row (the player's History; the
//                    Partnership screen leaves it out, as every row is the same pair)
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import { useState } from 'react'
import { router } from 'expo-router'

import ActionButton from '@/components/ActionButton'
import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'
import { HISTORY_PAGE_SIZE } from '@/constants'
import { formatScoreValue, formatSessionDate } from '@/format'
import type { HistoryRow } from '@/snapshotQueries'

type Props = {
  rows: HistoryRow[]
  pl_plid: number
  showPartner: boolean
}

export default function HistoryList(props: Props) {
  const { rows, pl_plid, showPartner } = props

  const [shownCount, setShownCount] = useState(HISTORY_PAGE_SIZE)

  const heading = `History · ${rows.length} sessions`
  const isEmpty = rows.length === 0
  const showMore = rows.length > shownCount
  const shownRows = rows.slice(0, shownCount).map(row => {
    const partnerText = showPartner && row.partner !== null ? ` · with ${row.partner.pl_name}` : ''
    const score = formatScoreValue(row.session.se_score_type, row.re_score_value)
    const listRow = {
      key: `${row.session.se_seid}_${row.re_paid}`,
      se_seid: row.session.se_seid,
      title: row.session.se_event_name,
      detail: `${formatSessionDate(row.session.se_date)}${partnerText} · ${score}`
    }
    return listRow
  })

  return (
    <ListBox heading={heading}>
      {isEmpty && <ListRow title='No sessions' detail='Nothing played in this snapshot.' />}
      {shownRows.map(row => (
        <ListRow key={row.key} title={row.title} detail={row.detail} onPress={() => openSession(row.se_seid, pl_plid)} />
      ))}
      {showMore && <ActionButton label='Show more' onPress={() => setShownCount(shownCount + HISTORY_PAGE_SIZE)} />}
    </ListBox>
  )
}

//----------------------------------------------------------------------------------------------
//  openSession — opens a session with a player's pair highlighted
//  Params:  se_seid — the session
//           pl_plid — the player
//----------------------------------------------------------------------------------------------
function openSession(se_seid: number, pl_plid: number): void {
  router.push({ pathname: '/session/[se_seid]', params: { se_seid: String(se_seid), pl_plid: String(pl_plid) } })
}
