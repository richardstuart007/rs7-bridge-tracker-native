//==============================================================================================
//  1) DESCRIPTION
//    PerformanceGraph — results over time for one scoring type: one line per partner, rolling-
//    averaged by the Smooth choice (web PerformanceChart). Partners are ordered best average
//    first and coloured in that order; the top CHART_TOP_N_PRESELECTED are on at the start. On
//    a player's graph a thick dark "All partners" line runs through every session, drawn on
//    top, with its own chip. Tap the graph: a box under it gives that session's values and an
//    Open session button.
//
//    Parameters:
//      rows            — the History rows to plot (a player's after the History filters; a
//                        pair's all), any scoring type, summaries included (left out here)
//      pl_plid         — the player whose pair is highlighted on the session opened
//      se_score_type   — the scoring type plotted
//      showAllPartners — true on a player's graph (the "All partners" line); false on a
//                        partnership, where it would be the same as the one partner line
//
//  2) NOTES
//    Tablet: CHART_HEIGHT_TABLET high, up to CHART_X_LABELS_TABLET date labels, a legend whose
//    partner names open that player. Phone: CHART_HEIGHT_PHONE high, up to CHART_X_LABELS_PHONE
//    date labels, no legend (the chips are the legend).
//    The x axis is every session in date order; a partner's line joins across the sessions it
//    did not play, and starts and ends at its own first and last session. The y axis is not
//    from zero. A null score counts as 0, as in the Partners averages.
//    The web also leaves out sessions flagged as bad data (se_data_code); the snapshot does not
//    carry that code yet.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_build-the-performance-graphs)
//    2026-12-30 — rs7-shared-native's components (My… names; MyButton for ActionButton)
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-31 — the Smooth choice is rs7-shared-native's MySelect
//                 (PLAN_use-the-new-shared-components)
//==============================================================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { router } from 'expo-router'
import { LineChart } from 'react-native-gifted-charts'

import { MyButton } from 'rs7-shared-native/MyButton'
import MySelect from 'rs7-shared-native/MySelect'
import type { Choice } from '@/components/ChoiceChips'
import ColorChip from '@/components/ColorChip'
import LinkText from '@/components/LinkText'
import Panel from '@/components/Panel'
import {
  APP_FONTS,
  CHART_HEIGHT_PHONE,
  CHART_HEIGHT_TABLET,
  CHART_SMOOTHING_OPTIONS,
  CHART_TOP_N_PRESELECTED,
  CHART_X_LABELS_PHONE,
  CHART_X_LABELS_TABLET,
  RECENT_FORM_SESSIONS
} from '@/constants'
import { formatMonthYear, formatSessionDate } from '@/format'
import { useLayout } from '@/layoutContext'
import type { HistoryRow } from '@/snapshotQueries'
import { TABLET_COLORS, TABLET_TEXT } from '@/tabletStyle'

type Props = {
  rows: HistoryRow[]
  pl_plid: number
  se_score_type: string
  showAllPartners: boolean
}

//
//  One line on the graph: a partner, or "All partners" (pl_plid null). values holds the plotted
//  (smoothed) figure per session slot, raw the session's own score; null where not played
//
type GraphLine = {
  key: string
  name: string
  pl_plid: number | null
  color: string
  thickness: number
  values: (number | null)[]
  raw: (number | null)[]
}

type PartnerMeta = { name: string; avg: number; color: string }

//
//  Line colours and the "All partners" line's look, local to the graph as on the web
//
const PARTNER_COLORS = [
  'rgba(54, 162, 235, 1)', 'rgba(255, 99, 132, 1)', 'rgba(75, 192, 192, 1)',
  'rgba(255, 159, 64, 1)', 'rgba(153, 102, 255, 1)', 'rgba(255, 205, 86, 1)',
  'rgba(201, 203, 207, 1)', 'rgba(0, 163, 108, 1)', 'rgba(220, 80, 50, 1)',
  'rgba(100, 100, 200, 1)'
]
const ALL_PARTNERS_COLOR = 'rgba(31, 41, 55, 1)'
const ALL_PARTNERS_WIDTH = 3
const PARTNER_LINE_WIDTH = 2
const ALL_PARTNERS_KEY = 'all'

