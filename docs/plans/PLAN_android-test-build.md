# PLAN_android-test-build — rs7-bridge-tracker-native

## Title
First Android test build: an APK to download and install on the phone, built the same way as
rs7-bridgequiz-native / rs7-bridgeschool-native (GitHub Actions "Android build" workflow with
`eas build --local`, APK published as a GitHub release asset).

## How it works (already in the repo, copied from the other native apps)
- `.github/workflows/android-build.yml` — started by hand (GitHub → Actions → Android build →
  Run workflow). Two inputs:
  - purpose `test` → pre-release "test", fixed link
    https://github.com/richardstuart007/rs7-bridge-tracker-native/releases/download/test/rs7BridgeTracker-test.apk
  - purpose `release` → release v<app.json version>, marked Latest, fixed link
    https://github.com/richardstuart007/rs7-bridge-tracker-native/releases/latest/download/rs7BridgeTracker.apk
  - profile `preview` (the real app) or `test` ("rs7 Bridge Tracker (test)", red bar, installs
    alongside).
- `npm run release:android` (`scripts/releaseAndroid.mjs`) starts the workflow as a release and
  watches it.
- The signing key and build number (versionCode) are kept on Expo; the workflow needs the repo
  secret `EXPO_TOKEN`.
- With no release yet, the update banner simply doesn't show (latestReleaseVersion returns null).

## Decision (agreed 2026-12-25)
- First build: **purpose test, profile preview** (user: "you run everything" — Claude runs the
  steps, recommended options taken).

## Plan
- [x] 1. User runs, in the project folder (Expo login needed; owner richardstuart007-team is
      already in app.json):
      eas init
      It creates the EAS project and writes `extra.eas.projectId` into `app.json`.
- [x] 2. (Not needed: EAS created the key during the first build.) User creates the Android signing key on Expo (the workflow builds with
      `--non-interactive`, which can't create a new key; needs confirming — skip if `eas init`
      or Expo says one exists). User runs and picks Android → preview → set up a new keystore:
      eas credentials
- [x] 3. Claude checks the `app.json` change (projectId only), then the user sends #commit so
      GitHub builds a commit that has the projectId.
- [x] 4. User adds the Expo access token as a repo secret (same token as the other native apps,
      or a new one from expo.dev → Access tokens):
      gh secret set EXPO_TOKEN --repo richardstuart007/rs7-bridge-tracker-native
- [x] 5. User starts the build: GitHub → rs7-bridge-tracker-native → Actions → Android build →
      Run workflow, with the inputs agreed above. Claude watches the run with gh and reports
      where it failed, if it does.
- [ ] 6. On the phone: open the fixed link in the browser, download, allow install from the
      browser if asked, install.
- [ ] 7. Phone checks (from the archived PLAN_snapshot-prototype Testing list, step 11 there):
      Download, size and time, reopen, search, player, partners, stats, sessions, flight mode.
- [x] 8. (Done: run 51849612125 succeeded; release v0.1.2 marked Latest; fixed link answers
      200.) First release (user asked, 2026-12-26, so the dashboard's link works): v0.1.2 from
      commit 17a8d22, started by Claude with the workflow directly (purpose release, profile
      preview) — `npm run release:android` refuses while this plan file is uncommitted. Fixed
      link for rs7-dashboard's Android Download card:
      https://github.com/richardstuart007/rs7-bridge-tracker-native/releases/latest/download/rs7BridgeTracker.apk

## Changes
### Step 1 — app.json (run by Claude, 2026-12-25)
- `npx eas-cli@latest init --non-interactive --force` (eas-cli isn't installed globally; the
  package.json scripts use npx eas-cli@latest too). Logged in as the account owning
  richardstuart007-team. Created @richardstuart007-team/rs7-bridge-tracker-native; added
  `extra.eas.projectId` 4f323a92-2447-45ab-9199-76e29943a882 to app.json (the only change) and
  set the project icon on Expo.
- Step 3's check done: the diff is the projectId only.

### Step 3 — #commit 17a8d22 (2026-12-25)
- Version 0.1.2 (package.json and app.json), projectId and this plan pushed. Plan left in
  docs/plans (not archived) because steps 2 and 4–7 are still open.

### Step 4 — EXPO_TOKEN (user, 2026-12-25)
- New personal access token made on expo.dev, saved as repo secret EXPO_TOKEN (confirmed with
  gh secret list).

### Step 5 — first build (started by Claude, 2026-12-25)
- `gh workflow run android-build.yml --ref main -f purpose=test -f profile=preview` →
  run 51748604088 on commit 17a8d22:
  https://github.com/richardstuart007/rs7-bridge-tracker-native/actions/runs/51748604088
- Succeeded 08:01 UTC (~25 min). Pre-release "test" holds rs7BridgeTracker-test.apk
  (91.5 MB); the fixed test link answers 200. No keystore problem, so step 2 wasn't needed
  (EAS made the key itself).
