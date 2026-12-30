# PLAN_fix-tslib-build — rs7-bridge-tracker-native

## Title
Add tslib so the Android build can bundle react-native-gifted-charts

## Plan
- [x] Install tslib as a project dependency (user approved, 2026-12-31). react-native-gifted-charts' compiled code does require("tslib") but does not declare it, so the GitHub build (run 52640599490) failed at JS bundling:
  npm install tslib
- [x] Check that tslib is in package.json and package-lock.json, and run npx tsc --noEmit
- [x] Check the bundle locally resolves tslib (Metro export of the Android bundle into the scratchpad)

## Changes
### package.json / package-lock.json
- Added "tslib": "^2.9.1" to dependencies (via npm install tslib). react-native-gifted-charts' compiled
  code requires tslib without declaring it, which broke the GitHub build's JS bundling step.

### Checks
- npx tsc --noEmit passed.
- A local npx expo export:embed for Android (the step that failed on GitHub) bundled 1453 modules
  with no errors; the output went to the scratchpad only.

## Testing
- [ ] After a #commit, run #nativebuild and confirm the "Build APK" step passes and the test APK is published
- [ ] Install the test APK on the tablet and open a player: the performance graphs show
- [ ] Check the 0.1.7 .db changes on the phone/tablet: download the results, then Home, Players, Sessions, Rankings, a player, a partnership and a session all load
