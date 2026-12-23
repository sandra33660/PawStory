#!/usr/bin/env bash
set -euo pipefail
PKG=com.sandra33.pawstory.beta.carnet.radius
mkdir -p beta-smoke
trap 'adb exec-out screencap -p > beta-smoke/final-screen.png || true; adb logcat -d -t 1500 > beta-smoke/logcat.txt || true' EXIT
adb install -r dist-beta/PawStory-CarnetRayon.apk
adb shell svc wifi disable
adb shell svc data disable
SIZE="$(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+')"
WIDTH="${SIZE%x*}"; HEIGHT="${SIZE#*x}"
DENSITY="$(adb shell wm density | tail -1 | grep -oE '[0-9]+')"
dump(){
 adb shell uiautomator dump /sdcard/paw-ui.xml >/dev/null 2>&1 || return 1
 adb exec-out cat /sdcard/paw-ui.xml > beta-smoke/ui.xml
}
bounds(){
 python3 - "$1" <<'PY'
import re,sys,xml.etree.ElementTree as ET
label=sys.argv[1]
try: root=ET.parse('beta-smoke/ui.xml').getroot()
except Exception: sys.exit()
found=[]
for n in root.iter('node'):
 t=n.get('text','');d=n.get('content-desc','')
 if t==label or d==label or (label in t and t):
  b=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
  if len(b)==4 and b[2]>b[0] and b[3]>b[1]:
   score=2 if d==label else 1 if t==label else 0
   found.append((score,b[0],b[1],b[2],b[3]))
if found: print(*max(found)[1:])
PY
}
wait_seen(){
 local label="$1"
 for i in $(seq 1 16);do
  dump || true
  [ -n "$(bounds "$label")" ] && return 0
  sleep 1
 done
 echo "Missing visible: $label" >&2; return 1
}
scroll_find(){
 local label="$1"
 for i in $(seq 1 18);do
  dump || true
  [ -n "$(bounds "$label")" ] && return 0
  if [ "$i" -le 9 ];then
    adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*72/100))" "$((WIDTH/2))" "$((HEIGHT*31/100))" 450
  else
    adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*31/100))" "$((WIDTH/2))" "$((HEIGHT*72/100))" 450
  fi
  sleep 1
 done
 echo "Cannot scroll to $label" >&2; return 1
}
tap(){
 scroll_find "$1"
 read -r l t r b <<<"$(bounds "$1")"
 adb shell input tap "$(((l+r)/2))" "$(((t+b)/2))"
 sleep 1
}
go_top(){
 for _ in $(seq 1 4);do adb shell input swipe "$((WIDTH/2))" "$((HEIGHT*31/100))" "$((WIDTH/2))" "$((HEIGHT*72/100))" 450;done
}
start(){
 adb shell am force-stop "$PKG"
 adb shell am start -n "$PKG/.MainActivity"
 wait_seen "DEMO LOCALE"
 sleep 1
}
manual_center(){
 tap "Choisir un centre par coordonnées"
 tap "Latitude du centre"
 adb shell input text '44.837'
 adb shell input keyevent BACK
 wait_seen "Lieux"
 tap "Longitude du centre"
 adb shell input text '-0.579'
 adb shell input keyevent BACK
 wait_seen "Lieux"
 tap "Utiliser ce centre manuel"
 scroll_find "Centre manuel approximatif"
}
deny_location(){
 local choice=""
 for i in $(seq 1 20);do
  dump || true
  for candidate in "Don't allow" "Don’t allow" "Deny" "Ne pas autoriser";do
   if [ -n "$(bounds "$candidate")" ];then choice="$candidate";break;fi
  done
  [ -n "$choice" ] && break
  sleep 1
 done
 test -n "$choice"
 read -r l t r b <<<"$(bounds "$choice")"
 adb exec-out screencap -p > beta-smoke/permission-dialog.png
 adb shell input tap "$(((l+r)/2))" "$(((t+b)/2))"
 sleep 1
}
start
tap "Lieux"
wait_seen "Sorties et lieux"
scroll_find "25 km"
python3 - <<'PY'
import xml.etree.ElementTree as ET
r=ET.parse("beta-smoke/ui.xml")
assert any(n.get("content-desc")=="25 km" and n.get("selected")=="true" for n in r.iter("node")), "Default 25 km should be selected"
PY
adb exec-out screencap -p > beta-smoke/radius-default.png
tap "Utiliser ma position actuelle (approximative)"
deny_location
go_top
scroll_find "Position non autorisée"
adb exec-out screencap -p > beta-smoke/permission-denied.png
tap "Ville, zone ou lieu de recherche"
adb shell input text 'Bordeaux'
adb shell input keyevent BACK
wait_seen "Lieux"
scroll_find "Recherche Google Maps : parc chiens dans un rayon de 25 km autour de Bordeaux"
adb exec-out screencap -p > beta-smoke/city-fallback.png
manual_center
scroll_find "Recherche Google Maps : parc chiens dans un rayon de 25 km autour de 44.837, -0.579"
adb exec-out screencap -p > beta-smoke/manual-radius.png
tap "10 km"
scroll_find "Recherche Google Maps : parc chiens dans un rayon de 10 km autour de 44.837, -0.579"
adb exec-out screencap -p > beta-smoke/google-query-10km.png
scroll_find "Chercher des pistes dans Google Maps"
adb logcat -c
tap "Chercher des pistes dans Google Maps"
sleep 3
adb logcat -d -s ActivityTaskManager > beta-smoke/google-intent.txt
grep -F 'android.intent.action.VIEW' beta-smoke/google-intent.txt
grep -F 'www.google.com' beta-smoke/google-intent.txt
start
tap "Lieux"
scroll_find "Sans coordonnées"
adb exec-out screencap -p > beta-smoke/center-not-persisted.png
manual_center
tap "50 km"
scroll_find "Ouvrir la zone sur OpenStreetMap"
adb exec-out screencap -p > beta-smoke/osm-zone-50.png
adb logcat -c
tap "Ouvrir la zone sur OpenStreetMap"
sleep 3
adb logcat -d -s ActivityTaskManager > beta-smoke/osm-intent.txt
grep -F 'android.intent.action.VIEW' beta-smoke/osm-intent.txt
grep -F 'www.openstreetmap.org' beta-smoke/osm-intent.txt
start
tap "Lieux"
tap "Mes lieux"
manual_center
tap "10 km"
tap "Filtrer les lieux dans un rayon de 10 km"
scroll_find "1 trouvé(s) · 1 hors périmètre"
adb exec-out screencap -p > beta-smoke/filter-10-count.png
scroll_find "Lieu démo proche (fictif)"
adb exec-out screencap -p > beta-smoke/filter-10-near.png
scroll_find "Distance inconnue"
adb exec-out screencap -p > beta-smoke/filter-unknown.png
go_top
tap "25 km"
scroll_find "2 trouvé(s) · 0 hors périmètre"
adb exec-out screencap -p > beta-smoke/filter-25-count.png
scroll_find "Lieu démo éloigné (fictif)"
adb exec-out screencap -p > beta-smoke/filter-25-far.png
# Clear the center: the filter must reset without deleting any private rows.
go_top
tap "Effacer le centre"
scroll_find "Lieu démo éloigné (fictif)"
adb exec-out screencap -p > beta-smoke/filter-cleared.png
echo 'Radius selected; real permission denial and manual town/coordinates fallback; exact Google/OSM Android VIEW launch; local near/far/unknown filter recomputed at 10/25 km; centre not persisted and clearing preserves places.' | tee beta-smoke/result.txt
