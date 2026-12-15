# Makar’s Adventures — Native Fullscreen 1.0
Independent Capacitor 8 iOS beta. The current Render PWA is not replaced. The native wrapper bundles local game files; it does not point WKWebView at a remote live website.
 
## Build
On macOS with Xcode 26+ and Node 22+, from the repo root run `bash native-ios/build-ios.sh`. This assembles the same verified game sources as Render, prepares a native-only copy, creates/syncs the Xcode project, and attempts an unsigned Simulator build. Then `cd native-ios && npx cap open ios` to run from Xcode. The npm dependency lock and generated iOS project must be reviewed and committed before production release.

## Fullscreen
Capacitor 8 SystemBars hidden at startup; Info.plist sets UIStatusBarHidden and UIViewControllerBasedStatusBarAppearance. WKWebView keeps viewport-fit=cover and native inset handling. PWA recovery UI is disabled only in the copied native bundle. Actual status bar, notch, bottom safe area and Control Center transitions must be verified on a device. iOS system gestures remain available.

## Safety and remaining work
No signing certificates, Apple ID credentials or paid accounts are created. Simulator build cannot be installed on a physical iPhone. Bundle identifier is provisional. Device build requires Apple signing; TestFlight requires Apple Developer Program. PWA localStorage does not automatically migrate into the native app. Save import/sync and server API/CORS compatibility for the native origin require dedicated testing before migrating a player's progress. Do not delete the PWA or reset its data.
