#!/usr/bin/env bash
set -e
echo "=== Building دار المعارف المهدوية (Dar Al-Maarif Al-Mahdavia) APK ==="
npm install
npx cordova platform add android || true
npx cordova build android --debug
APK_PATH="platforms/android/app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK_PATH" ]; then
  cp "$APK_PATH" "./DarAlMaarifAlMahdavia-debug.apk"
  echo "SUCCESS! APK ready at: ./DarAlMaarifAlMahdavia-debug.apk"
fi
