//==============================================================================================
//  1) DESCRIPTION
//    StatsList — precomputed stats in a ListBox, one ListRow per row: 'MP · All time · Group A'
//    over '52.10% · 34 sessions · rank 12 of 300'. Used by Player (ta1) and Partnership (ta2);
//    each screen turns its own rows into StatsLine with formatStatsTitle / formatStatsDetail.
//
//    Parameters:
//      lines — the rows to show, in order
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import ListBox from '@/components/ListBox'
import ListRow from '@/components/ListRow'

export type StatsLine = {
  key: string
  title: string
  detail: string
}

type Props = {
  lines: StatsLine[]
}

export default function StatsList(props: Props) {
  const { lines } = props

  const isEmpty = lines.length === 0

  return (
    <ListBox heading='Stats'>
      {isEmpty && <ListRow title='No stats' detail='No stats in this snapshot.' />}
      {lines.map(line => (
        <ListRow key={line.key} title={line.title} detail={line.detail} />
      ))}
    </ListBox>
  )
}
