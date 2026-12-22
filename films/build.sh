#!/bin/sh
# Rebuild one film:  sh films/build.sh hero|hero-sm
# Four processes draw a quarter each; needs python3 with numpy, scipy, opencv-python and Pillow, plus ffmpeg.
set -e
cd "$(dirname "$0")"; n=$1; P=../public/films; mkdir -p out
k=wide; [ "$n" = hero-sm ] && k=tall
for q in 0 1 2 3; do python3 hero.py $k part $q & done; wait
for q in 0 1 2 3; do echo "file '$n.$q.mkv'"; done > out/$n.txt
ffmpeg -v error -y -f concat -safe 0 -i out/$n.txt -c copy out/$n.mkv
ffmpeg -v error -y -i out/$n.mkv -an -c:v libx264 -preset slow -crf 30 -g 120 -pix_fmt yuv420p -movflags +faststart $P/$n.mp4
ffmpeg -v error -y -i out/$n.mkv -an -c:v libsvtav1 -preset 6 -crf 48 -g 120 -pix_fmt yuv420p -movflags +faststart $P/$n-av1.mp4
# the still is the first frame, so the film can take over from it unseen
ffmpeg -v error -y -i out/$n.mkv -frames:v 1 out/$n.png
python3 -c "
from PIL import Image
i=Image.open('out/$n.png').convert('RGB'); i.save('$P/$n.webp',quality=66,method=6); i.save('$P/$n.avif',quality=49,speed=2)"
