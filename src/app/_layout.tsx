//==============================================================================================
//  1) DESCRIPTION
//    RootLayout — the app's navigator: a stack of Home (index), Player, Partnership, Session
//    and the Update help screen, inside SnapshotProvider (every screen shares the downloaded
//    results), MyPlayersProvider (every screen shares the starred players) and LayoutProvider
//    (every screen knows whether to use the tablet layout). Every screen has the same top bar:
//    AppBar, the app name in white on dark emerald green; in the test build "(test)" follows
//    the name and the bar is dark red.
//
//  2) NOTES
//    AppBar always shows the app name; the screens' own titles below are only seen as the
//    browser tab's title on web. The phone's clock / battery icons are white, to read on green.
//
//    The app's font (APP_FONTS) is bundled. Nothing is drawn until it is loaded; if loading fails
//    the app carries on with the phone's own font.
//
//    Copied from rs7-bridgequiz-native, whose question-set and quiz-result providers became
//    SnapshotProvider and MyPlayersProvider here.
//
//  3) CHANGE HISTORY
//    2026-12-23 — new: copied from rs7-bridgequiz-native
//    2026-12-24 — SnapshotProvider, MyPlayersProvider; Player, Partnership, Session, Update
//    2026-12-29 — LayoutProvider (PLAN_performance-graphs step 7a)
//==============================================================================================

import { SourceSans3_400Regular } from '@expo-google-fonts/source-sans-3/400Regular'
import { SourceSans3_700Bold } from '@expo-google-fonts/source-sans-3/700Bold'
import { SourceSans3_700Bold_Italic } from '@expo-google-fonts/source-sans-3/700Bold_Italic'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

import AppBar from '@/components/AppBar'
import { TEST_BUILD } from '@/constants'
import { LayoutProvider } from '@/layoutContext'
import { MyPlayersProvider } from '@/myPlayersContext'
import { SnapshotProvider } from '@/snapshotContext'

const APP_NAME = TEST_BUILD ? 'rs7 Bridge Tracker (test)' : 'rs7 Bridge Tracker'

const SCREEN_OPTIONS = { header: renderAppBar }

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    SourceSans3_400Regular,
    SourceSans3_700Bold,
    SourceSans3_700Bold_Italic
  })
  const isWaitingForFonts = !fontsLoaded && fontsError === null

  if (isWaitingForFonts) return null

  return (
    <SnapshotProvider>
      <MyPlayersProvider>
        <LayoutProvider>
          <StatusBar style='light' />
          <Stack screenOptions={SCREEN_OPTIONS}>
            <Stack.Screen name='index' options={{ title: APP_NAME }} />
            <Stack.Screen name='player/[pl_plid]' options={{ title: APP_NAME }} />
            <Stack.Screen name='partnership/[pl_plid1]/[pl_plid2]' options={{ title: APP_NAME }} />
            <Stack.Screen name='session/[se_seid]' options={{ title: APP_NAME }} />
            <Stack.Screen name='update' options={{ title: 'Update rs7 Bridge Tracker' }} />
          </Stack>
        </LayoutProvider>
      </MyPlayersProvider>
    </SnapshotProvider>
  )
}

//----------------------------------------------------------------------------------------------
//  renderAppBar — every screen's top bar
//  Params:  back — set by the navigator when there is a screen to go back to
//----------------------------------------------------------------------------------------------
function renderAppBar({ back }: { back?: object }) {
  const showBack = back !== undefined
  return <AppBar title={APP_NAME} showBack={showBack} />
}
