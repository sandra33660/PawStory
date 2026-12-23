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

start
tap "Passer"
tap "J'ai déjà un compte"
login 'android-a@example.com' A
adb exec-out screencap -p > beta-smoke/secure-login.png
start
wait_seen "Animal staging A"
adb exec-out screencap -p > beta-smoke/secure-session-restored.png
tap "Profil"
tap "Se déconnecter"
tap "J'ai déjà un compte"
tap "Email"
adb shell input text 'android-a@example.com'
adb shell input keyevent BACK
tap "Mot de passe oublié ?"
wait_seen "Vérifiez votre email"
node tests/staging/android-mail-link.mjs android-a@example.com recovery > "$RUNNER_TEMP/android-link.txt"
LINK="$(cat "$RUNNER_TEMP/android-link.txt")"
adb shell am start -a android.intent.action.VIEW -d "$LINK" "$PKG" >/dev/null
rm -f "$RUNNER_TEMP/android-link.txt"
wait_seen "Nouveau mot de passe"
adb exec-out screencap -p > beta-smoke/secure-recovery.png
tap "Nouveau mot de passe"
adb shell input text 'PawStoryResetSynthetic1234'
adb shell input keyevent BACK
tap "Confirmer le mot de passe"
adb shell input text 'PawStoryResetSynthetic1234'
adb shell input keyevent BACK
tap "Enregistrer le nouveau mot de passe"
wait_seen "J'ai déjà un compte"
node tests/staging/android-mail-link.mjs android-a@example.com check-password
tap "Créer mon compte"
tap "Email"
adb shell input text 'android-new@example.com'
adb shell input keyevent BACK
tap "Mot de passe"
adb shell input text 'PawStorySynthetic1234'
adb shell input keyevent BACK
tap "Créer mon compte"
wait_seen "Vérifiez votre email"
node tests/staging/android-mail-link.mjs android-new@example.com confirm > "$RUNNER_TEMP/android-link.txt"
LINK="$(cat "$RUNNER_TEMP/android-link.txt")"
adb shell am start -a android.intent.action.VIEW -d "$LINK" "$PKG" >/dev/null
rm -f "$RUNNER_TEMP/android-link.txt"
wait_seen "Ajoutez votre premier compagnon."
adb exec-out screencap -p > beta-smoke/secure-new-account.png
echo 'PASS real Android secure session restore, Mailpit PKCE recovery, password change and new account confirmation.' | tee beta-smoke/result.txt
