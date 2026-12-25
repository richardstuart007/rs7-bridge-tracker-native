//==============================================================================================
//  1) DESCRIPTION
//    UpdateScreen — "Update rs7 Bridge Tracker": a Download update button (opens the fixed GitHub
//    download of the newest APK in the browser) above plain-language steps for installing an
//    update on Android, including the "unknown apps", Play Protect and Samsung Auto Blocker
//    prompts.
//
//  2) NOTES
//    Opened from the update banner on the home screen.
//
//  3) CHANGE HISTORY
//    2026-12-20 — page is ScreenScroll (room for the phone's navigation bar)
//    2026-12-20 — text in the app's own font (APP_FONTS)
//    2026-12-24 — copied into rs7-bridge-tracker-native (names changed)
//==============================================================================================

import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'

import ScreenScroll from '@/components/ScreenScroll'
import { ANDROID_APK_URL, APP_FONTS } from '@/constants'

const UPDATE_STEPS = [
  'Tap Download update. Your browser downloads the new version.',
  'If it warns the file may be harmful, tap Download anyway.',
  'Open the download (tap the notification, or My Files › Downloads › rs7BridgeTracker.apk).',
  'Tap Update. If asked, allow your browser to install apps: Settings → Allow from this source, then go back and tap Update again.',
  'If Play Protect warns you, tap More details → Install anyway.',
  'If a Samsung phone says Auto Blocker blocked it: Settings → Security and privacy → Auto Blocker → Off, then try again (you can turn it back on afterwards).'
]

export default function UpdateScreen() {
  const steps = UPDATE_STEPS.map((text, index) => ({ key: String(index), label: `${index + 1}.`, text }))

  return (
    <ScreenScroll gap={12}>
      <Pressable onPress={openDownload} style={styles.downloadButton}>
        <Text style={styles.downloadText}>Download update</Text>
      </Pressable>
      <Text style={styles.heading}>How to update</Text>
      {steps.map(step => (
        <View key={step.key} style={styles.step}>
          <Text style={styles.stepNumber}>{step.label}</Text>
          <Text style={styles.stepText}>{step.text}</Text>
        </View>
      ))}
    </ScreenScroll>
  )
}

//----------------------------------------------------------------------------------------------
//  openDownload — opens the newest APK download in the phone's browser
//----------------------------------------------------------------------------------------------
async function openDownload(): Promise<void> {
  try {
    await Linking.openURL(ANDROID_APK_URL)
  } catch (error) {
    console.error('Update download could not be opened: ' + (error as Error).message)
  }
}

const styles = StyleSheet.create({
  downloadButton: { backgroundColor: '#1d4ed8', borderRadius: 8, paddingVertical: 16, alignItems: 'center' },
  downloadText: { color: '#ffffff', fontFamily: APP_FONTS.bold, fontSize: 18 },
  heading: { fontFamily: APP_FONTS.bold, fontSize: 17, marginTop: 8 },
  step: { flexDirection: 'row', gap: 8 },
  stepNumber: { fontFamily: APP_FONTS.bold, fontSize: 15, width: 22 },
  stepText: { flex: 1, fontFamily: APP_FONTS.regular, fontSize: 15, lineHeight: 21 }
})
