//==============================================================================================
//  1) DESCRIPTION
//    The project's single constants file — every tunable value.
//
//    TEST_BUILD         — true in the test build ("rs7 Bridge Tracker (test)": eas.json's `test`
//                         profile sets EXPO_PUBLIC_DISTRIBUTION='test'; app.config.ts gives it
//                         its own package, so it installs alongside the real app) and when
//                         running locally from the PC (__DEV__, always false in a built APK)
//    APP_BAR_COLOR      — dark emerald green: the top bar's colour (rs7-shared-native's MyAppBar
//                         default is the same, so it isn't passed), used for borders
//    BOX_TITLE_COLOR    — clearer dark green: a heading, as MyListBox's
//    APP_PALE_COLOR     — pale green: a picker's list, as MyListBox's background
//    HIGHLIGHT_COLOR    — pale blue: a highlighted row (the player's own pair on a session),
//                         passed as MyListRow's backgroundColor; InfoBox's background
//    BUTTON_COLOR       — dark blue: the chosen tab or choice (MyTab activeColor), InfoBox
//
//    DATABASE_NAME      — the SQLite file in the app's storage (rs7-shared-native's db_start)
//    SCHEMA_STEPS       — the app's own tables, one step each, run once on each phone in order.
//                         Empty: so far the database holds only the package's log
//    APP_FONTS          — the app's own font, Source Sans 3, loaded in _layout.tsx: regular, bold
//                         and bold italic. One family per style, so never combine them with
//                         fontWeight or fontStyle
//    SCROLL_KEYBOARD_TAPS — MyScreenScroll's keyboardShouldPersistTaps on screens with an input:
//                         'handled', so a tap on a button or result works first time with the
//                         keyboard open (rs7-shared-native's guide)
//
//    SNAPSHOT_BASE_URL         — public address of the R2 folder holding the snapshot (ends in /):
//                                folder rs7-bridge-tracker/ in the blob bucket
//    SNAPSHOT_DB_FILENAME      — the snapshot's SQLite file name, in R2 and in the app's document
//                                folder (rs7-bridge-tracker exports it)
//    SNAPSHOT_DB_VERSION       — the file format version this app reads (texp_export.exp_version)
//    SNAPSHOT_DB_ALIAS         — the name the held file is attached under (db_attach); its tables
//                                keep their own names (tpl_players, tre_results, ...)
//    SNAPSHOT_DB_NEW_FILENAME  — a download is written here first, and moved over the held file
//                                only once it has passed the check
//    SNAPSHOT_DB_NEW_ALIAS     — the name a download is attached under while it is checked
//    SNAPSHOT_JSON_OLD_FILENAME — the JSON snapshot earlier versions held; deleted at start
//    SNAPSHOT_FETCH_TIMEOUT_MS — how long a download may take before it is given up
//    SNAPSHOT_MAXBYTES         — largest snapshot file accepted
//
//    RECENT_FORM_SESSIONS       — "recent form": the average of a player's latest this-many
//                                 sessions, beside the all-time average (web: the same value)
//    SCORING_TYPES              — the recognised se_score_type values, in display order (web)
//    STATS_PERIOD_ALL / _RECENT — a1_period / a2_period values (web)
//    STATS_GROUP_ALL            — the a1_group / a2_group value covering every tournament group
//    HOME_LATEST_SESSIONS_LIMIT — events in Home's Latest events list; an event's rounds count
//                                 as one (web)
//    PLAYER_SEARCH_MIN_CHARS    — letters typed before the player search lists anything
//    PLAYER_SEARCH_MAX_RESULTS  — most names the player search lists
//    MY_PLAYERS_FILENAME        — the file in the document folder holding the starred pl_plids
//    HISTORY_PAGE_SIZE          — sessions shown at first in a History list; Show more adds as
//                                 many again
//    STATS_PERIOD_LABELS        — how each a1_period / a2_period value is shown
//
//    PLAYERS_MEMBERS_ONLY_DEFAULT — the Players list's "Members only" (pl_player_nzb > 0) starts
//                                   on (web: excludeNzb0 defaults to true)
//    TOURNAMENT_GROUPS            — the a1_group / a2_group values other than STATS_GROUP_ALL,
//                                   and the letter ending se_tournament (web)
//    RANKING_SESSIONS_MIN_OPTIONS / _XIMP — Rankings, Players: the minimum-sessions choices for
//                                   MP and VP, and for XIMP; the first is the default (web)
//    RANKING_PARTNER_SESSIONS_MIN_OPTIONS / _XIMP — the same for Partnerships (web)
//    RANKING_GROUP_DEFAULT        — the Tournament Type Rankings starts on (the web starts on All)
//    RANKING_PERIOD_DEFAULT       — the Period Rankings starts on (the web starts on All time)
//    DAYS_OF_WEEK                 — the se_day_of_week values, in week order (web)
//    RANK_NONE / RANK_NONE_VALUES — pl_rank values shown and filtered as one "No Rank" choice
//                                   (web normalizeRank)
//    FILTER_ALL                   — a one-choice filter's "no filter" value (History's day,
//                                   summary and scoring choices; web: 'all')
//    HISTORY_SUMMARY_ONLY / HISTORY_SESSIONS_ONLY — History's summary choice: only summary
//                                   rows / only session rows (web: 'summary' / 'session')
//
//    TABLET_MIN_SHORT_SIDE        — the tablet layout is used when the screen's shorter side is
//                                   at least this (dp; Android's 10" tablet class), so turning
//                                   the device never switches layout
//    LAYOUT_FILENAME              — the file in the document folder holding the Layout setting
//    LAYOUT_AUTO / _TABLET / _PHONE, LAYOUT_SETTINGS — the Layout setting's values: Auto (by
//                                   screen size), always Tablet, always Phone
//    TABLE_PAGE_SIZE              — rows per page in a tablet table at first (web ROWS_PER_PAGE)
//    TABLE_ROWS_OPTIONS           — a tablet table's rows-per-page choices (web: rs7-shared
//                                   MySelectRows_optionsDftShared)
//    COLUMNS_KEY_...              — the name each tablet table's hidden columns are saved under, one
//                                   per table (useHiddenColumns; a file in the document folder)
//    CONSISTENCY_LEVELS           — Player Stats' Consistency label: the first level whose max
//                                   a1_pct_rank is under, with its colour (web; Tailwind green-600,
//                                   yellow-600, orange-500, red-600)
//    CONSISTENCY_MIN_SESSIONS     — the label shows only from this many sessions (web)
//    CHART_HEIGHT_TABLET / _PHONE — the performance graph's height on a tablet (web) and phone
//    CHART_SMOOTHING_OPTIONS      — the graph's Smooth choices, in sessions (0 = Off) (web)
//    CHART_TOP_N_PRESELECTED      — partners ticked on the graph at the start, best average
//                                   first (web)
//    CHART_X_LABELS_TABLET / _PHONE — the most date labels under the graph (tablet: web
//                                   xMaxTicksLimit)
//
//    ANDROID_APK_URL           — fixed public download of the newest Android release (GitHub
//                                "latest" release asset); never change
//    GITHUB_LATEST_RELEASE_URL — GitHub API address of the newest release, read by the update
//                                banner to learn the latest version
//
//  2) NOTES
//    The colours, bar height and fonts are copied from rs7-bridgequiz-native — keep them
//    parallel. The web values are copied from rs7-bridge-tracker's src/lib/constants.ts (this
//    app can't import them) — keep them the same there and here.
//    r2.dev addresses are rate-limited and not meant for production — connect a custom domain
//    to the bucket before release; only SNAPSHOT_BASE_URL then changes.
//
//  3) CHANGE HISTORY
//    2026-12-23 — new: TEST_BUILD, top bar and font values copied from rs7-bridgequiz-native
//    2026-12-24 — snapshot, list colours and web values added (plan step 4); release links
//                 (plan step 9)
//    2026-12-26 — Players, Rankings and History filter values (PLAN_web-parity)
//    2026-12-28 — NZB_ORIGIN removed with the "View on nzbridge" button
//    2026-12-29 — tablet layout, table paging and Consistency values (PLAN_performance-graphs)
//    2026-12-29 — chart Smooth choices, partners ticked at the start, date labels
//                 (PLAN_build-the-performance-graphs)
//    2026-12-30 — APP_BAR_TEST_COLOR, APP_BAR_HEIGHT and ROW_COLOR removed: the components moved
//                 to rs7-shared-native, whose defaults are the same values; DATABASE_NAME
//                 ('rs7bridgetracker.db') and SCHEMA_STEPS (empty) added
//                 (PLAN_move-to-rs7-shared-native-components)
//    2026-12-30 — the snapshot is a SQLite file: SNAPSHOT_DB_FILENAME, SNAPSHOT_DB_VERSION (2),
//                 SNAPSHOT_DB_ALIAS ('snap'), SNAPSHOT_DB_NEW_FILENAME, SNAPSHOT_DB_NEW_ALIAS,
//                 SNAPSHOT_JSON_OLD_FILENAME; SNAPSHOT_FILENAME and SNAPSHOT_EXP_VERSION removed
//                 (PLAN_read-the-snapshot-from-the-db)
//    2026-12-31 — SCROLL_KEYBOARD_TAPS ('handled'); the pickers that used APP_BAR_COLOR and
//                 HIGHLIGHT_COLOR are gone (PLAN_use-the-new-shared-components)
//    2027-01-01 — RANKING_GROUP_DEFAULT ('A') and RANKING_PERIOD_DEFAULT (last 12 months)
//                 (PLAN_rankings-and-history-tables)
//    2027-01-01 — COLUMNS_KEY_...: a storage name per tablet table (PLAN_rankings-and-history-tables)
//==============================================================================================

