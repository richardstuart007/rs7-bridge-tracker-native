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
//    The download itself is rs7-shared-native's file_download: straight to the phone's storage,
//    never into memory as text; given up after SNAPSHOT_FETCH_TIMEOUT_MS; stopped as soon as it
//    is known to be over SNAPSHOT_MAXBYTES; a failed one leaves no part file behind. Offline,
//    timeout or HTTP error all come back as { ok: false, error } with a readable message;
//    nothing throws. The file is checked by the caller (snapshotStore) before it replaces the
//    held copy.
//    First copied from rs7-bridgequiz-native's questionSetRemote.ts, which still has its own
//    download (of JSON text).
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetRemote.ts (fetchSetList dropped: no list file)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — fetchSnapshotText (JSON text) replaced by downloadSnapshotDb, which writes the
//                 SQLite file to the phone; files over SNAPSHOT_MAXBYTES are refused
//                 (PLAN_read-the-snapshot-from-the-db)
//    2027-01-01 — downloadSnapshotDb uses rs7-shared-native's file_download in place of its own
//                 download code (PLAN_await-snapshot-move)
//==============================================================================================

import type { File } from 'expo-file-system'
import { file_download } from 'rs7-shared-native/file_download'

import { SNAPSHOT_BASE_URL, SNAPSHOT_DB_FILENAME, SNAPSHOT_FETCH_TIMEOUT_MS, SNAPSHOT_MAXBYTES } from '@/constants'
import type { CheckResult } from '@/snapshotCheck'

const DOWNLOAD_ERROR = 'The results could not be downloaded. Check your internet connection and try again.'

//----------------------------------------------------------------------------------
//  downloadSnapshotDb — downloads the snapshot file
//  Params:  destination — the file to write (replaced if it is there)
//  Returns: ok, or a readable error
//----------------------------------------------------------------------------------
export async function downloadSnapshotDb(destination: File): Promise<CheckResult<null>> {
  if (SNAPSHOT_BASE_URL === '') {
    const result: CheckResult<null> = { ok: false, error: 'No download address is set in this version of the app.' }
    return result
  }
  const url = SNAPSHOT_BASE_URL + encodeURIComponent(SNAPSHOT_DB_FILENAME)
  const downloaded = await file_download({
    url,
    destination,
    timeoutMs: SNAPSHOT_FETCH_TIMEOUT_MS,
    maxBytes: SNAPSHOT_MAXBYTES,
    errorMessage: DOWNLOAD_ERROR,
    caller: 'snapshotRemote'
  })
  const result: CheckResult<null> = downloaded.ok
    ? { ok: true, data: null }
    : { ok: false, error: downloaded.error ?? DOWNLOAD_ERROR }
  return result
}
