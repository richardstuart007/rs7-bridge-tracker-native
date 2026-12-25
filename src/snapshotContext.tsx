//==============================================================================================
//  1) DESCRIPTION
//    SnapshotProvider / useSnapshot — the snapshot held on the phone, loaded into memory and
//    shared by every screen, so a download refreshes every screen straight away.
//
//    SnapshotProvider parameters:
//      children — the app's navigator
//
//    useSnapshot returns:
//      snapshot         — the loaded data with its lookups (SnapshotIndex), or null when none
//                         is held yet
//      status           — 'loading' (reading the held copy at start), 'downloading', or 'idle'
//      downloadError    — the last download's readable error, or null
//      downloadSnapshot — downloads, checks and stores the snapshot, then shows it
//
//  2) NOTES
//    At start the held copy is read from the phone (no network). Only downloadSnapshot goes
//    online. A failed download keeps the held copy and sets downloadError.
//    Copied from rs7-bridgequiz-native's questionSetContext.tsx — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from questionSetContext.tsx (one snapshot: sets / activeSet /
//                 chooseSet dropped; reloadSets became downloadSnapshot)
//==============================================================================================

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { fetchSnapshotText } from '@/snapshotRemote'
import { buildSnapshotIndex, type SnapshotIndex } from '@/snapshotQueries'
import { loadStoredSnapshot, saveDownloadedSnapshot } from '@/snapshotStore'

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
      const held = await loadStoredSnapshot()
      const index = held === null ? null : buildSnapshotIndex(held)
      setSnapshot(index)
      setStatus('idle')
    }
    load()
  }, [])

  //----------------------------------------------------------------------------------------------
  //  downloadSnapshot — fetches the snapshot from R2, checks and stores it, then shows it
  //----------------------------------------------------------------------------------------------
  async function downloadSnapshot(): Promise<void> {
    setStatus('downloading')
    setDownloadError(null)
    const fetched = await fetchSnapshotText()
    const saved = fetched.ok ? await saveDownloadedSnapshot(fetched.data) : fetched
    if (saved.ok) setSnapshot(buildSnapshotIndex(saved.data))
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
