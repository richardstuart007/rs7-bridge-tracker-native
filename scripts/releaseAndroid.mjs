//==============================================================================================
//  1) DESCRIPTION
//    releaseAndroid — releases the Android app: starts the GitHub Actions workflow
//    "Android build" (.github/workflows/android-build.yml, purpose = release), which builds the
//    APK on GitHub's machine and publishes it as the latest GitHub release of
//    richardstuart007/rs7-bridge-tracker-native, with the APK attached as exactly
//    rs7BridgeTracker.apk, so this fixed link always downloads the newest version:
//      https://github.com/richardstuart007/rs7-bridge-tracker-native/releases/latest/download/rs7BridgeTracker.apk
//    (rs7-dashboard's "Android Download" card and the in-app update screen use it.)
//
//    Run with:  npm run release:android
//
//    Steps:
//      1. gh is logged in
//      2. no uncommitted changes, and local main is pushed (GitHub builds what is pushed, so
//         the release must match the PC)
//      3. tag v<app.json expo.version> does not already exist as a release
//      4. start the workflow on main (purpose release, profile preview)
//      5. find the new run (checked every RUN_FIND_DELAY_MS, up to RUN_FIND_ATTEMPTS times)
//      6. watch it until it finishes; the workflow builds and creates the release
//      7. check the fixed download link answers
//
//  2) NOTES
//    One version number: every #commit bumps package.json version and app.json expo.version
//    together, so a release is just #commit, then this script, which publishes v<that version>.
//    The script refuses to reuse a tag. Any failed check stops the script before anything is
//    published.
//    Builds on GitHub don't use the Expo account's monthly build allowance; the signing key and
//    versionCode still come from Expo (the workflow needs the repo secret EXPO_TOKEN).
//
//  3) CHANGE HISTORY
//    2026-12-22 — builds on GitHub Actions (was an EAS-server build, APK download and
//                 gh release create here): starts the Android build workflow and watches it
//    2026-12-22 — one version number: no hand bump of app.json; #commit gives a new version
//==============================================================================================

import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const REPO = 'richardstuart007/rs7-bridge-tracker-native'
const ASSET_NAME = 'rs7BridgeTracker.apk'
const FIXED_URL = `https://github.com/${REPO}/releases/latest/download/${ASSET_NAME}`
const WORKFLOW = 'android-build.yml'
const BRANCH = 'main'
const RUN_FIND_ATTEMPTS = 12
const RUN_FIND_DELAY_MS = 5000

await main()

//----------------------------------------------------------------------------------
//  main — runs the release steps in order, stopping at the first failure
//----------------------------------------------------------------------------------
async function main() {
  checkGhLoggedIn()
  checkCommittedAndPushed()
  const version = readAppVersion()
  const tag = `v${version}`
  checkReleaseIsNew(tag)
  const head = run('git', ['rev-parse', 'HEAD']).stdout.trim()
  //
  //  Whole seconds, same form as GitHub's createdAt (e.g. 2026-12-22T10:00:00Z), so the two
  //  compare correctly as text
  //
  const startedAt = new Date().toISOString().slice(0, 19) + 'Z'
  startWorkflow()
  const runId = await findRun(head, startedAt)
  console.log(`\nBuilding rs7 Bridge Tracker ${tag} on GitHub (this takes 15–30 minutes)...`)
  console.log(`  https://github.com/${REPO}/actions/runs/${runId}\n`)
  watchRun(runId)
  await checkFixedUrl()
  console.log(`\nDone. rs7 Bridge Tracker ${tag} is the latest release:\n  ${FIXED_URL}\n`)
}

//----------------------------------------------------------------------------------
//  checkGhLoggedIn — stops with instructions if the GitHub CLI is not logged in
//----------------------------------------------------------------------------------
function checkGhLoggedIn() {
  const result = run('gh', ['auth', 'status'])
  if (result.status !== 0) stop('GitHub CLI is not logged in. Run "gh auth login" once, then try again.')
}

//----------------------------------------------------------------------------------
//  checkCommittedAndPushed — stops if there are uncommitted changes or unpushed commits
//----------------------------------------------------------------------------------
function checkCommittedAndPushed() {
  const status = run('git', ['status', '--porcelain'])
  if (status.stdout.trim() !== '') stop('There are uncommitted changes. Commit and push them first.')
  run('git', ['fetch', 'origin'])
  const local = run('git', ['rev-parse', 'HEAD']).stdout.trim()
  const remote = run('git', ['rev-parse', '@{u}']).stdout.trim()
  if (local !== remote) stop('Local commits are not pushed to GitHub (or GitHub is ahead). Push/pull first.')
}

