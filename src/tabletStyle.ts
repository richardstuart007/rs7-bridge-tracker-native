//==============================================================================================
//  1) DESCRIPTION
//    tabletStyle — the colours and text sizes of the tablet layout, copied from the web app's
//    Tailwind classes so the tablet screens look like the web.
//
//    Exports:
//      TABLET_COLORS — text, link, border, header and row colours
//      TABLET_TEXT   — text sizes: heading, body, small
//
//  2) NOTES
//    Styling only, kept beside the components that use it rather than in constants.ts. The
//    Tailwind names each colour comes from are in the comments.
//
//  3) CHANGE HISTORY
//    2026-12-29 — new (PLAN_performance-graphs step 7b)
//==============================================================================================

export const TABLET_COLORS = {
  text: '#111827',          // gray-900
  body: '#374151',          // gray-700
  muted: '#6b7280',         // gray-500
  faint: '#9ca3af',         // gray-400
  link: '#2563eb',          // blue-600
  border: '#e5e7eb',        // gray-200
  rowBorder: '#f3f4f6',     // gray-100
  headerBack: '#f9fafb',    // gray-50
  panelBack: '#ffffff',
  highlight: '#fef9c3',     // yellow-100
  selected: '#2563eb',      // blue-600
  summaryBack: '#fef3c7',   // amber-100
  summaryText: '#b45309'    // amber-700
} as const

export const TABLET_TEXT = {
  title: 20,
  heading: 16,
  body: 14,
  small: 12
} as const
