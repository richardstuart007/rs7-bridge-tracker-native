//==============================================================================================
//  1) DESCRIPTION
//    UpdateBanner — the "New version available" banner shown at the top of the home screen when a newer
//    Android release exists. Tapping it calls onPress (opens the Update help screen).
//
//    Parameters:
//      latestVersion — the newer release version, e.g. '1.0.2'
//      onPress       — tap on the banner
//
//  3) CHANGE HISTORY
//    2026-12-20 — text in the app's own font (APP_FONTS)
//==============================================================================================

import { Pressable, StyleSheet, Text } from 'react-native'

import { APP_FONTS } from '@/constants'

type Props = {
  latestVersion: string
  onPress: () => void
}

export default function UpdateBanner(props: Props) {
  const { latestVersion, onPress } = props

  const message = `New version v${latestVersion} available — tap to update`

  return (
    <Pressable onPress={onPress} style={styles.banner}>
      <Text style={styles.text}>{message}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#1d4ed8',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  text: { color: '#ffffff', fontFamily: APP_FONTS.bold, fontSize: 15, textAlign: 'center' }
})