//
//  Drawing sizes: y-axis label width, space before the first and after the last session, the
//  y-axis sections aimed for, the empty-message box height (web h-48) and the date label width
//
const Y_AXIS_WIDTH = 40
const EDGE_SPACING = 8
const Y_SECTIONS = 5
const EMPTY_HEIGHT = 192
const X_LABEL_WIDTH = 50
const NICE_STEPS = [1, 2, 2.5, 5, 10]

//
//  MySelect takes text values: the window goes in as text and comes back as a number (changeSmoothingText)
//
const SMOOTHING_CHOICES: Choice<string>[] = CHART_SMOOTHING_OPTIONS.map(n => ({ value: String(n), label: n === 0 ? 'Off' : `${n} sessions` }))

export default function PerformanceGraph(props: Props) {
  const { rows, pl_plid, se_score_type, showAllPartners } = props

  const [smoothing, setSmoothing] = useState(RECENT_FORM_SESSIONS)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [showAll, setShowAll] = useState(true)
  const [tappedIndex, setTappedIndex] = useState<number | null>(null)
  const [boxWidth, setBoxWidth] = useState(0)

  const { isTablet } = useLayout()
  const initialised = useRef(false)
  const pointerIndexRef = useRef<number | null>(null)

  const sorted = useMemo(() => sessionsInDateOrder(rows, se_score_type), [rows, se_score_type])
  const { partnerOrder, partnerMeta } = useMemo(() => partnersByAverage(sorted), [sorted])

  //
  //  First time → the top CHART_TOP_N_PRESELECTED partners; after that keep the choice, only
  //  dropping partners no longer in the rows (web)
  //
  useEffect(() => {
    if (partnerOrder.length === 0) return
    if (!initialised.current) {
      setSelectedIds(new Set(partnerOrder.slice(0, CHART_TOP_N_PRESELECTED)))
      initialised.current = true
      return
    }
    const available = new Set(partnerOrder)
    setSelectedIds(prev => {
      const kept = new Set([...prev].filter(id => available.has(id)))
      const next = kept.size === prev.size ? prev : kept
      return next
    })
  }, [partnerOrder])

  //
  //  A new set of sessions (filters, scoring type) closes the tapped-session box
  //
  useEffect(() => {
    setTappedIndex(null)
  }, [sorted])

  const allLineOn = showAllPartners && showAll
  const lines = useMemo(
    () => graphLines(sorted, partnerOrder, partnerMeta, selectedIds, allLineOn, smoothing),
    [sorted, partnerOrder, partnerMeta, selectedIds, allLineOn, smoothing]
  )

  const unit = se_score_type === 'MP' ? '%' : ''
  const overallAvg = sorted.length > 0 ? average(sorted.map(scoreOf)) : null
  const avgNote = overallAvg === null ? undefined : `avg ${parseFloat(overallAvg.toFixed(2))}${se_score_type === 'MP' ? '%' : 'pts'}`

  //
  //  Chips: "All partners" (player only), then each partner with its average
  //
  const allChipLabel = overallAvg === null ? 'All partners' : `All partners (${overallAvg.toFixed(2)}${unit})`
  const partnerChips = partnerOrder.map(id => {
    const meta = partnerMeta.get(id)
    const chip = {
      id,
      label: `${meta?.name ?? ''} (${(meta?.avg ?? 0).toFixed(2)}${unit})`,
      color: meta?.color ?? PARTNER_COLORS[0],
      selected: selectedIds.has(id)
    }
    return chip
  })
  const showChips = partnerOrder.length > 0
  const hasSessions = sorted.length > 0
  const showNoResults = !hasSessions
  const nothingSelected = hasSessions && lines.length === 0
  const showGraph = hasSessions && lines.length > 0
  const noResultsText = `No ${se_score_type} results`

  //
  //  Sizes: graph height, the width the sessions spread across, and the date labels
  //
  const chartHeight = isTablet ? CHART_HEIGHT_TABLET : CHART_HEIGHT_PHONE
  const maxLabels = isTablet ? CHART_X_LABELS_TABLET : CHART_X_LABELS_PHONE
  const plotWidth = Math.max(0, boxWidth - Y_AXIS_WIDTH - 2 * EDGE_SPACING - 4)
  const spacing = sorted.length > 1 ? plotWidth / (sorted.length - 1) : plotWidth
  const xLabels = dateLabels(sorted, maxLabels, spacing)
  const yAxis = yAxisRange(lines)
  const dataSet = lines.map(line => chartDataSet(line))
  const pointerColors = lines.map(line => line.color)
  const labelsRowStyle = [styles.labelsRow, { width: boxWidth }]
  const graphReady = boxWidth > 0

  //
  //  Legend (tablet): each line's colour and name; a partner's name opens that player
  //
  const legend = isTablet ? lines.map(line => legendItem(line)) : []
  const showLegend = legend.length > 0
  const xLabelItems = xLabels.map(label => ({ key: label.key, text: label.text, style: [styles.xLabel, { left: label.left }] }))

  const tapped = tappedIndex === null ? null : tappedSession(sorted, lines, tappedIndex, smoothing, se_score_type)
  const showTapped = tapped !== null
  const tappedTitle = tapped?.title ?? ''
  const tappedLines = tapped?.lines ?? []
  const sessionsText = `${sorted.length} session${sorted.length !== 1 ? 's' : ''}`
  const partnersText = `${selectedIds.size} of ${partnerOrder.length} partner${partnerOrder.length !== 1 ? 's' : ''}`
  const hintText = isTablet ? 'tap the graph → session · tap a name → player page' : 'tap the graph → session'
  const footerText = `${sessionsText} · ${partnersText} · ${hintText}`
  const smoothingText = String(smoothing)
  const smoothPicker = (
    <View style={styles.smoothRow}>
      <Text style={styles.smallText}>Smooth</Text>
      <View style={styles.smoothSelect}>
        <MySelect options={SMOOTHING_CHOICES} value={smoothingText} onChange={changeSmoothingText} />
      </View>
    </View>
  )
  const pointerConfig = {
    activatePointersInstantlyOnTouch: true,
    persistPointer: true,
    showPointerStrip: true,
    pointerStripColor: TABLET_COLORS.faint,
    pointerStripWidth: 1,
    pointerColorsForDataSet: pointerColors,
    radius: 4,
    pointerLabelWidth: 1,
    pointerLabelHeight: 1,
    pointerLabelComponent: notePointerIndex,
    onTouchEnd: showTappedSession
  }

  return (
    <Panel heading='Performance Over Time' note={avgNote} right={smoothPicker}>
      {showChips && (
        <View style={styles.chips}>
          <Text style={styles.smallText}>Show on graph:</Text>
          {showAllPartners && <ColorChip label={allChipLabel} color={ALL_PARTNERS_COLOR} selected={showAll} bold onPress={() => setShowAll(!showAll)} />}
          {partnerChips.map(chip => (
            <ColorChip key={chip.id} label={chip.label} color={chip.color} selected={chip.selected} onPress={() => togglePartner(chip.id)} />
          ))}
        </View>
      )}
      {showNoResults && <EmptyGraph text={noResultsText} />}
      {nothingSelected && <EmptyGraph text='No partners selected' />}
      {showGraph && (
        <View onLayout={noteWidth}>
          {graphReady && (
            <LineChart
              dataSet={dataSet}
              height={chartHeight}
              width={plotWidth + 2 * EDGE_SPACING}
              spacing={spacing}
              initialSpacing={EDGE_SPACING}
              endSpacing={EDGE_SPACING}
              disableScroll
              isAnimated={false}
              yAxisOffset={yAxis.offset}
              maxValue={yAxis.maxValue}
              noOfSections={yAxis.sections}
              stepValue={yAxis.step}
              showFractionalValues={yAxis.fractional}
              roundToDigits={1}
              yAxisLabelWidth={Y_AXIS_WIDTH}
              yAxisTextStyle={styles.axisText}
              yAxisColor={TABLET_COLORS.border}
              xAxisColor={TABLET_COLORS.border}
              rulesType='solid'
              rulesColor={TABLET_COLORS.rowBorder}
              xAxisLabelsHeight={0}
              pointerConfig={pointerConfig}
            />
          )}
          {graphReady && (
            <View style={labelsRowStyle}>
              {xLabelItems.map(label => (
                <Text key={label.key} style={label.style} numberOfLines={1}>
                  {label.text}
                </Text>
              ))}
            </View>
          )}
        </View>
      )}
      {showTapped && (
        <View style={styles.tappedBox}>
          <View style={styles.tappedHeading}>
            <Text style={styles.tappedTitle}>{tappedTitle}</Text>
            <LinkText label='Close' small onPress={() => setTappedIndex(null)} />
          </View>
          {tappedLines.map(line => (
            <View key={line.key} style={styles.tappedLine}>
              <View style={line.swatchStyle} />
              <Text style={styles.bodyText}>{line.text}</Text>
            </View>
          ))}
          <View style={styles.tappedButton}>
            <MyButton onPress={openTappedSession}>Open session</MyButton>
          </View>
        </View>
      )}
      {showLegend && (
        <View style={styles.legend}>
          {legend.map(item => (
            <View key={item.key} style={styles.legendItem}>
              <View style={item.swatchStyle} />
              {item.isAll && <Text style={styles.bodyText}>{item.label}</Text>}
              {item.isPartner && <LinkText label={item.label} onPress={item.onPress} />}
            </View>
          ))}
        </View>
      )}
      <Text style={styles.footer}>{footerText}</Text>
    </Panel>
  )

  //----------------------------------------------------------------------------------------------
  //  openTappedSession — opens the session in the tapped-session box
  //----------------------------------------------------------------------------------------------
  function openTappedSession(): void {
    if (tapped !== null) openSession(tapped.se_seid, pl_plid)
  }

  //----------------------------------------------------------------------------------------------
  //  changeSmoothingText — sets the rolling-average window from the Smooth MySelect's text value
  //  Params:  value — the window chosen, as text
  //----------------------------------------------------------------------------------------------
  function changeSmoothingText(value: string): void {
    const window = Number(value)
    setSmoothing(window)
  }

  //----------------------------------------------------------------------------------------------
  //  togglePartner — puts one partner on or off the graph
  //  Params:  id — the partner's pl_plid
  //----------------------------------------------------------------------------------------------
  function togglePartner(id: number): void {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  //----------------------------------------------------------------------------------------------
  //  noteWidth — keeps the graph box's width, so the sessions spread across it
  //  Params:  event — the layout event
  //----------------------------------------------------------------------------------------------
  function noteWidth(event: LayoutChangeEvent): void {
    const width = Math.round(event.nativeEvent.layout.width)
    if (width !== boxWidth) setBoxWidth(width)
  }

  //----------------------------------------------------------------------------------------------
  //  notePointerIndex — the chart's pointer label: draws nothing, only remembers which session
  //  the finger is on (shown in the box under the graph when the finger lifts)
  //  Params:  items, secondaryItems — the chart's items at the pointer (not used)
  //           pointerIndex          — the session slot under the finger
  //  Returns: null (no label drawn)
  //----------------------------------------------------------------------------------------------
  function notePointerIndex(items: unknown, secondaryItems: unknown, pointerIndex: number): null {
    pointerIndexRef.current = pointerIndex
    return null
  }

  //----------------------------------------------------------------------------------------------
  //  showTappedSession — when the finger lifts, opens the box for the session it was on
  //----------------------------------------------------------------------------------------------
  function showTappedSession(): void {
    const index = pointerIndexRef.current
    if (index !== null && index >= 0) setTappedIndex(index)
  }
}

//----------------------------------------------------------------------------------------------
//  EmptyGraph — the grey message shown in place of the graph
//  Params:  text — the message
//----------------------------------------------------------------------------------------------
function EmptyGraph(props: { text: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{props.text}</Text>
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  sessionsInDateOrder — the rows plotted: this scoring type, summaries left out, oldest first
//  Params:  rows          — the History rows (newest first)
//           se_score_type — the scoring type
//  Returns: the rows in date order (same-day rows keep their order)
//----------------------------------------------------------------------------------------------
function sessionsInDateOrder(rows: HistoryRow[], se_score_type: string): HistoryRow[] {
  const kept = rows.filter(row => row.session.se_score_type === se_score_type && row.session.se_is_summary !== true)
  const oldestFirst = [...kept].reverse().sort((a, b) => a.session.se_date.localeCompare(b.session.se_date))
  return oldestFirst
}

//----------------------------------------------------------------------------------------------
//  scoreOf — a row's score as plotted (null counts as 0)
//  Params:  row — the History row
//  Returns: the score
//----------------------------------------------------------------------------------------------
function scoreOf(row: HistoryRow): number {
  const score = row.re_score_value ?? 0
  return score
}

//----------------------------------------------------------------------------------------------
//  partnerPlidOf — a row's partner pl_plid (0 when the partner is unknown)
//  Params:  row — the History row
//  Returns: the pl_plid
//----------------------------------------------------------------------------------------------
function partnerPlidOf(row: HistoryRow): number {
  const plid = row.partner?.pl_plid ?? 0
  return plid
}

//----------------------------------------------------------------------------------------------
//  partnersByAverage — the partners in the rows, best average first, each with its colour
//  Params:  sorted — the plotted rows
//  Returns: partnerOrder (pl_plids) and partnerMeta (name, average, colour per pl_plid)
//----------------------------------------------------------------------------------------------
function partnersByAverage(sorted: HistoryRow[]): { partnerOrder: number[]; partnerMeta: Map<number, PartnerMeta> } {
  const groups = new Map<number, { name: string; scores: number[] }>()
  for (const row of sorted) {
    const plid = partnerPlidOf(row)
    const group = groups.get(plid) ?? { name: row.partner?.pl_name ?? '—', scores: [] }
    group.scores.push(scoreOf(row))
    groups.set(plid, group)
  }
  const averages = new Map([...groups.entries()].map(([plid, group]) => [plid, average(group.scores)]))
  const partnerOrder = [...groups.keys()].sort((a, b) => (averages.get(b) ?? 0) - (averages.get(a) ?? 0))
  const partnerMeta = new Map<number, PartnerMeta>(
    partnerOrder.map((plid, position) => [
      plid,
      { name: groups.get(plid)?.name ?? '—', avg: averages.get(plid) ?? 0, color: PARTNER_COLORS[position % PARTNER_COLORS.length] }
    ])
  )
  const result = { partnerOrder, partnerMeta }
  return result
}

//----------------------------------------------------------------------------------------------
//  graphLines — the lines to draw: each partner on the graph (best average first), then "All
//  partners" last so it is drawn on top
//  Params:  sorted      — the plotted rows
//           partnerOrder, partnerMeta — from partnersByAverage
//           selectedIds — the partners on the graph
//           allLineOn   — true to add the "All partners" line
//           smoothing   — the rolling-average window (0 = off)
//  Returns: the lines, one value slot per session
//----------------------------------------------------------------------------------------------
function graphLines(
  sorted: HistoryRow[],
  partnerOrder: number[],
  partnerMeta: Map<number, PartnerMeta>,
  selectedIds: Set<number>,
  allLineOn: boolean,
  smoothing: number
): GraphLine[] {
  const lines: GraphLine[] = []
  for (const plid of partnerOrder) {
    if (!selectedIds.has(plid)) continue
    const slots: number[] = []
    sorted.forEach((row, slot) => {
      if (partnerPlidOf(row) === plid) slots.push(slot)
    })
    const scores = slots.map(slot => scoreOf(sorted[slot]))
    const smoothed = smoothing > 0 ? rollingAverage(scores, smoothing) : scores
    const values: (number | null)[] = Array(sorted.length).fill(null)
    const raw: (number | null)[] = Array(sorted.length).fill(null)
    slots.forEach((slot, i) => {
      values[slot] = smoothed[i]
      raw[slot] = scores[i]
    })
    const meta = partnerMeta.get(plid)
    lines.push({ key: String(plid), name: meta?.name ?? '—', pl_plid: plid, color: meta?.color ?? PARTNER_COLORS[0], thickness: PARTNER_LINE_WIDTH, values, raw })
  }
  if (allLineOn) {
    const scores = sorted.map(scoreOf)
    const smoothed = smoothing > 0 ? rollingAverage(scores, smoothing) : scores
    lines.push({ key: ALL_PARTNERS_KEY, name: 'All partners', pl_plid: null, color: ALL_PARTNERS_COLOR, thickness: ALL_PARTNERS_WIDTH, values: smoothed, raw: scores })
  }
  return lines
}

//----------------------------------------------------------------------------------------------
//  rollingAverage — trailing moving average over a window (the first points average fewer)
//  Params:  values — the scores in order
//           window — the number of sessions averaged
//  Returns: one average per value
//----------------------------------------------------------------------------------------------
function rollingAverage(values: number[], window: number): number[] {
  const averages = values.map((_, i) => average(values.slice(Math.max(0, i - window + 1), i + 1)))
  return averages
}

//----------------------------------------------------------------------------------------------
//  average — the mean of some numbers
//  Params:  values — the numbers (at least one)
//  Returns: the mean; 0 for none
//----------------------------------------------------------------------------------------------
function average(values: number[]): number {
  const mean = values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length
  return mean
}

//----------------------------------------------------------------------------------------------
//  chartDataSet — one line as the chart's data set: a missing slot has no value (the chart
//  joins across it), and the line runs only from its first to its last session
//  Params:  line — the graph line
//  Returns: the data set
//----------------------------------------------------------------------------------------------
function chartDataSet(line: GraphLine) {
  const firstSlot = line.values.findIndex(value => value !== null)
  const lastSlot = line.values.length - 1 - [...line.values].reverse().findIndex(value => value !== null)
  const data = line.values.map(value => (value === null ? { hideDataPoint: true } : { value }))
  const dataSet = {
    data,
    color: line.color,
    thickness: line.thickness,
    startIndex: firstSlot,
    endIndex: lastSlot,
    dataPointsColor: line.color,
    dataPointsRadius: 2
  }
  return dataSet
}

//----------------------------------------------------------------------------------------------
//  yAxisRange — a y axis that fits the lines, not from zero, in round steps
//  Params:  lines — the graph lines
//  Returns: offset (the bottom value), maxValue (the range above it), sections, step and
//           whether the labels need a decimal
//----------------------------------------------------------------------------------------------
function yAxisRange(lines: GraphLine[]): { offset: number; maxValue: number; sections: number; step: number; fractional: boolean } {
  const values = lines.flatMap(line => line.values.filter((value): value is number => value !== null))
  const low = values.length > 0 ? Math.min(...values) : 0
  const high = values.length > 0 ? Math.max(...values) : 1
  const rawStep = (high - low || 1) / Y_SECTIONS
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)))
  const step = (NICE_STEPS.find(multiple => multiple * magnitude >= rawStep) ?? 10) * magnitude
  const offset = Math.floor(low / step) * step
  const top = Math.max(Math.ceil(high / step) * step, offset + step)
  const sections = Math.round((top - offset) / step)
  const range = { offset, maxValue: top - offset, sections, step, fractional: !Number.isInteger(step) }
  return range
}

