//==============================================================================================
//  1) DESCRIPTION
//    ChoiceChips — a labelled row of small buttons choosing one value (the chosen one filled in
//    BUTTON_COLOR), built on rs7-shared-native's MyTab pill. Used for every one-of-a-few choice,
//    so they all look the same. The named wrappers below hold each fixed choice set once:
//      ScoreTypeChips   — MP / VP / XIMP, optionally with "All" first (FILTER_ALL)
//      GroupChips       — All / A / B / C (STATS_GROUP_ALL, TOURNAMENT_GROUPS)
//      PeriodChips      — All time / Last 12 months (STATS_PERIOD_ALL / _RECENT)
//      SessionsMinChips — minimum sessions, from the options given
//      SortChips        — sort columns; the chosen one shows ▼ (highest first) or ▲
//    Also exported for the tablet's single-choice pickers: SCORE_TYPE_CHOICES,
//    SCORE_TYPE_CHOICES_WITH_ALL and sessionsMinChoices.
//
//    Parameters (ChoiceChips):
//      label    — optional text before the buttons, e.g. 'Score'
//      choices  — the values with their button text, in order
//      selected — the chosen value
//      onSelect — called with the value tapped
//
//  3) CHANGE HISTORY
//    2026-12-26 — new (PLAN_web-parity)
//    2026-12-29 — GroupChips takes an optional label; SCORE_TYPE_CHOICES(_WITH_ALL) and
//                 sessionsMinChoices exported (PLAN_performance-graphs step 7d)
//    2026-12-30 — the buttons are MyTab pills (were ActionButtons): unchosen white, chosen
//                 filled (PLAN_move-to-rs7-shared-native-components)
//==============================================================================================

import { StyleSheet, Text, View } from 'react-native'
import { MyTab } from 'rs7-shared-native/MyTab'

import {
  APP_FONTS,
  BUTTON_COLOR,
  FILTER_ALL,
  SCORING_TYPES,
  STATS_GROUP_ALL,
  STATS_PERIOD_ALL,
  STATS_PERIOD_LABELS,
  STATS_PERIOD_RECENT,
  TOURNAMENT_GROUPS
} from '@/constants'

export type Choice<T extends string | number> = {
  value: T
  label: string
}

type Props<T extends string | number> = {
  label?: string
  choices: Choice<T>[]
  selected: T
  onSelect: (value: T) => void
}

export const SCORE_TYPE_CHOICES: Choice<string>[] = SCORING_TYPES.map(value => ({ value, label: value }))
export const SCORE_TYPE_CHOICES_WITH_ALL: Choice<string>[] = [{ value: FILTER_ALL, label: 'All' }, ...SCORE_TYPE_CHOICES]
const GROUP_CHOICES: Choice<string>[] = [
  { value: STATS_GROUP_ALL, label: 'All' },
  ...TOURNAMENT_GROUPS.map(value => ({ value, label: value }))
]
const PERIOD_CHOICES: Choice<string>[] = [STATS_PERIOD_ALL, STATS_PERIOD_RECENT].map(value => ({
  value,
  label: STATS_PERIOD_LABELS[value] ?? value
}))

export default function ChoiceChips<T extends string | number>(props: Props<T>) {
  const { label, choices, selected, onSelect } = props

  const showLabel = label !== undefined
  const buttons = choices.map(choice => ({ ...choice, key: String(choice.value), isSelected: choice.value === selected }))

  return (
    <View style={styles.row}>
      {showLabel && <Text style={styles.label}>{label}</Text>}
      {buttons.map(button => (
        <MyTab key={button.key} variant='pill' active={button.isSelected} activeColor={BUTTON_COLOR} onPress={() => onSelect(button.value)}>
          {button.label}
        </MyTab>
      ))}
    </View>
  )
}

//----------------------------------------------------------------------------------------------
//  ScoreTypeChips — the scoring type choice
//  Params:  selected — the chosen se_score_type, or FILTER_ALL
//           onSelect — called with the value tapped
//           withAll  — optional; true puts "All" (FILTER_ALL) first, for a filter
//----------------------------------------------------------------------------------------------
export function ScoreTypeChips(props: { selected: string; onSelect: (value: string) => void; withAll?: boolean }) {
  const { selected, onSelect, withAll = false } = props
  const choices = withAll ? SCORE_TYPE_CHOICES_WITH_ALL : SCORE_TYPE_CHOICES
  return <ChoiceChips label='Score' choices={choices} selected={selected} onSelect={onSelect} />
}

//----------------------------------------------------------------------------------------------
//  GroupChips — the tournament group choice (a1_group / a2_group)
//  Params:  selected — the chosen group; onSelect — called with the value tapped;
//           label — optional, default 'Group' (the tablet says 'Tournament Type', as the web)
//----------------------------------------------------------------------------------------------
export function GroupChips(props: { selected: string; onSelect: (value: string) => void; label?: string }) {
  const { selected, onSelect, label = 'Group' } = props
  return <ChoiceChips label={label} choices={GROUP_CHOICES} selected={selected} onSelect={onSelect} />
}

//----------------------------------------------------------------------------------------------
//  PeriodChips — the stats period choice (a1_period / a2_period)
//  Params:  selected — the chosen period; onSelect — called with the value tapped
//----------------------------------------------------------------------------------------------
export function PeriodChips(props: { selected: string; onSelect: (value: string) => void }) {
  const { selected, onSelect } = props
  return <ChoiceChips label='Period' choices={PERIOD_CHOICES} selected={selected} onSelect={onSelect} />
}

//----------------------------------------------------------------------------------------------
//  SessionsMinChips — the minimum sessions choice
//  Params:  options  — the minimums offered (the RANKING_*_SESSIONS_MIN_OPTIONS for the type)
//           selected — the chosen minimum; onSelect — called with the value tapped
//----------------------------------------------------------------------------------------------
export function SessionsMinChips(props: { options: number[]; selected: number; onSelect: (value: number) => void }) {
  const { options, selected, onSelect } = props
  const choices = sessionsMinChoices(options)
  return <ChoiceChips label='Min sessions' choices={choices} selected={selected} onSelect={onSelect} />
}

//----------------------------------------------------------------------------------------------
//  sessionsMinChoices — minimum-sessions options as choices ("10+")
//  Params:  options — the minimums
//  Returns: the choices
//----------------------------------------------------------------------------------------------
export function sessionsMinChoices(options: number[]): Choice<number>[] {
  const choices = options.map(value => ({ value, label: `${value}+` }))
  return choices
}

//----------------------------------------------------------------------------------------------
//  SortChips — the sort choice; the chosen column shows its direction
//  Params:  choices    — the sort columns with their text
//           selected   — the column sorted by
//           descending — true when highest (or Z) is first
//           onSelect   — called with the column tapped (the screen reverses a repeat tap)
//----------------------------------------------------------------------------------------------
export function SortChips(props: { choices: Choice<string>[]; selected: string; descending: boolean; onSelect: (value: string) => void }) {
  const { choices, selected, descending, onSelect } = props
  const arrow = descending ? ' ▼' : ' ▲'
  const labelled = choices.map(choice => ({ value: choice.value, label: choice.value === selected ? `${choice.label}${arrow}` : choice.label }))
  return <ChoiceChips label='Sort' choices={labelled} selected={selected} onSelect={onSelect} />
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  label: { fontFamily: APP_FONTS.bold, fontSize: 14, color: '#000000', marginRight: 4 }
})
