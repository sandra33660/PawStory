#!/usr/bin/env bash
set +e
bash tests/staging/android-notification-smoke.sh
N=$?
adb shell svc wifi enable
adb shell svc data enable
mv beta-smoke beta-notification
bash tests/staging/android-media-smoke.sh
M=$?
mv beta-smoke beta-media
mkdir -p beta-smoke
mv beta-notification beta-media beta-smoke/
echo "Notification exit: $N; media exit: $M" | tee beta-smoke/results.txt
[ "$N" = 0 ] && [ "$M" = 0 ]
