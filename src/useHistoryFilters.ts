//==============================================================================================
//  1) DESCRIPTION
//    useHistoryFilters — the History filters and the rows that pass them, held above the Data /
//    Graph switch so the History table and the player's graph use the same filters, and the
//    filters stay set while switching (the web's useResultsHistory at page level).
//
//    Parameters:
//      rows — the sessions (playerHistory), summaries included
//
//    Returns:
//      filter_<column> / setFilter_<column> — each History filter and its setter
//      filteredRows — the rows passing the filters (filterHistory), newest first
//      activeCount  — how many filters are on
//      clearFilters — sets every filter back to off
//
//  3) CHANGE HISTORY
//    2026-12-29 — new: moved out of HistoryList (PLAN_build-the-performance-graphs)
//==============================================================================================

import { useMemo, useState } from 'react'

import { FILTER_ALL } from '@/constants'
import { filterHistory, type HistoryRow } from '@/snapshotQueries'

export type HistoryFiltersState = {
  filter_se_date_from: string
  setFilter_se_date_from: (value: string) => void
  filter_se_day_of_week: string
  setFilter_se_day_of_week: (value: string) => void
  filter_partner_plid: Set<string>
  setFilter_partner_plid: (value: Set<string>) => void
  filter_se_event_name: string
  setFilter_se_event_name: (value: string) => void
  filter_se_club_nzb: Set<string>
  setFilter_se_club_nzb: (value: Set<string>) => void
  filter_se_tournament: Set<string>
  setFilter_se_tournament: (value: Set<string>) => void
  filter_se_event_type: Set<string>
  setFilter_se_event_type: (value: Set<string>) => void
  filter_se_is_summary: string
  setFilter_se_is_summary: (value: string) => void
  filter_se_score_type: string
  setFilter_se_score_type: (value: string) => void
  filteredRows: HistoryRow[]
  activeCount: number
  clearFilters: () => void
}

export function useHistoryFilters(rows: HistoryRow[]): HistoryFiltersState {
  const [filter_se_date_from, setFilter_se_date_from] = useState('')
  const [filter_se_day_of_week, setFilter_se_day_of_week] = useState<string>(FILTER_ALL)
  const [filter_partner_plid, setFilter_partner_plid] = useState<Set<string>>(new Set())
  const [filter_se_event_name, setFilter_se_event_name] = useState('')
  const [filter_se_club_nzb, setFilter_se_club_nzb] = useState<Set<string>>(new Set())
  const [filter_se_tournament, setFilter_se_tournament] = useState<Set<string>>(new Set())
  const [filter_se_event_type, setFilter_se_event_type] = useState<Set<string>>(new Set())
  const [filter_se_is_summary, setFilter_se_is_summary] = useState<string>(FILTER_ALL)
  const [filter_se_score_type, setFilter_se_score_type] = useState<string>(FILTER_ALL)

  const filteredRows = useMemo(
    () =>
      filterHistory(rows, {
        se_date_from: filter_se_date_from.trim(),
        se_day_of_week: filter_se_day_of_week,
        partner_plid: filter_partner_plid,
        se_event_name: filter_se_event_name,
        se_club_nzb: filter_se_club_nzb,
        se_tournament: filter_se_tournament,
        se_event_type: filter_se_event_type,
        se_is_summary: filter_se_is_summary,
        se_score_type: filter_se_score_type
      }),
    [rows, filter_se_date_from, filter_se_day_of_week, filter_partner_plid, filter_se_event_name, filter_se_club_nzb,
      filter_se_tournament, filter_se_event_type, filter_se_is_summary, filter_se_score_type]
  )

  const activeCount = [
    filter_se_date_from.trim() !== '',
    filter_se_day_of_week !== FILTER_ALL,
    filter_partner_plid.size > 0,
    filter_se_event_name.trim() !== '',
    filter_se_club_nzb.size > 0,
    filter_se_tournament.size > 0,
    filter_se_event_type.size > 0,
    filter_se_is_summary !== FILTER_ALL,
    filter_se_score_type !== FILTER_ALL
  ].filter(Boolean).length

  const state: HistoryFiltersState = {
    filter_se_date_from,
    setFilter_se_date_from,
    filter_se_day_of_week,
    setFilter_se_day_of_week,
    filter_partner_plid,
    setFilter_partner_plid,
    filter_se_event_name,
    setFilter_se_event_name,
    filter_se_club_nzb,
    setFilter_se_club_nzb,
    filter_se_tournament,
    setFilter_se_tournament,
    filter_se_event_type,
    setFilter_se_event_type,
    filter_se_is_summary,
    setFilter_se_is_summary,
    filter_se_score_type,
    setFilter_se_score_type,
    filteredRows,
    activeCount,
    clearFilters
  }
  return state

  //----------------------------------------------------------------------------------------------
  //  clearFilters — sets every History filter back to off
  //----------------------------------------------------------------------------------------------
  function clearFilters(): void {
    setFilter_se_date_from('')
    setFilter_se_day_of_week(FILTER_ALL)
    setFilter_partner_plid(new Set())
    setFilter_se_event_name('')
    setFilter_se_club_nzb(new Set())
    setFilter_se_tournament(new Set())
    setFilter_se_event_type(new Set())
    setFilter_se_is_summary(FILTER_ALL)
    setFilter_se_score_type(FILTER_ALL)
  }
}