//----------------------------------------------------------------------------------
//  readAppVersion — app.json expo.version
//  Returns: e.g. '1.0.1'
//----------------------------------------------------------------------------------
function readAppVersion() {
  const appJson = JSON.parse(readFileSync('app.json', 'utf8'))
  const version = appJson.expo.version
  if (!version) stop('app.json has no expo.version.')
  return version
}

//----------------------------------------------------------------------------------
//  checkReleaseIsNew — stops if a release with this tag already exists
//  Params:  tag — e.g. 'v1.0.1'
//----------------------------------------------------------------------------------
function checkReleaseIsNew(tag) {
  const result = run('gh', ['release', 'view', tag, '--repo', REPO])
  if (result.status === 0) {
    stop(`Release ${tag} already exists. Run #commit (it bumps the version), then try again.`)
  }
}

//----------------------------------------------------------------------------------
//  startWorkflow — starts the Android build workflow on BRANCH as a release
//----------------------------------------------------------------------------------
function startWorkflow() {
  const result = run(
    'gh',
    ['workflow', 'run', WORKFLOW, '--repo', REPO, '--ref', BRANCH, '-f', 'purpose=release', '-f', 'profile=preview'],
    'inherit'
  )
  if (result.status !== 0) stop('Could not start the GitHub workflow — see the output above.')
}

//----------------------------------------------------------------------------------
//  findRun — finds the workflow run just started, for this commit
//  Params:  head      — the pushed commit (HEAD) the run must build
//           startedAt — ISO time the workflow was started; older runs are ignored
//  Returns: the run's id
//----------------------------------------------------------------------------------
async function findRun(head, startedAt) {
  for (let attempt = 0; attempt < RUN_FIND_ATTEMPTS; attempt++) {
    await sleep(RUN_FIND_DELAY_MS)
    const result = run('gh', [
      'run', 'list', '--repo', REPO, '--workflow', WORKFLOW, '--event', 'workflow_dispatch',
      '--limit', '5', '--json', 'databaseId,headSha,createdAt'
    ])
    if (result.status !== 0) continue
    const runs = JSON.parse(result.stdout)
    const match = runs.find(r => r.headSha === head && r.createdAt >= startedAt)
    if (match) return match.databaseId
  }
  stop('The GitHub workflow run did not appear. Check GitHub → Actions.')
}

//----------------------------------------------------------------------------------
//  watchRun — shows the run's progress until it finishes; stops if it failed
//  Params:  runId — the workflow run
//----------------------------------------------------------------------------------
function watchRun(runId) {
  const result = run('gh', ['run', 'watch', String(runId), '--repo', REPO, '--exit-status'], 'inherit')
  if (result.status !== 0) stop(`The GitHub build failed — see https://github.com/${REPO}/actions/runs/${runId}`)
}

//----------------------------------------------------------------------------------
//  sleep — waits
//  Params:  ms — milliseconds to wait
//----------------------------------------------------------------------------------
async function sleep(ms) {
  await new Promise(resolve => setTimeout(resolve, ms))
}

//----------------------------------------------------------------------------------
//  checkFixedUrl — confirms the fixed download link now answers
//----------------------------------------------------------------------------------
async function checkFixedUrl() {
  const response = await fetch(FIXED_URL, { method: 'HEAD' })
  if (!response.ok) stop(`Release created, but the fixed link answered HTTP ${response.status}.`)
}

//----------------------------------------------------------------------------------
//  run — runs a program (no shell) and returns its result
//  Params:  command — program name, e.g. 'git'
//           args    — argument list
//           stdout  — 'pipe' to capture (default) or 'inherit' to show
//  Returns: spawnSync result (status, stdout)
//----------------------------------------------------------------------------------
function run(command, args, stdout = 'pipe') {
  const result = spawnSync(command, args, { encoding: 'utf8', stdio: ['inherit', stdout, 'pipe'] })
  if (result.error) stop(`Could not run ${command}: ${result.error.message}`)
  return result
}

//----------------------------------------------------------------------------------
//  stop — prints a message and exits with failure
//  Params:  message — what went wrong and what to do
//----------------------------------------------------------------------------------
function stop(message) {
  console.error(`\nRelease stopped: ${message}\n`)
  process.exit(1)
}
