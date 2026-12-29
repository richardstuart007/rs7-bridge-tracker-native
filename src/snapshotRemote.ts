//==============================================================================================
//  1) DESCRIPTION
//    snapshotRemote — downloads the published snapshot from Cloudflare R2 (SNAPSHOT_BASE_URL).
//    Called only when the user taps Download — the app never goes online by itself for data.
//
//    Exports:
//      downloadSnapshotDb — downloads the snapshot's SQLite file (SNAPSHOT_DB_FILENAME) into a
//                           file on the phone
//
//  2) NOTES
//    The file goes straight to the phone's storage (expo-file-system), never into memory as
//    text. The download gives up after SNAPSHOT_FETCH_TIMEOUT_MS. Offline, timeout or HTTP error
//    all come back as { ok: false, error } with a readable message; nothing throws. The file is
//    checked by the caller (snapshotStore) before it replaces the held copy.
//    Copied from rs7-bridgequiz-native's questionSetRemote.ts — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetRemote.ts (fetchSetList dropped: no list file)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — fetchSnapshotText (JSON text) replaced by downloadSnapshotDb, which writes the
//                 SQLite file to the phone; files over SNAPSHOT_MAXBYTES are refused
//                 (PLAN_read-the-snapshot-from-the-db)
//==============================================================================================

import { File } from 'expo-file-system'
import { write_logging } from 'rs7-shared-native/write_logging'

import { SNAPSHOT_BASE_URL, SNAPSHOT_DB_FILENAME, SNAPSHOT_FETCH_TIMEOUT_MS, SNAPSHOT_MAXBYTES } from '@/constants'
import type { CheckResult } from '@/snapshotCheck'

//----------------------------------------------------------------------------------
//  downloadSnapshotDb — downloads the snapshot file
//  Params:  destination — the file to write (overwritten if it is there)
//  Returns: ok, or a readable error (the destination may then hold a part file)
//----------------------------------------------------------------------------------
export async function downloadSnapshotDb(destination: File): Promise<CheckResult<null>> {
  if (SNAPSHOT_BASE_URL === '') {
    const result: CheckResult<null> = { ok: false, error: 'No download address is set in this version of the app.' }
    return result
  }
  const url = SNAPSHOT_BASE_URL + encodeURIComponent(SNAPSHOT_DB_FILENAME)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SNAPSHOT_FETCH_TIMEOUT_MS)
  try {
    const file = await File.downloadFileAsync(url, destination, { idempotent: true, signal: controller.signal })
    if ((file.size ?? 0) > SNAPSHOT_MAXBYTES) {
      const result: CheckResult<null> = { ok: false, error: 'The file is too large.' }
      return result
    }
    const result: CheckResult<null> = { ok: true, data: null }
    return result
  } catch (error) {
    write_logging({
      lg_caller: 'snapshotRemote',
      lg_functionname: 'downloadSnapshotDb',
      lg_msg: 'Snapshot not downloaded: ' + (error as Error).message,
      lg_severity: 'E'
    })
    const result: CheckResult<null> = {
      ok: false,
      error: 'The results could not be downloaded. Check your internet connection and try again.'
    }
    return result
  } finally {
    clearTimeout(timer)
  }
}
