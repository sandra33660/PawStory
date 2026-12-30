#!/usr/bin/env bash
# CI-only derived APK; no real backend, no real sign-in, no Play upload.
set -euo pipefail
E="$RUNNER_TEMP/paw-aab-evidence"
mkdir -p "$E"
ADB=(adb -s emulator-5554)
capture() {
  "${ADB[@]}" logcat -d -t 3000 > "$E/runtime-logcat.txt" 2>&1 || true
  "${ADB[@]}" shell dumpsys activity activities > "$E/activity-state.txt" 2>&1 || true
  "${ADB[@]}" exec-out screencap -p > "$E/runtime-last-screen.png" 2>/dev/null || true
}
trap capture EXIT
"${ADB[@]}" shell getprop sys.boot_completed | tr -d '\r' | tee "$E/boot.txt"
grep -x 1 "$E/boot.txt"
"${ADB[@]}" shell getconf PAGE_SIZE | tr -d '\r' | tee "$E/page-size.txt"
grep -x 16384 "$E/page-size.txt"
"${ADB[@]}" shell getprop ro.build.version.sdk | tr -d '\r' | tee "$E/runtime-sdk.txt"
grep -x 36 "$E/runtime-sdk.txt"
# Build only after hardware, AVD and actual 16 KB runtime have been proven.
bash tests/build-ci-aab.sh
"${ADB[@]}" install "$RUNNER_TEMP/paw-candidate.apk" | tee "$E/install.txt"
grep -q Success "$E/install.txt"
"${ADB[@]}" shell am start -W -n com.sandra33660.pawstory/.MainActivity | tee "$E/launch.txt"
grep -q 'Status: ok' "$E/launch.txt"
dump() {
  local name="$1"
  "${ADB[@]}" shell uiautomator dump "/sdcard/$name.xml" >/dev/null &&
  "${ADB[@]}" pull "/sdcard/$name.xml" "$E/$name.xml" >/dev/null
}
for i in $(seq 1 16); do
  sleep 4
  dump start || continue
  grep -q 'Configuration Supabase manquante' "$E/start.xml" && break
done
test -s "$E/start.xml"
XY=$(python - "$E/start.xml" <<'PY'
import sys,re,xml.etree.ElementTree as ET
r=ET.parse(sys.argv[1]).getroot()
txt=lambda n:n.get('text','')+' '+n.get('content-desc','')
assert any('Configuration Supabase manquante' in txt(n) for n in r.iter('node')),'Expected offline placeholder, not a dev launcher'
n=next(n for n in r.iter('node') if 'Politique de confidentialité' in txt(n))
a,b,c,d=map(int,re.findall(r'\d+',n.get('bounds')))
print((a+c)//2,(b+d)//2)
PY
)
"${ADB[@]}" shell input tap $XY
for i in $(seq 1 8); do
  sleep 2
  dump privacy || continue
  grep -q 'Responsable du traitement' "$E/privacy.xml" && break
done
grep -q 'Politique de confidentialité' "$E/privacy.xml"
grep -q 'Responsable du traitement' "$E/privacy.xml"
"${ADB[@]}" exec-out screencap -p > "$E/privacy.png"
"${ADB[@]}" shell dumpsys activity activities | grep -F 'com.sandra33660.pawstory/.MainActivity' > "$E/foreground.txt"
printf '%s\n' 'API 36 actual 16 KB page size, derived signed candidate installed, launch and pre-login local privacy view passed.' | tee "$E/result.txt"
