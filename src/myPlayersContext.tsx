//==============================================================================================
//  1) DESCRIPTION
//    MyPlayersProvider / useMyPlayers — the players this person has starred ("My players"),
//    kept on the phone and shared by every screen, so a star on the Player screen shows on Home
//    straight away.
//
//    MyPlayersProvider parameters:
//      children — the app's navigator
//
//    useMyPlayers returns:
//      myPlids      — the starred pl_plids, in the order they were starred
//      toggleMyPlid — stars the player, or un-stars them if already starred
//
//  2) NOTES
//    Kept in MY_PLAYERS_FILENAME in the app's document folder (on web, localStorage under the
//    same name), the way rs7-bridgequiz-native keeps its quiz results. Read once at start;
//    written after every change. Failures are logged; the list then starts empty.
//    The web app's equivalent is useMyPlayers (browser localStorage).
//
//  3) CHANGE HISTORY
//    2026-12-24 — new (plan step 8)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { write_logging } from 'rs7-shared-native/write_logging'

import { MY_PLAYERS_FILENAME } from '@/constants'

type MyPlayersContextValue = {
  myPlids: number[]
  toggleMyPlid: (pl_plid: number) => void
}

const MyPlayersContext = createContext<MyPlayersContextValue | null>(null)

type Props = {
  children: ReactNode
}

export function MyPlayersProvider(props: Props) {
  const { children } = props

  const [myPlids, setMyPlids] = useState<number[]>([])

  useEffect(() => {
    async function load() {
      const saved = await readMyPlids()
      setMyPlids(saved)
    }
    load()
  }, [])

  //----------------------------------------------------------------------------------------------
  //  toggleMyPlid — stars or un-stars a player and saves the list
  //  Params:  pl_plid — the player
  //----------------------------------------------------------------------------------------------
  function toggleMyPlid(pl_plid: number): void {
    const isStarred = myPlids.includes(pl_plid)
    const next = isStarred ? myPlids.filter(plid => plid !== pl_plid) : [...myPlids, pl_plid]
    setMyPlids(next)
    writeMyPlids(next)
  }

  const value: MyPlayersContextValue = { myPlids, toggleMyPlid }

  return <MyPlayersContext.Provider value={value}>{children}</MyPlayersContext.Provider>
}

//----------------------------------------------------------------------------------
//  useMyPlayers — the shared My players state
//  Returns: see the file header; throws if used outside MyPlayersProvider
//----------------------------------------------------------------------------------
export function useMyPlayers(): MyPlayersContextValue {
  const value = useContext(MyPlayersContext)
  if (value === null) throw new Error('useMyPlayers must be used inside MyPlayersProvider')
  return value
}

//----------------------------------------------------------------------------------
//  readMyPlids — the saved starred list
//  Returns: the pl_plids, or [] when none is saved or it can't be read
//----------------------------------------------------------------------------------
async function readMyPlids(): Promise<number[]> {
  try {
    const text = Platform.OS === 'web' ? localStorage.getItem(MY_PLAYERS_FILENAME) : await readFileText()
    if (text === null) return []
    const parsed: unknown = JSON.parse(text)
    const plids = Array.isArray(parsed) ? parsed.filter((plid): plid is number => typeof plid === 'number') : []
    return plids
  } catch (error) {
    write_logging({ lg_caller: 'myPlayersContext', lg_functionname: 'readMyPlids', lg_msg: 'My players not read: ' + (error as Error).message, lg_severity: 'E' })
    return []
  }
}

//----------------------------------------------------------------------------------
//  readFileText — the saved list file's text on a phone
//  Returns: the text, or null when there is no file
//----------------------------------------------------------------------------------
async function readFileText(): Promise<string | null> {
  const file = myPlayersFile()
  const text = file.exists ? await file.text() : null
  return text
}

//----------------------------------------------------------------------------------
//  writeMyPlids — saves the starred list
//  Params:  plids — the pl_plids
//----------------------------------------------------------------------------------
async function writeMyPlids(plids: number[]): Promise<void> {
  try {
    const text = JSON.stringify(plids)
    if (Platform.OS === 'web') localStorage.setItem(MY_PLAYERS_FILENAME, text)
    else await myPlayersFile().write(text)
  } catch (error) {
    write_logging({ lg_caller: 'myPlayersContext', lg_functionname: 'writeMyPlids', lg_msg: 'My players not saved: ' + (error as Error).message, lg_severity: 'E' })
  }
}

//----------------------------------------------------------------------------------
//  myPlayersFile — the file holding the starred list
//  Returns: the File (may not exist yet)
//----------------------------------------------------------------------------------
function myPlayersFile(): File {
  const file = new File(Paths.document, MY_PLAYERS_FILENAME)
  return file
}
