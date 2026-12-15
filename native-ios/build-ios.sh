#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname -s)" != Darwin ]]; then echo "iOS requires macOS and Xcode 26+."; exit 1; fi
xcodebuild -version
unzip -oq makar-beta-6-test-update.zip
unzip -oq makar-beta-6-test-update-part2.zip
unzip -oq makar-beta-6.5.1-build-fix.zip
node ci/beta7-regression-fix.mjs
node ci/beta7-visual-polish.mjs
(cd puzzling-potions && npm ci && npm run format && npm run build && npm run test:build-output)
cd native-ios
# Install in this independent package only; the Render lockfile stays unchanged.
npm install --ignore-scripts
node prepare.mjs
if [[ ! -d ios/App ]]; then npx --no-install cap add ios; fi
npx --no-install cap sync ios
plist=ios/App/App/Info.plist
for key in UIStatusBarHidden UIViewControllerBasedStatusBarAppearance; do
 /usr/libexec/PlistBuddy -c "Set :$key true" "$plist" || /usr/libexec/PlistBuddy -c "Add :$key bool true" "$plist"
done
# Unsigned Simulator build: never use an unverified Apple signing identity.
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build/DerivedData CODE_SIGNING_ALLOWED=NO build
echo "Simulator app: native-ios/build/DerivedData/Build/Products/Debug-iphonesimulator/App.app"
