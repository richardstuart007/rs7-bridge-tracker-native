//==============================================================================================
//  1) DESCRIPTION
//    useHistoryFilters — the History filters and the rows that pass them, held above the Data /
//    Graph switch so the History table and the player's graph use the same filters, and the
//    filters stay set while switching (the web's useResultsHistory at page level).
//
//    Parameters:
//      rows          — the sessions (playerHistory), summaries included, of every scoring type
//      se_score_type — the scoring type chosen above History; only its rows pass
//
//    Returns:
//      filter_<column> / setFilter_<column> — each History filter and its setter; the
//                     several-value ones are MySelectMulti selections (string[])
//      choices      — the Partner, Club and Event type choices that occur in the rows, A–Z
//      filteredRows — the rows passing the filters (filterHistory), newest first
//      isFiltering  — for each filter, whether it is set
//      activeCount  — how many filters are on
//      clearFilters — sets every filter back to off
//
//  2) NOTES
//    A several-value filter is a real filter only when isSelectionFiltering says so (nothing or
//    everything selected is no filter): selectionFilter turns it into what filterHistory takes.
//    The scoring type isn't one of the filters: activeCount and clearFilters leave it out. The
//    choices come from every scoring type's rows, so a selection stays valid when it changes.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new: moved out of HistoryList (PLAN_build-the-performance-graphs)
//    2026-12-31 — the several-value filters are string[] (MySelectMulti), passed through
//                 selectionFilter; choices moved in from HistoryList, as the filters need their
//                 counts (PLAN_use-the-new-shared-components)
//    2027-01-01 — the scoring type is a parameter, chosen by HistoryWithGraph (was a filter here)
//                 (PLAN_rankings-and-history-tables)
//    2027-01-01 — isFiltering added: which filters are set (PLAN_rankings-and-history-tables)
//==============================================================================================

import { useMemo, useState } from 'react'
import { isSelectionFiltering } from 'rs7-shared-native/isSelectionFiltering'

import type { Choice } from '@/components/ChoiceChips'
import { FILTER_ALL, TOURNAMENT_GROUPS } from '@/constants'
import { selectionFilter } from '@/selectionFilter'
import { filterHistory, type HistoryRow } from '@/snapshotQueries'

export type HistoryChoices = {
  partners: Choice<string>[]
  clubs: Choice<string>[]
  eventTypes: Choice<string>[]
}

export type HistoryIsFiltering = {
  se_date_from: boolean
  se_day_of_week: boolean
  partner_plid: boolean
  se_event_name: boolean
  se_club_nzb: boolean
  se_tournament: boolean
  se_event_type: boolean
  se_is_summary: boolean
}

export type HistoryFiltersState = {
  filter_se_date_from: string
  setFilter_se_date_from: (value: string) => void
  filter_se_day_of_week: string
  setFilter_se_day_of_week: (value: string) => void
  filter_partner_plid: string[]
  setFilter_partner_plid: (value: string[]) => void
  filter_se_event_name: string
  setFilter_se_event_name: (value: string) => void
  filter_se_club_nzb: string[]
  setFilter_se_club_nzb: (value: string[]) => void
  filter_se_tournament: string[]
  setFilter_se_tournament: (value: string[]) => void
  filter_se_event_type: string[]
  setFilter_se_event_type: (value: string[]) => void
  filter_se_is_summary: string
  setFilter_se_is_summary: (value: string) => void
  choices: HistoryChoices
  filteredRows: HistoryRow[]
  isFiltering: HistoryIsFiltering
  activeCount: number
  clearFilters: () => void
}

