//==============================================================================================
//  1) DESCRIPTION
//    PlayerSearchBox — the tablet's "Find a player" box (web HeaderTypeahead): type at least
//    PLAYER_SEARCH_MIN_CHARS letters of a name and the matching players list under the box;
//    tapping one opens their page and clears the box.
//
//    Parameters:
//      snapshot    — the held snapshot
//      placeholder — the grey hint in the empty box
//
//  2) NOTES
//    The list sits under the box in the page (not floating over it), so nothing is hidden.
//    Matching is searchPlayers: names starting with the text first, then A–Z.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//    2026-12-30 — the box is rs7-shared-native's MyInput (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the matches load from the SQLite snapshot (useSnapshotQuery); "No player
//                 matches" only once they have arrived (PLAN_read-the-snapshot-from-the-db)
//==============================================================================================

import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { MyInput } from 'rs7-shared-native/MyInput'

import { APP_FONTS, PLAYER_SEARCH_MIN_CHARS } from '@/constants'
import { searchPlayers, type SnapshotIndex } from '@/snapshotQueries'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'
import { useSnapshotQuery } from '@/useSnapshotQuery'

type Props = {
  snapshot: SnapshotIndex
  placeholder: string
}

export default function PlayerSearchBox(props: Props) {
  const { snapshot, placeholder } = props

  const [searchText, setSearchText] = useState('')

  const searchQuery = useSnapshotQuery(held => searchPlayers(held, searchText), [searchText])

  const players = searchQuery.data ?? []
  const matches = players.map(player => ({
    pl_plid: player.pl_plid,
    text: [player.pl_name, snapshot.clubByNzb.get(player.pl_club_nzb) ?? ''].filter(Boolean).join(' · ')
  }))
  const showList = searchText.trim().length >= PLAYER_SEARCH_MIN_CHARS
  const showNoMatch = showList && searchQuery.data !== null && matches.length === 0

  return (
    <View style={styles.box}>
      <MyInput value={searchText} onChangeText={setSearchText} placeholder={placeholder} autoCorrect={false} autoCapitalize='words' />
      {showList && (
        <View style={styles.list}>
          {showNoMatch && <Text style={styles.none}>No player matches.</Text>}
          {matches.map(match => (
            <Pressable key={match.pl_plid} onPress={() => openPlayer(match.pl_plid)} style={styles.match}>
              <Text style={styles.matchText}>{match.text}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )

  //----------------------------------------------------------------------------------------------
  //  openPlayer — opens the player picked and clears the box
  //  Params:  pl_plid — the player
  //----------------------------------------------------------------------------------------------
  function openPlayer(pl_plid: number): void {
    setSearchText('')
    router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
  }
}

const styles = StyleSheet.create({
  box: { gap: 2 },
  list: { borderWidth: 1, borderColor: TABLET_COLORS.border, borderRadius: 4, backgroundColor: '#ffffff' },
  none: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.faint, padding: 8 },
  match: { paddingVertical: 6, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: TABLET_COLORS.rowBorder },
  matchText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.link }
})
