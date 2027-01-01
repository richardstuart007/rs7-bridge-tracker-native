# PLAN_await-snapshot-move — rs7-bridge-tracker-native

## Title
Wait for the downloaded snapshot to be moved into place before opening it

## Background
- `newFile.move(held)` in `src/snapshotStore.ts` is not awaited, but `File.move()` is asynchronous
  in the installed expo-file-system (58.0.18). `db_attach` on the next line can run before the
  file is in place, and a failed move is neither caught nor logged. Found by reading the code; not
  reproduced on a device.

## Plan
- [x] 1. `src/snapshotStore.ts`: `await newFile.move(held)`, with a change-history entry
- [x] 2. `npx tsc --noEmit` passes

- [x] 3. #reinstall: rs7-shared-native 1.0.8, which has `file_download` (user, 2027-01-01)
- [x] 4. `src/snapshotRemote.ts`: downloadSnapshotDb calls `file_download` in place of its own
      download code; same name, parameters, address, limits (120000 ms, 100 MB) and messages
- [x] 5. `npx tsc --noEmit` passes

## Changes
### package-lock.json
- Reinstalled from scratch: rs7-shared-native 1.0.7 -> 1.0.8. package.json is unchanged.

### src/snapshotRemote.ts
- downloadSnapshotDb is now a small wrapper around rs7-shared-native's `file_download`; the empty
  address check stays. Its own timer, size check, try/catch and logging are gone.
- Differences: a file over the limit is stopped part-way rather than after it has all arrived; it
  downloads to `<file>.part` first; failures are logged by file_download with the real reason.
- `onProgress` (new in file_download) is not used: the screen shows what it did before.

### src/snapshotStore.ts
- saveDownloadedSnapshot awaits `newFile.move(held)`, so the new file is in place before
  `db_attach` opens it, and a failed move reaches the existing `catch` (logged, readable error).
- Change-history entry added. `npx tsc --noEmit` passes.

## Testing
- [ ] In airplane mode, tap Download: "The results could not be downloaded. Check your internet
      connection and try again." shows, and the results already held still work
- [ ] Turn the internet off part-way through a download: the same message, and the same results
- [ ] With results already held, tap Download: it finishes without "The new results could not be
      opened", and "Results up to" and the export time show
- [ ] Without restarting, open a player and a session: the results show
- [ ] Close and reopen the app: the results are still there, not "No data yet: tap Download"
- [ ] Tap Download two or three more times: it works each time
- [ ] Owner page (long press on the app name): the log has no snapshotStore errors
