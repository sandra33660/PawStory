#!/usr/bin/env bash
set +e
bash tests/staging/android-photo-smoke.sh
P=$?
mv beta-smoke beta-photo
bash tests/staging/android-document-smoke.sh
D=$?
mv beta-smoke beta-document
mkdir -p beta-smoke
mv beta-photo beta-document beta-smoke/
echo "Photo exit: $P; document exit: $D" | tee beta-smoke/results.txt
[ "$P" = 0 ] && [ "$D" = 0 ]
