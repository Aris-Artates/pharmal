#!/usr/bin/env bash
# Installs the app on the connected Android emulator and goes through it the way a shopper would.
# Leaves pictures in screenshots/. Usage: try-android-app.sh <file.apk>
set -euo pipefail

app=io.github.arisartates.pharmal
mkdir -p screenshots

picture() {
  adb exec-out screencap -p > "screenshots/$1.png"
}

screen() {
  adb exec-out uiautomator dump /dev/tty 2> /dev/null || true
}

# Waits until a piece of text is on the screen.
expect() {
  for _ in $(seq 60); do
    if screen | grep --quiet --fixed-strings -- "$1"; then
      echo "Found: $1"
      return
    fi
    sleep 1
  done
  picture failed
  adb logcat -d > screenshots/log.txt
  echo "Never saw: $1"
  adb logcat -d -s AndroidRuntime:E ReactNativeJS chromium | tail -60
  exit 1
}

# Taps the middle of the first thing with this text or label.
tap() {
  local box
  box=$(screen | grep --only-matching --perl-regexp "(text|content-desc)=\"$1\"[^>]*?bounds=\"\K\[\d+,\d+\]\[\d+,\d+\]" | head -1)
  read -r left top right bottom <<< "$(tr --squeeze-repeats '[],' ' ' <<< "$box")"
  adb shell input tap $(((left + right) / 2)) $(((top + bottom) / 2))
}

# A fresh emulator is busy, and its own programs can freeze. This keeps Android's message about that off the app.
# An app that freezes is then closed, so if it is this one, the check still fails.
adb shell settings put global hide_error_dialogs 1

adb shell cmd uimode night yes # the app has one look, so a phone in dark mode is the harder case
adb install "$1"
adb shell am start -W -n "$app/.MainActivity"
expect 'Find a medicine near Manila'
picture 1-search

# The top of the app is dark, so the clock and the battery on it have to be white.
if adb shell dumpsys window "$app" | grep 'apr=.*LIGHT_STATUS_BARS'; then
  echo 'The clock and the battery are black on a dark screen'
  exit 1
fi

# A link to a medicine opens in the app.
open_medicine() {
  adb shell am start -W -a android.intent.action.VIEW -d pharmal://medicine/paracetamol-500-mg-tablet "$app"
  expect '7 pharmacies have it near Manila'
}
open_medicine
picture 2-pharmacies

tap Filters
expect 'Show 7 pharmacies'
tap Generic
expect 'Show 6 pharmacies'
picture 3-filters
tap 'Show 6 pharmacies'
expect '6 pharmacies have it near Manila'

open_map() {
  tap Map
  expect 'Zoom in' # the map's own button, so its page inside the app is running
  sleep 10 # for the streets
}
open_map

# On a fresh emulator Google Play services updates itself, and Android then closes the apps that use it.
adb logcat -d > screenshots/log.txt
if grep "Killing .*$app.* in dying proc com.google.android.gms" screenshots/log.txt; then
  echo 'Google Play services closed the app, so the map gets another go'
  open_medicine
  open_map
fi
expect 'Zoom in' # still there, so nothing else closed the app
picture 4-map

adb logcat -d > screenshots/log.txt
if grep --after-context 30 'FATAL EXCEPTION' screenshots/log.txt; then exit 1; fi
echo 'All good'
