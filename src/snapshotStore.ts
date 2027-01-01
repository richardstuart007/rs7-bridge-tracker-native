//==============================================================================================
//  1) DESCRIPTION
//    snapshotStore — the snapshot held on the phone: one SQLite file, attached to the app's own
//    database (db_attach) under SNAPSHOT_DB_ALIAS, so every query can name its tables as they
//    are (tpl_players, tre_results, ...).
//
//    Exports:
//      attachStoredSnapshot   — attaches and checks the held file at start
//      saveDownloadedSnapshot — downloads a new file, checks it and puts it in place of the
//                               held one
//      SNAPSHOT_WEB_ERROR     — the message shown in the browser, where no snapshot can be held
//
//  2) NOTES
//    The held file is SNAPSHOT_DB_FILENAME in the app's document folder. A download goes to
//    SNAPSHOT_DB_NEW_FILENAME, is attached under SNAPSHOT_DB_NEW_ALIAS and checked
//    (checkSnapshotDb); only then is the held file detached, replaced and attached again. A
//    failed download or check leaves the held copy as it was; so does a failed detach of the
//    held file (rs7-shared-native: never replace a file it could not detach).
//    The held file is attached only when it exists: attaching a missing file would leave an
//    empty file at that path. A held file that fails the check (an empty or older file) counts
//    as none held: it is detached and deleted.
//    The JSON snapshot of earlier versions (SNAPSHOT_JSON_OLD_FILENAME) is deleted at start.
//    Never attached or detached inside a transaction; nothing here writes to the attached
//    tables. Nothing here throws: failures are logged (write_logging) and come back as null or
//    a readable error.
//    On web (testing on the PC) nothing is held: expo-sqlite needs extra setup there (agreed
//    2026-12-30 that browser testing stops).
//    Copied from rs7-bridgequiz-native's questionSetStore.ts — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetStore.ts (one snapshot: no built-in set, no
//                 delete, no active id)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the snapshot is a SQLite file: loadStoredSnapshot became attachStoredSnapshot;
//                 saveDownloadedSnapshot downloads, checks and swaps the file itself; the old
//                 JSON file is deleted (PLAN_read-the-snapshot-from-the-db)
//    2027-01-01 — saveDownloadedSnapshot waits for the new file to be moved into place before
//                 attaching it; a failed move is now caught and logged
//                 (PLAN_await-snapshot-move)
//==============================================================================================

import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import { db_attach } from 'rs7-shared-native/db_attach'
import { db_detach } from 'rs7-shared-native/db_detach'
import { write_logging } from 'rs7-shared-native/write_logging'

import {
  SNAPSHOT_DB_ALIAS,
  SNAPSHOT_DB_FILENAME,
  SNAPSHOT_DB_NEW_ALIAS,
  SNAPSHOT_DB_NEW_FILENAME,
  SNAPSHOT_JSON_OLD_FILENAME
} from '@/constants'
import { checkSnapshotDb, type CheckResult } from '@/snapshotCheck'
import { downloadSnapshotDb } from '@/snapshotRemote'
import type { table_Export } from '@/types'

const CALLER = 'snapshotStore'

export const SNAPSHOT_WEB_ERROR = "Results can't be shown in the browser: use the app on a phone or tablet."

//----------------------------------------------------------------------------------
//  attachStoredSnapshot — attaches the held file and checks it
//  Returns: its texp_export row, or null when none is held or it can't be used
//----------------------------------------------------------------------------------
export async function attachStoredSnapshot(): Promise<table_Export | null> {
  if (Platform.OS === 'web') return null
  try {
    deleteFile(new File(Paths.document, SNAPSHOT_JSON_OLD_FILENAME))
    const held = heldFile()
    if (!held.exists) return null
    const attached = await db_attach({ path: held.uri, alias: SNAPSHOT_DB_ALIAS, caller: CALLER })
    const checked = attached.ok ? await checkSnapshotDb(SNAPSHOT_DB_ALIAS) : null
    if (checked !== null && checked.ok) return checked.data
    //
    //  Not usable (not attached, or failed the check): treated as none held
    //
    const reason = checked === null ? (attached.error ?? 'not attached') : checked.error
    write_logging({ lg_caller: CALLER, lg_functionname: 'attachStoredSnapshot', lg_msg: 'Held snapshot not used: ' + reason, lg_severity: 'W' })
    const detached = await db_detach({ alias: SNAPSHOT_DB_ALIAS, caller: CALLER })
    if (detached.ok) deleteFile(held)
    return null
  } catch (error) {
    write_logging({ lg_caller: CALLER, lg_functionname: 'attachStoredSnapshot', lg_msg: 'Held snapshot not attached: ' + (error as Error).message, lg_severity: 'E' })
    return null
  }
}

