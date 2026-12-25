//==============================================================================================
//  1) DESCRIPTION
//    appConfig — Expo's app config. Takes app.json as it is and, in the test build only,
//    gives the app its own package name, display name and link scheme, so the test app
//    installs alongside the real one (GitHub APK) on the same phone.
//
//    Parameters:
//      context.config — the expo settings read from app.json
//
//    Returns:
//      the expo settings: app.json unchanged, or with the test values when
//      EXPO_PUBLIC_DISTRIBUTION is 'test' (set by eas.json's `test` profile)
//
//  2) NOTES
//    The test values live here rather than in src/constants.ts because this file runs in Node
//    at build time, before the app exists; src/constants.ts is the app's own constants file.
//    The test app has its own signing key on EAS (created on its first build) and its own
//    saved snapshot on the phone. Copied from rs7-bridgequiz-native — keep the two parallel.
//
//  3) CHANGE HISTORY
//    2026-12-23 — new: copied from rs7-bridgequiz-native with this app's names
//==============================================================================================

import type { ConfigContext, ExpoConfig } from 'expo/config'

const TEST_DISTRIBUTION = 'test'
const TEST_NAME = 'rs7 Bridge Tracker (test)'
const TEST_PACKAGE = 'com.richardstuart007.rs7bridgetrackernative.test'
const TEST_SCHEME = 'rs7bridgetrackernative-test'

export default function appConfig(context: ConfigContext): ExpoConfig {
  const config = context.config as ExpoConfig
  const isTestBuild = process.env.EXPO_PUBLIC_DISTRIBUTION === TEST_DISTRIBUTION
  if (!isTestBuild) return config

  //
  //  Only the identity changes; every other setting stays as in app.json
  //
  const testConfig: ExpoConfig = {
    ...config,
    name: TEST_NAME,
    scheme: TEST_SCHEME,
    android: { ...config.android, package: TEST_PACKAGE }
  }
  return testConfig
}
