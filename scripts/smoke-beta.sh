#!/usr/bin/env bash
set -euo pipefail
PKG=com.sandra33.pawstory.beta.carnet.safe
mkdir -p beta-smoke
trap 'adb logcat -d -t 1500 > beta-smoke/logcat.txt || true' EXIT
adb install -r dist-beta/PawStory-CarnetAdapte.apk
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
check_nav(){
 local mode="$1"
 wait_seen "Lieux"
 adb logcat -d -s ReactNativeJS > "beta-smoke/insets-$mode.txt"
 adb shell dumpsys window displays > "beta-smoke/system-$mode.txt"
 adb exec-out screencap -p > "beta-smoke/nav-$mode.png"
 grep -i "navigationBars" "beta-smoke/system-$mode.txt" | tail -10 || true
 python3 - "$HEIGHT" "$DENSITY" "$mode" <<'PY'
import json,re,sys,xml.etree.ElementTree as ET
height,density,mode=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
log=open(f'beta-smoke/insets-{mode}.txt').read()
rows=[json.loads(s) for s in re.findall(r'PawStory safe insets: (\{[^\n]*?\})',log)]
assert rows and not rows[-1]['keyboard'], 'keyboard still active or no native inset log'
last=rows[-1]; bottom=last['bottom']
# Android may already inset the app window, reporting bottom=0; check
# the physical system navigation bar independently through WindowManager.
limit=height-round(bottom*density/160)
frames=[]
for line in open(f'beta-smoke/system-{mode}.txt'):
 if 'navigationBars' not in line or 'visible=false' in line or 'mVisible=false' in line: continue
 m=re.search(r'(?:mFrame|frame)=(\[[^]]+\]\[[^]]+\]|Rect\([^)]*\))',line)
 if m:
  b=list(map(int,re.findall(r'-?\d+',m.group(1))))
  if len(b)==4 and b[3]>=height-2 and b[3]>b[1] and b[2]>b[0]:frames.append(b)
if frames:limit=min(limit,*[b[1] for b in frames])
assert bottom>0 or frames, f'No native bottom inset or independent navigation frame: {last}'
print(f'Physical navigation frames: {frames}; safe limit={limit}; raw bottom inset={bottom}')
root=ET.parse('beta-smoke/ui.xml')
for tab in ['Accueil','Animaux','Journal','Santé','Lieux']:
 nodes=[n for n in root.iter('node') if n.get('content-desc')==tab]
 assert nodes, 'tab absent '+tab
 bounds=list(map(int,re.findall(r'\d+',nodes[0].get('bounds',''))))
 assert len(bounds)==4 and bounds[3]>bounds[1] and bounds[3]<=limit+1,(mode,tab,bounds,limit,last)
 labels=[n for n in root.iter('node') if n.get('text')==tab]
 assert labels and any(int(re.findall(r'\d+',n.get('bounds',''))[3])<=limit+1 for n in labels),'label missing '+tab
 print(f'{mode} {tab}: {bounds} <= safe limit {limit}px')
print(f'{mode} measured insets {last}')
PY
 cp beta-smoke/ui.xml "beta-smoke/nav-$mode.xml"
}
switch_mode(){
 local mode="$1" overlay="com.android.internal.systemui.navbar.$1"
 adb shell cmd overlay enable-exclusive --category "$overlay"
 sleep 3
 adb shell cmd overlay list > "beta-smoke/overlay-$mode.txt"
 grep -F "[x] $overlay" "beta-smoke/overlay-$mode.txt"
 adb shell settings get secure navigation_mode | tee "beta-smoke/navigation-mode-$mode.txt"
}
start(){
 adb shell am force-stop "$PKG"
 adb shell am start -n "$PKG/.MainActivity"
 wait_seen "DEMO LOCALE"
 sleep 1
}
for mode in gestural threebutton;do
 switch_mode "$mode"
 start
 check_nav "$mode-home"
 adb exec-out screencap -p > "beta-smoke/home-$mode.png"
 tap "Lieux"
 wait_seen "Sorties et lieux"
 check_nav "$mode-places"
 scroll_find "Ville, zone ou lieu de recherche"
 adb exec-out screencap -p > "beta-smoke/placeholder-$mode.png"
 tap "Ville, zone ou lieu de recherche"
 adb shell input text 'Bordeaux'
 wait_seen "Bordeaux"
 adb logcat -d -s ReactNativeJS > "beta-smoke/keyboard-$mode.txt"
 grep -F '"keyboard":true' "beta-smoke/keyboard-$mode.txt"
 if grep -Fq 'content-desc="Lieux"' beta-smoke/ui.xml; then echo "Bottom tabs remain visible during keyboard input" >&2; exit 1; fi
 adb exec-out screencap -p > "beta-smoke/typing-$mode.png"
 adb shell input keyevent BACK
 wait_seen "Lieux"
 check_nav "$mode-keyboard-restored"
 scroll_find "Noter moi-même un lieu à vérifier"
 adb exec-out screencap -p > "beta-smoke/end-places-$mode.png"
 tap "Noter moi-même un lieu à vérifier"
 scroll_find "NOUVEAU LIEU"
 scroll_find "Nom du lieu"
 adb exec-out screencap -p > "beta-smoke/form-$mode.png"
done
tap "Santé"
wait_seen "Santé de"
tap "+ Ajouter un rappel"
scroll_find "NOUVEAU RAPPEL"
tap "Ex : Traitement du soir"
adb shell input text 'Test%ssafe%sCI'
adb shell input keyevent BACK
wait_seen "Test safe CI"
tap "Enregistrer"
scroll_find "Test safe CI"
adb exec-out screencap -p > beta-smoke/created.png
start
tap "Santé"
scroll_find "Test safe CI"
adb exec-out screencap -p > beta-smoke/persisted.png
adb shell settings put system font_scale 1.3
start
check_nav "threebutton-large-text"
adb exec-out screencap -p > beta-smoke/large-text.png
adb shell settings put system font_scale 1.0
echo 'Both navigation overlays verified; all five tabs and labels clear of measured insets. Places hint and typing, keyboard restoration, final scroll action, reminder save/restart, 130% text.' | tee beta-smoke/result.txt
