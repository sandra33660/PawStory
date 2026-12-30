#!/usr/bin/env bash
# Called only after actual API36/16KB page-size verification. No distribution or credentials.
set -euo pipefail
(
  cd android
  ./gradlew --no-daemon :app:bundleRelease --stacktrace --max-workers=2 -PreactNativeArchitectures=arm64-v8a,x86_64 -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=1g"
)
set -euo pipefail
mkdir -p "$RUNNER_TEMP/paw-aab-evidence"
E="$RUNNER_TEMP/paw-aab-evidence"
BT="$RUNNER_TEMP/bundletool.jar"
AAB=android/app/build/outputs/bundle/release/app-release.aab
curl --retry 3 -fLsS https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar -o "$BT"
printf '%s  %s\n' a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29 "$BT" | sha256sum -c
java -jar "$BT" validate --bundle="$AAB"
java -jar "$BT" dump manifest --bundle="$AAB" > "$E/manifest.xml"
java -jar "$BT" dump config --bundle="$AAB" | tee "$E/config.txt"
grep PAGE_ALIGNMENT_16K "$E/config.txt"
python tests/check-aab-candidate.py "$AAB" "$E/manifest.xml" | tee "$E/native-alignment.txt"
# Generate an ephemeral test-only identity for installing the derived APK.
# This key is unrelated to the Play signing/upload keys; never upload it or the APK.
KS="$RUNNER_TEMP/paw-ci-only.jks"
keytool -genkeypair -storetype JKS -keystore "$KS" -storepass android -alias pawci -keypass android -keyalg RSA -keysize 2048 -validity 30 -dname "CN=PawStory CI Test Only"
java -jar "$BT" build-apks --bundle="$AAB" --output="$RUNNER_TEMP/paw-candidate.apks" --mode=universal --ks="$KS" --ks-pass=pass:android --ks-key-alias=pawci --key-pass=pass:android
rm -f "$KS"
unzip -p "$RUNNER_TEMP/paw-candidate.apks" universal.apk > "$RUNNER_TEMP/paw-candidate.apk"
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose "$RUNNER_TEMP/paw-candidate.apk" | tee "$E/test-apk-signature.txt"
ZA="$ANDROID_HOME/build-tools/36.0.0/zipalign"
"$ZA" -c -P 16 -v 4 "$RUNNER_TEMP/paw-candidate.apk" > "$E/zipalign.txt"
tail -1 "$E/zipalign.txt"
sha256sum "$AAB" | tee "$E/aab-hash.txt"
