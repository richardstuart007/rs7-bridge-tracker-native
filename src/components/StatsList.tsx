//==============================================================================================
//  1) DESCRIPTION
//    StatsList — precomputed stats in a MyListBox, one MyListRow per row: 'MP · All time · Group A'
//    over '52.10% · 34 sessions · rank 12 of 300'. Used by Player (ta1) and Partnership (ta2);
//    each screen turns its own rows into StatsLine with formatStatsTitle / formatStatsDetail.
//
//    Parameters:
//      lines    — the rows to show, in order
//      children — optional content above the rows (Player: points and the scoring choice)
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-26 — children above the rows (PLAN_web-parity)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import type { ReactNode } from 'react'

import MyListBox from 'rs7-shared-native/MyListBox'
import MyListRow from 'rs7-shared-native/MyListRow'

export type StatsLine = {
  key: string
  title: string
  detail: string
}

type Props = {
  lines: StatsLine[]
  children?: ReactNode
}

export default function StatsList(props: Props) {
  const { lines, children } = props

  const isEmpty = lines.length === 0

  return (
    <MyListBox heading='Stats'>
      {children}
      {isEmpty && <MyListRow title='No stats' detail='No stats in this snapshot.' />}
      {lines.map(line => (
        <MyListRow key={line.key} title={line.title} detail={line.detail} />
      ))}
    </MyListBox>
  )
}
