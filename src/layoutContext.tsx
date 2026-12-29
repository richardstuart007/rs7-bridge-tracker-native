//==============================================================================================
//  1) DESCRIPTION
//    LayoutProvider / useLayout — whether screens use the tablet layout (a replica of the web
//    app) or the phone layout, and the Layout setting that can force one.
//
//    LayoutProvider parameters:
//      children — the app's navigator
//
//    useLayout returns:
//      isTablet         — true when screens should use the tablet layout
//      layoutSetting    — LAYOUT_AUTO, LAYOUT_TABLET or LAYOUT_PHONE
//      setLayoutSetting — changes the setting and saves it
//
//  2) NOTES
//    Auto uses the tablet layout when the screen's shorter side is at least
//    TABLET_MIN_SHORT_SIDE, so turning the device never switches layout. The setting is kept
//    in LAYOUT_FILENAME in the app's document folder (on web, localStorage under the same name),
//    the same way as My players (myPlayersContext); a failure to read it means Auto.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7a)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { write_logging } from 'rs7-shared-native/write_logging'

import { LAYOUT_AUTO, LAYOUT_FILENAME, LAYOUT_PHONE, LAYOUT_SETTINGS, LAYOUT_TABLET, TABLET_MIN_SHORT_SIDE } from '@/constants'

type LayoutContextValue = {
  isTablet: boolean
  layoutSetting: string
  setLayoutSetting: (value: string) => void
}

const LayoutContext = createContext<LayoutContextValue | null>(null)

type Props = {
  children: ReactNode
}

export function LayoutProvider(props: Props) {
  const { children } = props

  const [layoutSetting, setLayoutSettingState] = useState<string>(LAYOUT_AUTO)

  const { width, height } = useWindowDimensions()

  useEffect(() => {
    async function load() {
      const saved = await readLayoutSetting()
      setLayoutSettingState(saved)
    }
    load()
  }, [])

  //----------------------------------------------------------------------------------------------
  //  setLayoutSetting — changes the Layout setting and saves it
  //  Params:  value — LAYOUT_AUTO, LAYOUT_TABLET or LAYOUT_PHONE
  //----------------------------------------------------------------------------------------------
  function setLayoutSetting(value: string): void {
    setLayoutSettingState(value)
    writeLayoutSetting(value)
  }

  const isBigScreen = Math.min(width, height) >= TABLET_MIN_SHORT_SIDE
  const isTablet = layoutSetting === LAYOUT_TABLET || (layoutSetting !== LAYOUT_PHONE && isBigScreen)
  const value: LayoutContextValue = { isTablet, layoutSetting, setLayoutSetting }

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>
}

//----------------------------------------------------------------------------------
//  useLayout — the shared layout state
//  Returns: see the file header; throws if used outside LayoutProvider
//----------------------------------------------------------------------------------
export function useLayout(): LayoutContextValue {
  const value = useContext(LayoutContext)
  if (value === null) throw new Error('useLayout must be used inside LayoutProvider')
  return value
}

//----------------------------------------------------------------------------------
//  readLayoutSetting — the saved Layout setting
//  Returns: the setting, or LAYOUT_AUTO when none is saved or it can't be read
//----------------------------------------------------------------------------------
async function readLayoutSetting(): Promise<string> {
  try {
    const text = Platform.OS === 'web' ? localStorage.getItem(LAYOUT_FILENAME) : await readFileText()
    const parsed: unknown = text === null ? null : JSON.parse(text)
    const setting = LAYOUT_SETTINGS.find(choice => choice === parsed) ?? LAYOUT_AUTO
    return setting
  } catch (error) {
    write_logging({ lg_caller: 'layoutContext', lg_functionname: 'readLayoutSetting', lg_msg: 'Layout setting not read: ' + (error as Error).message, lg_severity: 'E' })
    return LAYOUT_AUTO
  }
}

//----------------------------------------------------------------------------------
//  readFileText — the setting file's text on a phone or tablet
//  Returns: the text, or null when there is no file
//----------------------------------------------------------------------------------
async function readFileText(): Promise<string | null> {
  const file = layoutFile()
  const text = file.exists ? await file.text() : null
  return text
}

//----------------------------------------------------------------------------------
//  writeLayoutSetting — saves the Layout setting
//  Params:  value — the setting
//----------------------------------------------------------------------------------
async function writeLayoutSetting(value: string): Promise<void> {
  try {
    const text = JSON.stringify(value)
    if (Platform.OS === 'web') localStorage.setItem(LAYOUT_FILENAME, text)
    else await layoutFile().write(text)
  } catch (error) {
    write_logging({ lg_caller: 'layoutContext', lg_functionname: 'writeLayoutSetting', lg_msg: 'Layout setting not saved: ' + (error as Error).message, lg_severity: 'E' })
  }
}

//----------------------------------------------------------------------------------
//  layoutFile — the file holding the Layout setting
//  Returns: the File (may not exist yet)
//----------------------------------------------------------------------------------
function layoutFile(): File {
  const file = new File(Paths.document, LAYOUT_FILENAME)
  return file
}