export function useHistoryFilters(rows: HistoryRow[], se_score_type: string): HistoryFiltersState {
  const [filter_se_date_from, setFilter_se_date_from] = useState('')
  const [filter_se_day_of_week, setFilter_se_day_of_week] = useState<string>(FILTER_ALL)
  const [filter_partner_plid, setFilter_partner_plid] = useState<string[]>([])
  const [filter_se_event_name, setFilter_se_event_name] = useState('')
  const [filter_se_club_nzb, setFilter_se_club_nzb] = useState<string[]>([])
  const [filter_se_tournament, setFilter_se_tournament] = useState<string[]>([])
  const [filter_se_event_type, setFilter_se_event_type] = useState<string[]>([])
  const [filter_se_is_summary, setFilter_se_is_summary] = useState<string>(FILTER_ALL)

  const choices = useMemo(() => historyChoices(rows), [rows])

  const filteredRows = useMemo(
    () =>
      filterHistory(rows, {
        se_date_from: filter_se_date_from.trim(),
        se_day_of_week: filter_se_day_of_week,
        partner_plid: selectionFilter(filter_partner_plid, choices.partners),
        se_event_name: filter_se_event_name,
        se_club_nzb: selectionFilter(filter_se_club_nzb, choices.clubs),
        se_tournament: selectionFilter(filter_se_tournament, TOURNAMENT_GROUPS),
        se_event_type: selectionFilter(filter_se_event_type, choices.eventTypes),
        se_is_summary: filter_se_is_summary,
        se_score_type
      }),
    [rows, choices, filter_se_date_from, filter_se_day_of_week, filter_partner_plid, filter_se_event_name,
      filter_se_club_nzb, filter_se_tournament, filter_se_event_type, filter_se_is_summary, se_score_type]
  )

  const isFiltering: HistoryIsFiltering = {
    se_date_from: filter_se_date_from.trim() !== '',
    se_day_of_week: filter_se_day_of_week !== FILTER_ALL,
    partner_plid: isSelectionFiltering(filter_partner_plid, choices.partners.length),
    se_event_name: filter_se_event_name.trim() !== '',
    se_club_nzb: isSelectionFiltering(filter_se_club_nzb, choices.clubs.length),
    se_tournament: isSelectionFiltering(filter_se_tournament, TOURNAMENT_GROUPS.length),
    se_event_type: isSelectionFiltering(filter_se_event_type, choices.eventTypes.length),
    se_is_summary: filter_se_is_summary !== FILTER_ALL
  }
  const activeCount = Object.values(isFiltering).filter(Boolean).length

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
    choices,
    filteredRows,
    isFiltering,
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
    setFilter_partner_plid([])
    setFilter_se_event_name('')
    setFilter_se_club_nzb([])
    setFilter_se_tournament([])
    setFilter_se_event_type([])
    setFilter_se_is_summary(FILTER_ALL)
  }
}

//----------------------------------------------------------------------------------------------
//  historyChoices — the Partner, Club and Event type choices that occur in the rows, A–Z
//  Params:  rows — the History rows
//  Returns: { partners, clubs, eventTypes }
//----------------------------------------------------------------------------------------------
function historyChoices(rows: HistoryRow[]): HistoryChoices {
  const partners = new Map<string, string>()
  const clubs = new Map<string, string>()
  const eventTypes = new Map<string, string>()
  for (const row of rows) {
    if (row.partner !== null) partners.set(String(row.partner.pl_plid), row.partner.pl_name)
    clubs.set(String(row.session.se_club_nzb), row.cl_club || String(row.session.se_club_nzb))
    if (row.session.se_event_type) eventTypes.set(row.session.se_event_type, row.session.se_event_type)
  }
  const choices = { partners: sortedChoices(partners), clubs: sortedChoices(clubs), eventTypes: sortedChoices(eventTypes) }
  return choices
}

//----------------------------------------------------------------------------------------------
//  sortedChoices — a value → text map as choices, by text A–Z
//  Params:  map — the values and their text
//  Returns: the choices
//----------------------------------------------------------------------------------------------
function sortedChoices(map: Map<string, string>): Choice<string>[] {
  const choices = [...map.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))
  return choices
}