import type { SchemaStep } from 'rs7-shared-native/structures'

export const TEST_BUILD = __DEV__ || process.env.EXPO_PUBLIC_DISTRIBUTION === 'test'

export const APP_BAR_COLOR = '#1F4D3A'
export const BOX_TITLE_COLOR = '#166534'
export const APP_PALE_COLOR = '#E3EDE6'
export const HIGHLIGHT_COLOR = '#BFDBFE'
export const BUTTON_COLOR = '#1d4ed8'

export const DATABASE_NAME = 'rs7bridgetracker.db'
export const SCHEMA_STEPS: SchemaStep[] = []
export const SCROLL_KEYBOARD_TAPS = 'handled'

export const APP_FONTS = {
  regular: 'SourceSans3_400Regular',
  bold: 'SourceSans3_700Bold',
  boldItalic: 'SourceSans3_700Bold_Italic'
} as const

export const SNAPSHOT_BASE_URL: string =
  'https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/rs7-bridge-tracker/'
export const SNAPSHOT_DB_FILENAME = 'rs7-bridge-tracker-snapshot.db'
export const SNAPSHOT_DB_VERSION = 2
export const SNAPSHOT_DB_ALIAS = 'snap'
export const SNAPSHOT_DB_NEW_FILENAME = 'rs7-bridge-tracker-snapshot-new.db'
export const SNAPSHOT_DB_NEW_ALIAS = 'snapnew'
export const SNAPSHOT_JSON_OLD_FILENAME = 'rs7-bridge-tracker-snapshot.json'
export const SNAPSHOT_FETCH_TIMEOUT_MS = 120000
export const SNAPSHOT_MAXBYTES = 100 * 1024 * 1024

