#!/usr/bin/env bash
# Fail immediately if no correctly created 16 KB AVD; do not silently substitute a standard image.
set -euo pipefail
E="$RUNNER_TEMP/paw-aab-evidence"
mkdir -p "$E"
printf 'ANDROID_AVD_HOME=%s\n' "${ANDROID_AVD_HOME:?runner must set AVD home}" | tee "$E/avd-home.txt"
"$ANDROID_HOME/emulator/emulator" -list-avds | tee "$E/avds.txt"
grep -Fx paw16k "$E/avds.txt"
test -f "$ANDROID_AVD_HOME/paw16k.ini"
CONFIG="$ANDROID_AVD_HOME/paw16k.avd/config.ini"
test -f "$CONFIG"
grep -E '^(image.sysdir.1|tag.id|abi.type|hw.cpu.arch)=' "$CONFIG" | tee "$E/avd-config.txt"
grep -F 'google_apis_ps16k' "$E/avd-config.txt"
grep -F 'android-36' "$E/avd-config.txt"
grep -F 'x86_64' "$E/avd-config.txt"
