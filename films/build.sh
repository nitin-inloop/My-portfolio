#!/bin/sh
# Rebuild one film:  sh films/build.sh cards|walk|hero|hero-sm
# Needs python3 with numpy, scipy, opencv-python and Pillow, plus ffmpeg and node.
set -e
cd "$(dirname "$0")"; mkdir -p out; n=$1; P=../public/films
case $n in
  hero|hero-sm)
    k=wide; [ "$n" = hero-sm ] && k=tall
    for q in 0 1 2 3; do python3 hero.py $k part $q & done; wait
    for q in 0 1 2 3; do echo "file '$n.$q.mkv'"; done > out/$n.txt
    ffmpeg -v error -y -f concat -safe 0 -i out/$n.txt -c:v libx264 -preset veryfast -crf 12 -pix_fmt yuv420p out/$n.mp4 ;;
  *) python3 $n.py ;;
esac
case $n in cards) at=3.4 v=36 h=23 ;; walk) at=6 v=47 h=28 ;; *) at=10.35 v=47 h=29 ;; esac
ffmpeg -v error -y -i out/$n.mp4 -an -c:v libx264 -preset slow -crf $h -g 120 -pix_fmt yuv420p -movflags +faststart $P/$n.mp4
ffmpeg -v error -y -i out/$n.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf $v -row-mt 1 -tile-columns 2 -deadline good -cpu-used 3 -g 120 -pix_fmt yuv420p $P/$n.webm
ffmpeg -v error -y -ss $at -i out/$n.mp4 -frames:v 1 -c:v libwebp -quality 74 $P/$n.webp
