//==============================================================================================
//  1) DESCRIPTION
//    format — display text for scores, dates and recent form, matching the web app exactly.
//
//    Exports:
//      formatScoreValue  — a score by its scoring type: MP '51.80%', VP / XIMP '14.20'
//      formatSessionDate — a session date NZ style: 'Sat 12 Dec 2026' (or '12 Dec 2026')
//      formatMonthYear   — the graph's date label: 'Dec 26'
//      formatRecentForm  — one recent-form line: 'MP: 51.80% all-time · 54.20% last 20 ▲'
//      formatStatsTitle  — a stats row's title: 'MP · All time · Group A'
//      formatStatsDetail — a stats row's detail: '52.10% · 34 sessions · rank 12 of 300'
//
//  2) NOTES
//    Copied from rs7-bridge-tracker (src/ui/shared/ScoreTypeSelects.tsx formatScoreValue,
//    src/lib/formatSessionDate.ts, src/lib/formatRecentForm.ts) — this app can't import them;
//    keep them the same there and here.
//
//  3) CHANGE HISTORY
//    2026-12-24 — new: copied from rs7-bridge-tracker; formatStatsTitle / formatStatsDetail
//                 added for the Stats lists
//    2026-12-29 — formatMonthYear for the graph (PLAN_build-the-performance-graphs)
//==============================================================================================

import { RECENT_FORM_SESSIONS, STATS_GROUP_ALL, STATS_PERIOD_LABELS } from '@/constants'

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

//----------------------------------------------------------------------------------
//  formatScoreValue — a score for display by its scoring type
//  Params:  se_score_type — 'MP' | 'VP' | 'XIMP'
//           value         — the score, or null
//  Returns: MP as a percentage with 2 decimals, others 2 decimals; '—' for null
//----------------------------------------------------------------------------------
export function formatScoreValue(se_score_type: string, value: number | null): string {
  if (value === null) return '—'
  const text = se_score_type === 'MP' ? `${value.toFixed(2)}%` : value.toFixed(2)
  return text
}

//----------------------------------------------------------------------------------
//  formatSessionDate — a session date for display, from its own year, month and day (never
//  through the phone's time zone, so a Saturday session always shows as Saturday)
//  Params:  se_date     — 'YYYY-MM-DD'
//           withWeekday — true (default) to start with the short weekday
//  Returns: e.g. 'Sat 12 Dec 2026'; '' for an empty date
//----------------------------------------------------------------------------------
export function formatSessionDate(se_date: string, withWeekday: boolean = true): string {
  if (!se_date) return ''
  const [year, month, day] = se_date.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return se_date
  //
  //  Date.UTC keeps the calendar day as written, whatever the phone's time zone
  //
  const weekday = WEEKDAY_SHORT[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  const dayMonthYear = `${day} ${MONTH_SHORT[month - 1]} ${year}`
  const display = withWeekday ? `${weekday} ${dayMonthYear}` : dayMonthYear
  return display
}

//----------------------------------------------------------------------------------
//  formatMonthYear — a session date as the graph's short date label (web PerformanceChart
//  fmtDate, 'en-NZ' month 'short' year '2-digit'), from the date's own month and year
//  Params:  se_date — 'YYYY-MM-DD'
//  Returns: e.g. 'Dec 26'; '' for an empty date
//----------------------------------------------------------------------------------
export function formatMonthYear(se_date: string): string {
  if (!se_date) return ''
  const [year, month] = se_date.slice(0, 10).split('-').map(Number)
  if (!year || !month) return se_date
  const label = `${MONTH_SHORT[month - 1]} ${String(year % 100).padStart(2, '0')}`
  return label
}

//----------------------------------------------------------------------------------
//  formatRecentForm — one recent-form line for one scoring type
//  Params:  se_score_type    — 'MP' | 'VP' | 'XIMP'
//           score_avg        — the all-time average
//           recent_score_avg — the average of the latest RECENT_FORM_SESSIONS sessions
//  Returns: the line; ▲ when recent is above all-time, ▼ when below, no arrow when equal
//----------------------------------------------------------------------------------
export function formatRecentForm(se_score_type: string, score_avg: number, recent_score_avg: number): string {
  //
  //  Compare the figures as shown (2 decimals), so equal-looking figures get no arrow
  //
  const allShown = Number(score_avg.toFixed(2))
  const recentShown = Number(recent_score_avg.toFixed(2))
  const arrow = recentShown > allShown ? ' ▲' : recentShown < allShown ? ' ▼' : ''
  const allText = formatScoreValue(se_score_type, score_avg)
  const recentText = formatScoreValue(se_score_type, recent_score_avg)
  const line = `${se_score_type}: ${allText} all-time · ${recentText} last ${RECENT_FORM_SESSIONS}${arrow}`
  return line
}

//----------------------------------------------------------------------------------
//  formatStatsTitle — the title of one stats row (ta1 or ta2)
//  Params:  score_type — a1_score_type / a2_score_type
//           period     — a1_period / a2_period
//           group      — a1_group / a2_group
//  Returns: e.g. 'MP · All time · Group A', or '... · All groups' for STATS_GROUP_ALL
//----------------------------------------------------------------------------------
export function formatStatsTitle(score_type: string, period: string, group: string): string {
  const periodText = STATS_PERIOD_LABELS[period] ?? period
  const groupText = group === STATS_GROUP_ALL ? 'All groups' : `Group ${group}`
  const title = `${score_type} · ${periodText} · ${groupText}`
  return title
}

//----------------------------------------------------------------------------------
//  formatStatsDetail — the detail line of one stats row (ta1 or ta2)
//  Params:  score_type  — a1_score_type / a2_score_type
//           score_avg   — a1_score_avg / a2_score_avg
//           sessions    — a1_sessions / a2_sessions
//           avg_rank    — a1_avg_rank / a2_avg_rank, or null (too few sessions to rank)
//           group_total — a1_group_total / a2_group_total, or null
//  Returns: e.g. '52.10% · 34 sessions · rank 12 of 300' (no rank part when unranked)
//----------------------------------------------------------------------------------
export function formatStatsDetail(
  score_type: string,
  score_avg: number,
  sessions: number,
  avg_rank: number | null,
  group_total: number | null
): string {
  const rankText = avg_rank === null || group_total === null ? '' : ` · rank ${avg_rank} of ${group_total}`
  const detail = `${formatScoreValue(score_type, score_avg)} · ${sessions} sessions${rankText}`
  return detail
}
