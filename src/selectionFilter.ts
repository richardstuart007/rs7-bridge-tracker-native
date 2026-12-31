//==============================================================================================
//  1) DESCRIPTION
//    selectionFilter — turns a MySelectMulti selection into the filter a query takes: the
//    selected values, or [] (no filter) when nothing or everything is selected.
//
//    Parameters:
//      selected — the values selected in the MySelectMulti
//      options  — the MySelectMulti's options (only their number is used)
//
//    Returns:
//      the selected values when they are a real filter, otherwise []
//
//  2) NOTES
//    The decision is rs7-shared-native's isSelectionFiltering, as its guide says: MySelectMulti's
//    "All" row passes every value, which must mean no filter, not "only these values".
//
//  3) CHANGE HISTORY
//    2026-12-31 — new (PLAN_use-the-new-shared-components)
//==============================================================================================

import { isSelectionFiltering } from 'rs7-shared-native/isSelectionFiltering'

export function selectionFilter(selected: string[], options: readonly unknown[]): string[] {
  const filter = isSelectionFiltering(selected, options.length) ? selected : []
  return filter
}
