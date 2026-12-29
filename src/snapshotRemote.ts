//==============================================================================================
//  1) DESCRIPTION
//    snapshotRemote — reads the published snapshot from Cloudflare R2 (SNAPSHOT_BASE_URL).
//    Called only when the user taps Download — the app never goes online by itself for data.
//
//    Exports:
//      fetchSnapshotText — the snapshot file's contents
//
//  2) NOTES
//    The request gives up after SNAPSHOT_FETCH_TIMEOUT_MS. Offline, timeout or HTTP error all
//    come back as { ok: false, error } with a readable message; nothing throws. The contents are
//    checked by the caller (snapshotStore) before saving.
//    Copied from rs7-bridgequiz-native's questionSetRemote.ts — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetRemote.ts (fetchSetList dropped: no list file)
//    2026-12-30 — failures logged with rs7-shared-native's write_logging (was console.error)
//                 (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { write_logging } from 'rs7-shared-native/write_logging'

import { SNAPSHOT_BASE_URL, SNAPSHOT_FETCH_TIMEOUT_MS, SNAPSHOT_FILENAME } from '@/constants'
import type { CheckResult } from '@/snapshotCheck'

//----------------------------------------------------------------------------------
//  fetchSnapshotText — reads the snapshot file
//  Returns: the file's contents (not yet checked), or a readable error
//----------------------------------------------------------------------------------
export async function fetchSnapshotText(): Promise<CheckResult<string>> {
  const result = await fetchText(SNAPSHOT_FILENAME)
  return result
}

//----------------------------------------------------------------------------------
//  fetchText — GET a file under SNAPSHOT_BASE_URL with a timeout
//  Params:  filename — the file's name
//  Returns: the response text, or a readable error
//----------------------------------------------------------------------------------
async function fetchText(filename: string): Promise<CheckResult<string>> {
  if (SNAPSHOT_BASE_URL === '') {
    const result: CheckResult<string> = { ok: false, error: 'No download address is set in this version of the app.' }
    return result
  }
  const url = SNAPSHOT_BASE_URL + encodeURIComponent(filename)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SNAPSHOT_FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' })
    if (!response.ok) {
      const result: CheckResult<string> = {
        ok: false,
        error: `The results could not be downloaded (error ${response.status}).`
      }
      return result
    }
    const text = await response.text()
    const result: CheckResult<string> = { ok: true, data: text }
    return result
  } catch (error) {
    write_logging({ lg_caller: 'snapshotRemote', lg_functionname: 'fetchText', lg_msg: 'Snapshot not downloaded: ' + (error as Error).message, lg_severity: 'E' })
    const result: CheckResult<string> = {
      ok: false,
      error: 'The results could not be downloaded. Check your internet connection and try again.'
    }
    return result
  } finally {
    clearTimeout(timer)
  }
}
