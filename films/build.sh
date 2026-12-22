#!/bin/sh
# Rebuild one film:  sh films/build.sh plates|plates-sm
# Four processes draw a quarter each; needs python3 with numpy, scipy, opencv-python and Pillow, plus ffmpeg.
# A film that is already online needs a new name when it changes: browsers keep the old one for 30 days.
set -e
cd "$(dirname "$0")"; n=$1; P=../public/films; mkdir -p out; py=${PY:-python3}
k=wide; size=1728:558; still=49 crf=30; [ "$n" = plates-sm ] && k=tall size=780:476 still=42 crf=32
for q in 0 1 2 3; do $py hero.py $k part $q & done; wait
for q in 0 1 2 3; do echo "file '$n.$q.mkv'"; done > out/$n.txt
ffmpeg -v error -y -f concat -safe 0 -i out/$n.txt -c copy out/$n.mkv
ffmpeg -v error -y -i out/$n.mkv -an -vf scale=$size:flags=lanczos -c:v libx264 -preset slow -crf $crf -g 120 -pix_fmt yuv420p -movflags +faststart $P/$n.mp4
ffmpeg -v error -y -i out/$n.mkv -an -vf scale=$size:flags=lanczos -c:v libsvtav1 -preset 6 -crf 48 -g 120 -pix_fmt yuv420p -movflags +faststart $P/$n-av1.mp4
# the still is the first frame, so the film can take over from it unseen
ffmpeg -v error -y -i out/$n.mkv -vf scale=$size:flags=lanczos -frames:v 1 out/$n.png
$py -c "
from PIL import Image
i=Image.open('out/$n.png').convert('RGB'); i.save('$P/$n.webp',quality=66,method=6); i.save('$P/$n.avif',quality=$still,speed=2)"