//----------------------------------------------------------------------------------------------
//  dateLabels — the date labels under the graph: at most maxLabels, evenly spread
//  Params:  sorted    — the plotted rows
//           maxLabels — the most labels shown
//           spacing   — the distance between two sessions
//  Returns: each label's key, text and left position
//----------------------------------------------------------------------------------------------
function dateLabels(sorted: HistoryRow[], maxLabels: number, spacing: number): { key: string; text: string; left: number }[] {
  const every = Math.max(1, Math.ceil(sorted.length / maxLabels))
  const labels: { key: string; text: string; left: number }[] = []
  sorted.forEach((row, slot) => {
    if (slot % every !== 0) return
    labels.push({
      key: `${slot}`,
      text: formatMonthYear(row.session.se_date),
      left: Y_AXIS_WIDTH + EDGE_SPACING + slot * spacing - X_LABEL_WIDTH / 2
    })
  })
  return labels
}

//----------------------------------------------------------------------------------------------
//  tappedSession — the box text for the session tapped: date and day, then each line on the
//  graph that has a point there, with "actual" when smoothed (web tooltip)
//  Params:  sorted        — the plotted rows
//           lines         — the graph lines
//           slot          — the session slot tapped
//           smoothing     — the rolling-average window (0 = off)
//           se_score_type — the scoring type
//  Returns: se_seid, title and lines; null when the slot is not a session
//----------------------------------------------------------------------------------------------
function tappedSession(sorted: HistoryRow[], lines: GraphLine[], slot: number, smoothing: number, se_score_type: string) {
  const row = sorted[slot]
  if (row === undefined) return null
  const unit = se_score_type === 'MP' ? '%' : ''
  const shownLines = lines
    .filter(line => line.values[slot] !== null)
    .map(line => {
      const value = line.values[slot] ?? 0
      const actual = line.raw[slot] ?? 0
      const partnerText = line.pl_plid === null ? ` · ${row.partner?.pl_name ?? '—'}` : ''
      const actualText = smoothing > 0 ? ` · actual: ${actual.toFixed(2)}${unit}` : ''
      const shown = {
        key: line.key,
        text: `${line.name}: ${value.toFixed(2)}${unit}${partnerText}${actualText}`,
        swatchStyle: [styles.swatch, { backgroundColor: line.color }]
      }
      return shown
    })
  const tapped = {
    se_seid: row.session.se_seid,
    title: `${formatSessionDate(row.session.se_date)} · ${row.session.se_day_of_week || ''}`.replace(/ · $/, ''),
    lines: shownLines
  }
  return tapped
}

