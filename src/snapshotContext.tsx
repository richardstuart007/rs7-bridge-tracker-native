//==============================================================================================
//  1) DESCRIPTION
//    SnapshotProvider / useSnapshot — the snapshot held on the phone, shared by every screen,
//    so a download refreshes every screen straight away.
//
//    SnapshotProvider parameters:
//      children — the app's navigator
//
//    useSnapshot returns:
//      snapshot         — what is held in memory for the attached snapshot (SnapshotIndex:
//                         texp_export, the lookup tables, the counts, a snapshot_id that
//                         changes with each download), or null when none is held yet
//      status           — 'loading' (attaching the held copy at start), 'downloading', or 'idle'
//      downloadError    — the last download's readable error, or null (in the browser: that
//                         results can't be shown there)
//      downloadSnapshot — downloads, checks and attaches the snapshot, then shows it
//
//  2) NOTES
//    At start the held file is attached (no network); the database has already been started
//    (_layout.tsx draws nothing until db_start is done). Only downloadSnapshot goes online. A
//    failed download keeps the held copy and sets downloadError. Screens read the snapshot's
//    rows with useSnapshotQuery.
//    Copied from rs7-bridgequiz-native's questionSetContext.tsx — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetContext.tsx (one snapshot: sets / activeSet /
//                 chooseSet dropped; reloadSets became downloadSnapshot)
//    2026-12-30 — the snapshot is a SQLite file: attached at start (attachStoredSnapshot) and
//                 swapped by saveDownloadedSnapshot; only texp_export, the lookups and the
//                 counts are held (loadSnapshotIndex); the browser says results can't be shown
//                 there (PLAN_read-the-snapshot-from-the-db)
//==============================================================================================

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform } from 'react-native'

import { loadSnapshotIndex, type SnapshotIndex } from '@/snapshotQueries'
import { attachStoredSnapshot, saveDownloadedSnapshot, SNAPSHOT_WEB_ERROR } from '@/snapshotStore'

type SnapshotStatus = 'loading' | 'downloading' | 'idle'

type SnapshotContextValue = {
  snapshot: SnapshotIndex | null
  status: SnapshotStatus
  downloadError: string | null
  downloadSnapshot: () => Promise<void>
}

const SnapshotContext = createContext<SnapshotContextValue | null>(null)

type Props = {
  children: ReactNode
}

export function SnapshotProvider(props: Props) {
  const { children } = props

  const [snapshot, setSnapshot] = useState<SnapshotIndex | null>(null)
  const [status, setStatus] = useState<SnapshotStatus>('loading')
  const [downloadError, setDownloadError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const texp_export = await attachStoredSnapshot()
      const index = texp_export === null ? null : await loadSnapshotIndex(texp_export)
      const startError = Platform.OS === 'web' ? SNAPSHOT_WEB_ERROR : null
      setSnapshot(index)
      setDownloadError(startError)
      setStatus('idle')
    }
    load()
  }, [])

  //----------------------------------------------------------------------------------------------
  //  downloadSnapshot — downloads the snapshot from R2, checks and attaches it, then shows it
  //----------------------------------------------------------------------------------------------
  async function downloadSnapshot(): Promise<void> {
    setStatus('downloading')
    setDownloadError(null)
    const saved = await saveDownloadedSnapshot()
    if (saved.ok) setSnapshot(await loadSnapshotIndex(saved.data))
    else setDownloadError(saved.error)
    setStatus('idle')
  }

  const value: SnapshotContextValue = { snapshot, status, downloadError, downloadSnapshot }

  return <SnapshotContext.Provider value={value}>{children}</SnapshotContext.Provider>
}

//----------------------------------------------------------------------------------
//  useSnapshot — the shared snapshot state
//  Returns: see the file header; throws if used outside SnapshotProvider
//----------------------------------------------------------------------------------
export function useSnapshot(): SnapshotContextValue {
  const value = useContext(SnapshotContext)
  if (value === null) throw new Error('useSnapshot must be used inside SnapshotProvider')
  return value
}
