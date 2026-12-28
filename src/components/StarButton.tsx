//==============================================================================================
//  1) DESCRIPTION
//    StarButton — the My players star for one player: ★ when starred, ☆ when not; a tap stars
//    or un-stars them (useMyPlayers). The web app's MyPlayerStar.
//
//    Parameters:
//      pl_plid   — the player
//      small     — optional; true for a small star (a tablet table's Mine column)
//      showLabel — optional; true adds "In My players" / "Add to My players" after it (web
//                  MyPlayerStar showLabel, on the tablet's player page)
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//    2026-12-29 — small and showLabel (PLAN_performance-graphs step 7b)
//==============================================================================================

import { Pressable, StyleSheet, Text } from 'react-native'

import { useMyPlayers } from '@/myPlayersContext'

const STAR_ON = '★'
const STAR_OFF = '☆'
const STAR_COLOR = '#d97706'

type Props = {
  pl_plid: number
  small?: boolean
  showLabel?: boolean
}

export default function StarButton(props: Props) {
  const { pl_plid, small = false, showLabel = false } = props
  const { myPlids, toggleMyPlid } = useMyPlayers()

  const isStarred = myPlids.includes(pl_plid)
  const star = isStarred ? STAR_ON : STAR_OFF
  const label = isStarred ? 'Remove from My players' : 'Add to My players'
  const labelText = isStarred ? 'In My players' : 'Add to My players'
  const starStyle = small ? [styles.star, styles.small] : styles.star

  return (
    <Pressable onPress={() => toggleMyPlid(pl_plid)} accessibilityRole='button' accessibilityLabel={label} hitSlop={8} style={styles.button}>
      <Text style={starStyle}>{star}</Text>
      {showLabel && <Text style={styles.label}>{labelText}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  star: { fontSize: 28, lineHeight: 32, color: STAR_COLOR },
  small: { fontSize: 18, lineHeight: 22 },
  label: { fontSize: 12, color: STAR_COLOR }
})
