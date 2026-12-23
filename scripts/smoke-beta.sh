#!/usr/bin/env bash
set -euo pipefail
PKG=com.sandra33.pawstory.beta.carnet.places
mkdir -p beta-smoke
trap 'adb exec-out screencap -p > beta-smoke/final-screen.png || true; adb logcat -d -t 1500 > beta-smoke/logcat.txt || true' EXIT
adb install -r dist-beta/PawStory-CarnetLieux.apk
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
start
tap "Lieux"
wait_seen "Sorties et lieux"
tap "Hôtels acceptant les animaux"
scroll_find "Ville, zone ou lieu de recherche"
tap "Ville, zone ou lieu de recherche"
adb shell input text 'Bordeaux'
wait_seen "Bordeaux"
adb shell input keyevent BACK
wait_seen "Lieux"
scroll_find "Recherche Google Maps : hôtel pour voyageurs acceptant les animaux de compagnie Bordeaux"
adb exec-out screencap -p > beta-smoke/hotel-query.png
cp beta-smoke/ui.xml beta-smoke/hotel-query.xml
go_top
tap "Pensions / garde d’animaux"
scroll_find "Recherche Google Maps : pension pour animaux garde chiens chats hôtel animalier Bordeaux"
adb exec-out screencap -p > beta-smoke/boarding-query.png
cp beta-smoke/ui.xml beta-smoke/boarding-query.xml
go_top
tap "Restaurants acceptant les animaux"
scroll_find "Recherche Google Maps : restaurant acceptant les animaux de compagnie Bordeaux"
adb exec-out screencap -p > beta-smoke/restaurant-query.png
go_top
tap "Locations de vacances acceptant les animaux"
scroll_find "Recherche Google Maps : location de vacances pour voyageurs acceptant les animaux de compagnie Bordeaux"
adb exec-out screencap -p > beta-smoke/rental-query.png
# Verify actual Android VIEW intent from the UI; the emulator is offline,
# so we deliberately do not pretend to fetch or guarantee provider results.
go_top
tap "Hôtels acceptant les animaux"
scroll_find "Chercher des pistes dans Google Maps"
adb logcat -c
tap "Chercher des pistes dans Google Maps"
sleep 3
adb logcat -d -s ActivityTaskManager > beta-smoke/google-intent.txt
adb shell dumpsys activity activities > beta-smoke/google-activity.txt
grep -F 'android.intent.action.VIEW' beta-smoke/google-intent.txt
grep -F 'www.google.com' beta-smoke/google-intent.txt
adb exec-out screencap -p > beta-smoke/google-opened.png
# External provider is intentionally tested in a fresh PawStory session.
start
tap "Lieux"
tap "Pensions / garde d’animaux"
scroll_find "Ville, zone ou lieu de recherche"
tap "Ville, zone ou lieu de recherche"
adb shell input text 'Bordeaux'
wait_seen "Bordeaux"
adb shell input keyevent BACK
wait_seen "Lieux"
scroll_find "Recherche Google Maps : pension pour animaux garde chiens chats hôtel animalier Bordeaux"
scroll_find "Ouvrir la localité sur OpenStreetMap"
adb logcat -c
tap "Ouvrir la localité sur OpenStreetMap"
sleep 3
adb logcat -d -s ActivityTaskManager > beta-smoke/osm-intent.txt
adb shell dumpsys activity activities > beta-smoke/osm-activity.txt
grep -F 'android.intent.action.VIEW' beta-smoke/osm-intent.txt
grep -F 'www.openstreetmap.org' beta-smoke/osm-intent.txt
adb exec-out screencap -p > beta-smoke/osm-opened.png
# External provider is intentionally tested in a fresh PawStory session.
start
tap "Lieux"
tap "Pensions / garde d’animaux"
scroll_find "Ville, zone ou lieu de recherche"
tap "Ville, zone ou lieu de recherche"
adb shell input text 'Bordeaux'
wait_seen "Bordeaux"
adb shell input keyevent BACK
wait_seen "Lieux"
scroll_find "Recherche Google Maps : pension pour animaux garde chiens chats hôtel animalier Bordeaux"
tap "Noter moi-même un lieu à vérifier"
scroll_find "NOUVEAU LIEU"
tap "Nom du lieu"
adb shell input text 'Pension%sdemo%sCI'
adb shell input keyevent BACK
scroll_find "Enregistrer ce lieu privé"
tap "Enregistrer ce lieu privé"
scroll_find "Pension demo CI"
adb exec-out screencap -p > beta-smoke/boarding-saved.png
start
tap "Lieux"
tap "Mes lieux"
scroll_find "Pension demo CI"
adb exec-out screencap -p > beta-smoke/boarding-persisted.png
scroll_find "Lieu de démonstration (fictif)"
adb exec-out screencap -p > beta-smoke/previous-place-preserved.png
echo 'Four distinct visible queries checked, Google Maps and OSM Android VIEW intents sent offline, boarding saved and persisted, previous example preserved.' | tee beta-smoke/result.txt
