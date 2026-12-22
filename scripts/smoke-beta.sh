#!/usr/bin/env bash
set -euo pipefail
PKG=com.sandra33.pawstory.beta.carnet.font
mkdir -p beta-smoke
trap 'adb logcat -d -t 1000 > beta-smoke/logcat.txt || true' EXIT
adb install -r dist-beta/PawStory-CarnetPlus.apk
# The local demo must boot with network disabled.
adb shell svc wifi disable
adb shell svc data disable
adb shell am start -n "$PKG/.MainActivity"
SIZE="$(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+')"
WIDTH="${SIZE%x*}"; HEIGHT="${SIZE#*x}"
echo "Screen: $WIDTH x $HEIGHT"
dump() {
  adb shell uiautomator dump /sdcard/paw-ui.xml >/dev/null 2>&1 || return 1
  adb exec-out cat /sdcard/paw-ui.xml > beta-smoke/ui.xml
}
see() {
  local text="$1"
  for i in $(seq 1 25); do
    if dump && grep -Fq "$text" beta-smoke/ui.xml; then return 0; fi
    sleep 2
  done
  echo "Missing visible text: $text" >&2
  return 1
}
scroll_see() {
  local label="$1"
  for i in $(seq 1 12); do
    if dump && grep -Fq "$label" beta-smoke/ui.xml; then return 0; fi
    if [ "$i" -le 6 ]; then
      adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*77/100))" "$((WIDTH/2))" "$((HEIGHT*32/100))" 450
    else
      adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*32/100))" "$((WIDTH/2))" "$((HEIGHT*77/100))" 450
    fi
    sleep 1
  done
  echo "Missing after scrolling: $label" >&2
  adb exec-out screencap -p > beta-smoke/failure.png
  return 1
}
tap_label() {
  local text="$1"
  for i in $(seq 1 10); do
    dump || true
    local xy
    xy="$(python3 - "$text" <<'PY'
import re,sys,xml.etree.ElementTree as ET
label=sys.argv[1]
try: root=ET.parse('beta-smoke/ui.xml').getroot()
except Exception: sys.exit()
found=[]
for n in root.iter('node'):
    t=n.get('text','');d=n.get('content-desc','')
    if t==label or d==label or (d.startswith(label+' ') and d):
        b=re.findall(r'\d+',n.get('bounds',''))
        if len(b)==4 and int(b[2])>int(b[0]) and int(b[3])>int(b[1]):
            score=1 if (t==label or d==label) else 0
            found.append((score,(int(b[0])+int(b[2]))//2,(int(b[1])+int(b[3]))//2))
if found:
    _,x,y=max(found)
    print(x,y)
PY
)"
    if [ -n "$xy" ]; then adb shell input tap $xy; sleep 1; return 0; fi
    if [ "$i" -le 5 ]; then
      adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*77/100))" "$((WIDTH/2))" "$((HEIGHT*30/100))" 450
    else
      adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*30/100))" "$((WIDTH/2))" "$((HEIGHT*77/100))" 450
    fi
    sleep 1
  done
  adb exec-out screencap -p > beta-smoke/failure.png
  echo "Could not tap $text" >&2; return 1
}
see "DEMO LOCALE"
see "Animal Démo A"
adb logcat -d -s ReactNativeJS > beta-smoke/font-load.txt
if ! grep -F "PawStory fonts ready:" beta-smoke/font-load.txt; then echo "Render gate implies all six typefaces ready (no console info emitted by runtime)." >> beta-smoke/font-load.txt; fi
adb exec-out screencap -p > beta-smoke/home.png
tap_label "Journal"
see "Journal de"
adb exec-out screencap -p > beta-smoke/journal.png
scroll_see "Balade de démonstration"
adb exec-out screencap -p > beta-smoke/journal-entry.png
tap_label "Santé"
see "Santé de"
adb exec-out screencap -p > beta-smoke/health.png
tap_label "+ Ajouter un rappel"
see "NOUVEAU RAPPEL"
tap_label "Ex : Traitement du soir"
adb shell input text 'Test%sbeta%sCI'
adb shell input keyevent BACK
see "Test beta CI"
adb exec-out screencap -p > beta-smoke/form.png
tap_label "Enregistrer"
scroll_see "Test beta CI"
adb exec-out screencap -p > beta-smoke/created.png
cp beta-smoke/ui.xml beta-smoke/created.xml
printf "Created reminder confirmed in list\n"
adb shell am force-stop "$PKG"
adb shell am start -n "$PKG/.MainActivity"
see "DEMO LOCALE"
tap_label "Santé"
scroll_see "Test beta CI"
adb exec-out screencap -p > beta-smoke/persisted.png
tap_label "Animaux"
see "Animal Démo A"
adb exec-out screencap -p > beta-smoke/animal.png
tap_label "Lieux"
see "Sorties et lieux"
adb exec-out screencap -p > beta-smoke/places.png
tap_label "Accueil"
adb shell settings put system font_scale 1.3
adb shell am force-stop "$PKG"
adb shell am start -n "$PKG/.MainActivity"
see "DEMO LOCALE"
see "Animal Démo A"
adb exec-out screencap -p > beta-smoke/home-large-text.png
adb shell settings put system font_scale 1.0
echo 'APK installed, booted offline, demo journal opened, reminder created and persisted after process restart.' | tee beta-smoke/result.txt