export const RECENT_FORM_SESSIONS = 20
export const SCORING_TYPES = ['MP', 'VP', 'XIMP'] as const
export const STATS_PERIOD_ALL = 'all'
export const STATS_PERIOD_RECENT = '12m'
export const STATS_GROUP_ALL = 'all'
export const HOME_LATEST_SESSIONS_LIMIT = 10
export const PLAYER_SEARCH_MIN_CHARS = 2
export const PLAYER_SEARCH_MAX_RESULTS = 20
export const MY_PLAYERS_FILENAME = 'rs7_bt_my_players.json'
export const HISTORY_PAGE_SIZE = 50
export const STATS_PERIOD_LABELS: Record<string, string> = {
  [STATS_PERIOD_ALL]: 'All time',
  [STATS_PERIOD_RECENT]: 'Last 12 months'
}

export const PLAYERS_MEMBERS_ONLY_DEFAULT = true
export const TOURNAMENT_GROUPS = ['A', 'B', 'C'] as const
export const RANKING_SESSIONS_MIN_OPTIONS = [30, 50, 100, 200]
export const RANKING_SESSIONS_MIN_OPTIONS_XIMP = [1, 3, 5]
export const RANKING_PARTNER_SESSIONS_MIN_OPTIONS = [10, 20, 50]
export const RANKING_PARTNER_SESSIONS_MIN_OPTIONS_XIMP = [1, 3, 5]
export const RANKING_GROUP_DEFAULT = 'A'
export const RANKING_PERIOD_DEFAULT = STATS_PERIOD_RECENT
export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const RANK_NONE = 'No Rank'
export const RANK_NONE_VALUES = ['n/a', 'no rank', 'unknown', '']
export const FILTER_ALL = 'all'
export const HISTORY_SUMMARY_ONLY = 'summary'
export const HISTORY_SESSIONS_ONLY = 'session'

