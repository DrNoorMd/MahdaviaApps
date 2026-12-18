@echo off
echo === Building Dar Al-Maarif Al-Mahdavia APK ===
call npm install
call npx cordova platform add android
call npx cordova build android --debug
if exist platforms\android\app\build\outputs\apk\debug\app-debug.apk (
    copy platforms\android\app\build\outputs\apk\debug\app-debug.apk DarAlMaarifAlMahdavia-debug.apk
    echo SUCCESS! APK ready at DarAlMaarifAlMahdavia-debug.apk
)
pause
