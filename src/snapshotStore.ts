//==============================================================================================
//  1) DESCRIPTION
//    snapshotStore — the snapshot held on the phone.
//
//    Exports:
//      loadStoredSnapshot     — the held snapshot, checked and loaded, or null when none is held
//      saveDownloadedSnapshot — checks a downloaded file and stores it, replacing the held copy
//
//  2) NOTES
//    One file, SNAPSHOT_FILENAME, in the app's document folder. It is written only after it
//    passes the check, so a failed or bad download leaves the held copy as it was. A held file
//    that no longer passes the check (e.g. a newer app format) is treated as none held. Nothing
//    here throws: failures are logged (write_logging) and come back as null or a readable error.
//    On web (testing on the PC) nothing is kept: the app's file storage isn't available
//    there, so a downloaded snapshot lives only in memory until the page is reloaded.
//    Copied from rs7-bridgequiz-native's questionSetStore.ts — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetStore.ts (one snapshot: no built-in set, no
//                 delete, no active id)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { write_logging } from 'rs7-shared-native/write_logging'

import { SNAPSHOT_FILENAME } from '@/constants'
import { checkSnapshot, type CheckResult } from '@/snapshotCheck'
import type { SnapshotData } from '@/types'

//----------------------------------------------------------------------------------
//  loadStoredSnapshot — the held snapshot
//  Returns: the loaded data, or null when none is held or it can't be read
//----------------------------------------------------------------------------------
export async function loadStoredSnapshot(): Promise<SnapshotData | null> {
  if (Platform.OS === 'web') return null
  try {
    const file = snapshotFile()
    if (!file.exists) return null
    const checked = checkSnapshot(await file.text())
    if (!checked.ok) {
      write_logging({ lg_caller: 'snapshotStore', lg_functionname: 'loadStoredSnapshot', lg_msg: 'Held snapshot not used: ' + checked.error, lg_severity: 'W' })
      return null
    }
    return checked.data
  } catch (error) {
    write_logging({ lg_caller: 'snapshotStore', lg_functionname: 'loadStoredSnapshot', lg_msg: 'Held snapshot not read: ' + (error as Error).message, lg_severity: 'E' })
    return null
  }
}

//----------------------------------------------------------------------------------
//  saveDownloadedSnapshot — checks a downloaded snapshot and stores it over the held copy
//  Params:  text — the file's contents
//  Returns: the loaded data, or a readable error (nothing is stored on error)
//----------------------------------------------------------------------------------
export async function saveDownloadedSnapshot(text: string): Promise<CheckResult<SnapshotData>> {
  const checked = checkSnapshot(text)
  if (!checked.ok || Platform.OS === 'web') return checked
  try {
    await snapshotFile().write(text)
    return checked
  } catch (error) {
    write_logging({ lg_caller: 'snapshotStore', lg_functionname: 'saveDownloadedSnapshot', lg_msg: 'Snapshot not saved: ' + (error as Error).message, lg_severity: 'E' })
    const result: CheckResult<SnapshotData> = { ok: false, error: 'The results could not be saved on this phone.' }
    return result
  }
}

//----------------------------------------------------------------------------------
//  snapshotFile — the file holding the snapshot
//  Returns: the File (may not exist yet)
//----------------------------------------------------------------------------------
function snapshotFile(): File {
  const file = new File(Paths.document, SNAPSHOT_FILENAME)
  return file
}