//----------------------------------------------------------------------------------------------
//  legendItem — one legend entry (tablet): the line's colour and name; a partner's name is a
//  link to that player (web: legend click → player page)
//  Params:  line — the graph line
//  Returns: key, label, swatch style, isAll / isPartner and the tap action
//----------------------------------------------------------------------------------------------
function legendItem(line: GraphLine) {
  const plid = line.pl_plid
  const isAll = plid === null
  const item = {
    key: line.key,
    label: isAll ? line.name : `${line.name} →`,
    swatchStyle: [styles.swatch, { backgroundColor: line.color }],
    isAll,
    isPartner: !isAll,
    onPress: () => {
      if (plid !== null) openPlayer(plid)
    }
  }
  return item
}

//----------------------------------------------------------------------------------------------
//  openSession — opens a session with a player's pair highlighted
//  Params:  se_seid — the session
//           pl_plid — the player
//----------------------------------------------------------------------------------------------
function openSession(se_seid: number, pl_plid: number): void {
  router.push({ pathname: '/session/[se_seid]', params: { se_seid: String(se_seid), pl_plid: String(pl_plid) } })
}

//----------------------------------------------------------------------------------------------
//  openPlayer — opens a player's page (the legend's partner names)
//  Params:  pl_plid — the player
//----------------------------------------------------------------------------------------------
function openPlayer(pl_plid: number): void {
  router.push({ pathname: '/player/[pl_plid]', params: { pl_plid: String(pl_plid) } })
}

