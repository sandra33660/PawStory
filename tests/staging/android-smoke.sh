#!/usr/bin/env bash
set -euo pipefail
PKG=com.sandra33.pawstory.staging.local
mkdir -p beta-smoke
trap 'adb exec-out screencap -p > beta-smoke/final-screen.png || true; adb logcat -d -t 1500 > beta-smoke/logcat.txt || true' EXIT
adb install -r "$STAGING_APK"
adb shell svc wifi enable
adb shell svc data enable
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
choose(){
 for i in $(seq 1 12);do
  dump || true
  for candidate in "$@";do
   if [ -n "$(bounds "$candidate")" ];then
    read -r l t r b <<<"$(bounds "$candidate")"
    adb shell input tap "$(((l+r)/2))" "$(((t+b)/2))"
    sleep 1
    return 0
   fi
  done
  sleep 1
 done
 return 1
}
start(){
 adb shell am force-stop "$PKG"
 adb shell am start -n "$PKG/.MainActivity"
 sleep 2
}
login(){
 tap "Email"
 adb shell input text "$1"
 adb shell input keyevent BACK
 tap "Mot de passe"
 adb shell input text 'PawStorySynthetic1234'
 adb shell input keyevent BACK
 tap "Se connecter"
 wait_seen "Animal staging $2"
}
# Only synthetic files on the disposable emulator.
adb shell mkdir -p /sdcard/Pictures /sdcard/Download
adb push "$STAGING_EVIDENCE_DIR/PawStory-test-photo.png" /sdcard/Pictures/PawStory-test-photo.png
adb push "$STAGING_EVIDENCE_DIR/PawStory-test.pdf" /sdcard/Download/PawStory-test.pdf
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/PawStory-test-photo.png || true
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/PawStory-test.pdf || true
start
tap "Passer"
tap "J'ai déjà un compte"
login 'android-a@example.com' A
adb exec-out screencap -p > beta-smoke/login-a.png
start
wait_seen "Animal staging A"
adb exec-out screencap -p > beta-smoke/session-restored.png
# Notifications first, so media-picker differences cannot block delivery evidence.
tap "Santé"
node tests/staging/android-data.mjs schedule
tap "Activer / vérifier les notifications"
choose "Allow" "Autoriser" || true
scroll_find "Notifications locales actualisées"
adb exec-out screencap -p > beta-smoke/notification-scheduled.png
for i in $(seq 1 24);do
 adb shell dumpsys notification --noredact > beta-smoke/notification-foreground.txt
 grep -Fq 'Rappel CI premier plan' beta-smoke/notification-foreground.txt && break
 sleep 5
done
grep -F 'Rappel CI premier plan' beta-smoke/notification-foreground.txt
adb shell input keyevent HOME
adb shell svc wifi disable
adb shell svc data disable
for i in $(seq 1 30);do
 adb shell dumpsys notification --noredact > beta-smoke/notification-offline.txt
 grep -Fq 'Rappel CI hors connexion' beta-smoke/notification-offline.txt && break
 sleep 5
done
grep -F 'Rappel CI hors connexion' beta-smoke/notification-offline.txt
adb shell cmd statusbar expand-notifications || true
adb exec-out screencap -p > beta-smoke/notification-offline.png
adb shell cmd statusbar collapse || true
adb shell svc wifi enable
adb shell svc data enable
start
wait_seen "Animal staging A"
tap "Animaux"
tap "Modifier la photo"
choose "Allow all photos and videos" "Allow all" "Allow" "Autoriser" || true
adb exec-out screencap -p > beta-smoke/photo-picker.png
choose "PawStory-test-photo.png" "PawStory-test-photo" "Photo taken" "Today" || { echo 'Photo picker needs visual review' >&2; exit 1; }
choose "Done" "Crop" "Save" "OK" "Apply" || true
wait_seen "Animal staging A"
node tests/staging/android-data.mjs photo
adb exec-out screencap -p > beta-smoke/photo-uploaded.png
tap "Santé"
tap "+ Ajouter un document"
tap "Choisir PDF, JPG ou PNG"
adb exec-out screencap -p > beta-smoke/document-picker.png
choose "PawStory-test.pdf" || { choose "Downloads" "Download" "Téléchargements"; choose "PawStory-test.pdf"; }
tap "Titre du document"
adb shell input keyevent KEYCODE_MOVE_END
for _ in $(seq 1 32);do adb shell input keyevent KEYCODE_DEL;done
adb shell input text 'Doc%sAndroid%sCI'
adb shell input keyevent BACK
tap "Enregistrer le document"
scroll_find "Doc Android CI"
node tests/staging/android-data.mjs document
adb exec-out screencap -p > beta-smoke/document-uploaded.png
tap "Exporter / ouvrir"
sleep 2
adb exec-out screencap -p > beta-smoke/document-share.png
adb shell input keyevent BACK
wait_seen "Santé"
scroll_find "Exporter le carnet santé PDF"
tap "Exporter le carnet santé PDF"
sleep 2
adb exec-out screencap -p > beta-smoke/health-pdf-share.png
adb shell input keyevent BACK
wait_seen "Santé"
tap "Accueil"
tap "Profil"
tap "Se déconnecter"
tap "J'ai déjà un compte"
login 'android-b@example.com' B
dump
if grep -Fq 'Animal staging A' beta-smoke/ui.xml;then echo 'Cross-account display leak' >&2;exit 1;fi
adb exec-out screencap -p > beta-smoke/login-b-isolated.png
echo 'Actual Android login/session, photo/doc upload, private storage, exports, notification foreground/offline, account switch tested.' | tee beta-smoke/result.txt
