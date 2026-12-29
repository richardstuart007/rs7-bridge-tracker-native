//==============================================================================================
//  1) DESCRIPTION
//    useSnapshotQuery — runs one snapshot query for a screen and keeps its result, running it
//    again whenever deps change or a new snapshot is downloaded.
//
//    Parameters:
//      queryFn — the query: given the held snapshot, returns a Promise of the data (usually
//                one snapshotQueries function); not run while no snapshot is held
//      deps    — like useEffect's dependency array: the values the query uses
//
//    Returns:
//      data    — the last result, or null before it has arrived (and while no snapshot is held)
//      loading — true from the first draw until the result has arrived (false while no
//                snapshot is held), so a null data with loading false is a real null result
//
//  2) NOTES
//    The snapshot itself (its snapshot_id) is always a dependency, so every screen reloads
//    after a download. On a change data goes back to null, so a screen never shows one
//    player's figures under another's name. A result that arrives after a newer run has
//    started is dropped (requestIdRef). rs7-shared's useLazyFetch does the same for the web
//    apps (agreed 2026-12-30: built in this app).
//
//  3) CHANGE HISTORY
//    2026-12-30 — new (PLAN_read-the-snapshot-from-the-db)
//==============================================================================================

import { useEffect, useRef, useState } from 'react'

import { useSnapshot } from '@/snapshotContext'
import type { SnapshotIndex } from '@/snapshotQueries'

export type SnapshotQueryResult<T> = {
  data: T | null
  loading: boolean
}

export function useSnapshotQuery<T>(queryFn: (snapshot: SnapshotIndex) => Promise<T>, deps: unknown[]): SnapshotQueryResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [isDone, setIsDone] = useState(false)

  const requestIdRef = useRef(0)
  const { snapshot } = useSnapshot()
  const snapshot_id = snapshot?.snapshot_id ?? null

  useEffect(() => {
    //
    //  Each run gets a new id; only the newest run's result is kept
    //
    requestIdRef.current += 1
    const requestId = requestIdRef.current
    setData(null)
    setIsDone(false)
    if (snapshot === null) return
    async function load(held: SnapshotIndex) {
      const loaded = await queryFn(held)
      if (requestId !== requestIdRef.current) return
      setData(loaded)
      setIsDone(true)
    }
    load(snapshot)
  }, [snapshot_id, ...deps])

  //
  //  Loading from the first draw until the result is in, so a screen never shows "not found"
  //  before its query has run
  //
  const loading = snapshot !== null && !isDone
  const result: SnapshotQueryResult<T> = { data, loading }
  return result
}