export const ANDROID_APK_URL =
  'https://github.com/richardstuart007/rs7-bridge-tracker-native/releases/latest/download/rs7BridgeTracker.apk'
export const GITHUB_LATEST_RELEASE_URL =
  'https://api.github.com/repos/richardstuart007/rs7-bridge-tracker-native/releases/latest'

export const TABLET_MIN_SHORT_SIDE = 720
export const LAYOUT_FILENAME = 'rs7_bt_layout.json'
export const LAYOUT_AUTO = 'Auto'
export const LAYOUT_TABLET = 'Tablet'
export const LAYOUT_PHONE = 'Phone'
export const LAYOUT_SETTINGS = [LAYOUT_AUTO, LAYOUT_TABLET, LAYOUT_PHONE] as const
export const TABLE_PAGE_SIZE = 10
export const TABLE_ROWS_OPTIONS = [10, 20, 50, 100]
export const COLUMNS_KEY_PLAYERS = 'rs7_bt_columns_players'
export const COLUMNS_KEY_SESSIONS = 'rs7_bt_columns_sessions'
export const COLUMNS_KEY_RANKING_PLAYERS = 'rs7_bt_columns_ranking_players'
export const COLUMNS_KEY_RANKING_PARTNERS = 'rs7_bt_columns_ranking_partners'
export const COLUMNS_KEY_PLAYER_HISTORY = 'rs7_bt_columns_player_history'
export const COLUMNS_KEY_PARTNERSHIP_HISTORY = 'rs7_bt_columns_partnership_history'
export const COLUMNS_KEY_PARTNERS = 'rs7_bt_columns_partners'
export const COLUMNS_KEY_STATS = 'rs7_bt_columns_stats'
export const COLUMNS_KEY_RESULTS = 'rs7_bt_columns_results'
export const CONSISTENCY_LEVELS = [
  { max: 0.25, text: 'Consistent', color: '#16a34a' },
  { max: 0.5, text: 'Wobbly', color: '#ca8a04' },
  { max: 0.75, text: 'Volatile', color: '#f97316' },
  { max: Infinity, text: 'Wild', color: '#dc2626' }
] as const
export const CONSISTENCY_MIN_SESSIONS = 10
export const CHART_HEIGHT_TABLET = 576
export const CHART_HEIGHT_PHONE = 260
export const CHART_SMOOTHING_OPTIONS = [0, 5, 10, 20, 50]
export const CHART_TOP_N_PRESELECTED = 5
export const CHART_X_LABELS_TABLET = 24
export const CHART_X_LABELS_PHONE = 6