const styles = StyleSheet.create({
  smoothRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smoothSelect: { width: 130 },
  smallText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.muted },
  bodyText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.body, flexShrink: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  empty: { height: EMPTY_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.faint },
  axisText: { fontFamily: APP_FONTS.regular, fontSize: 10, color: TABLET_COLORS.muted },
  labelsRow: { height: 18, position: 'relative' },
  xLabel: {
    position: 'absolute',
    width: X_LABEL_WIDTH,
    textAlign: 'center',
    fontFamily: APP_FONTS.regular,
    fontSize: 10,
    color: TABLET_COLORS.muted
  },
  swatch: { width: 12, height: 12, borderRadius: 2 },
  tappedBox: {
    borderWidth: 1,
    borderColor: TABLET_COLORS.border,
    borderRadius: 4,
    padding: 8,
    gap: 4,
    backgroundColor: TABLET_COLORS.headerBack
  },
  tappedHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  tappedTitle: { fontFamily: APP_FONTS.bold, fontSize: TABLET_TEXT.body, color: TABLET_COLORS.text },
  tappedLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tappedButton: { alignSelf: 'flex-start', marginTop: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footer: { fontFamily: APP_FONTS.regular, fontSize: TABLET_TEXT.small, color: TABLET_COLORS.muted }
})
