//==============================================================================================
//  1) DESCRIPTION
//    StarButton — the My players star for one player: ★ when starred, ☆ when not; a tap stars
//    or un-stars them (useMyPlayers). The web app's MyPlayerStar.
//
//    Parameters:
//      pl_plid — the player
//
//  3) CHANGE HISTORY
//    2026-12-24 — new
//==============================================================================================

import { Pressable, StyleSheet, Text } from 'react-native'

import { useMyPlayers } from '@/myPlayersContext'

const STAR_ON = '★'
const STAR_OFF = '☆'
const STAR_COLOR = '#d97706'

type Props = {
  pl_plid: number
}

export default function StarButton(props: Props) {
  const { pl_plid } = props
  const { myPlids, toggleMyPlid } = useMyPlayers()

  const isStarred = myPlids.includes(pl_plid)
  const star = isStarred ? STAR_ON : STAR_OFF
  const label = isStarred ? 'Remove from My players' : 'Add to My players'

  return (
    <Pressable onPress={() => toggleMyPlid(pl_plid)} accessibilityRole='button' accessibilityLabel={label} hitSlop={8}>
      <Text style={styles.star}>{star}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  star: { fontSize: 28, lineHeight: 32, color: STAR_COLOR }
})
