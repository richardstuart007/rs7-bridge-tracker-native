# PLAN_read-the-snapshot-from-the-db — rs7-bridge-tracker-native

## Title
read the snapshot from the .db

## Background (agreed so far, 2026-12-30)
- The snapshot moves from JSON to SQLite (user, 2026-12-30): the phone downloads a ready-made
  `.db` and opens it, with no import step.
- rs7-bridge-tracker exports it (commit b9e196e): `rs7-bridge-tracker-snapshot.db` next to the
  JSON on R2. STRICT tables with the JSON's table and column names, primary keys, `texp_export`
  (exp_version 2), `tdc_data_codes`, 7 indexes, 767,569 rows, 37.7 MB served uncompressed (JSON
  28.4 MB). The JSON export stays until the app reads the `.db`.
- expo-sqlite and rs7-shared-native are installed (PLAN_move-to-rs7-shared-native-components);
  `db_start` opens `rs7bridgetracker.db` (the log).
- Gap in rs7-shared-native: its table functions work only on the database db_start opens; reading
  the downloaded file needs ATTACH or a new function there.

## Plan
- [ ] Step one
- [ ] Step two

## Changes