//----------------------------------------------------------------------------------
//  saveDownloadedSnapshot — downloads the snapshot, checks it and puts it in place of the
//  held copy, attached under SNAPSHOT_DB_ALIAS
//  Returns: the new file's texp_export row, or a readable error (the held copy is then kept,
//           unless the error says otherwise)
//----------------------------------------------------------------------------------
export async function saveDownloadedSnapshot(): Promise<CheckResult<table_Export>> {
  if (Platform.OS === 'web') {
    const result: CheckResult<table_Export> = { ok: false, error: SNAPSHOT_WEB_ERROR }
    return result
  }
  const newFile = new File(Paths.document, SNAPSHOT_DB_NEW_FILENAME)
  try {
    const downloaded = await downloadSnapshotDb(newFile)
    if (!downloaded.ok) {
      deleteFile(newFile)
      return downloaded
    }
    const checked = await checkNewFile(newFile)
    if (!checked.ok) {
      deleteFile(newFile)
      return checked
    }
    //
    //  Checked: detach the held copy, move the new file over it and attach it
    //
    const detached = await db_detach({ alias: SNAPSHOT_DB_ALIAS, caller: CALLER })
    if (!detached.ok) {
      deleteFile(newFile)
      const result: CheckResult<table_Export> = { ok: false, error: 'The results could not be replaced. Try again.' }
      return result
    }
    const held = heldFile()
    deleteFile(held)
    await newFile.move(held)
    const attached = await db_attach({ path: held.uri, alias: SNAPSHOT_DB_ALIAS, caller: CALLER })
    const result: CheckResult<table_Export> = attached.ok
      ? checked
      : { ok: false, error: 'The new results could not be opened. Close and reopen the app.' }
    return result
  } catch (error) {
    write_logging({ lg_caller: CALLER, lg_functionname: 'saveDownloadedSnapshot', lg_msg: 'Snapshot not saved: ' + (error as Error).message, lg_severity: 'E' })
    const result: CheckResult<table_Export> = { ok: false, error: 'The results could not be saved on this phone.' }
    return result
  }
}

//----------------------------------------------------------------------------------
//  checkNewFile — attaches a downloaded file under SNAPSHOT_DB_NEW_ALIAS, checks it and
//  detaches it again
//  Params:  newFile — the downloaded file
//  Returns: its texp_export row, or a readable error
//----------------------------------------------------------------------------------
async function checkNewFile(newFile: File): Promise<CheckResult<table_Export>> {
  const attached = await db_attach({ path: newFile.uri, alias: SNAPSHOT_DB_NEW_ALIAS, caller: CALLER })
  if (!attached.ok) {
    const result: CheckResult<table_Export> = { ok: false, error: 'The downloaded file is not a results file.' }
    return result
  }
  const checked = await checkSnapshotDb(SNAPSHOT_DB_NEW_ALIAS)
  const detached = await db_detach({ alias: SNAPSHOT_DB_NEW_ALIAS, caller: CALLER })
  const result: CheckResult<table_Export> = detached.ok
    ? checked
    : { ok: false, error: 'The results could not be replaced. Try again.' }
  return result
}

//----------------------------------------------------------------------------------
//  heldFile — the file holding the snapshot
//  Returns: the File (may not exist)
//----------------------------------------------------------------------------------
function heldFile(): File {
  const file = new File(Paths.document, SNAPSHOT_DB_FILENAME)
  return file
}

//----------------------------------------------------------------------------------
//  deleteFile — deletes a file if it is there
//  Params:  file — the file
//----------------------------------------------------------------------------------
function deleteFile(file: File): void {
  if (file.exists) file.delete()
}
