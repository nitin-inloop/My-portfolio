#!/bin/sh
# Cuts the two NASA films. Put these in films/src first, both from images.nasa.gov:
#   saturn.mp4   "Ultimate Saturn V Launch with Enhanced Sound"
#   airglow.mp4  GSFC_20180124_m12825_ISS_Airglow
cd "$(dirname "$0")/src"; O=../out; mkdir -p $O; set -- 136.80 140.88 145.4
G="eq=contrast=1.06:saturation=.92,hqdn3d=3:2:6:4"
# $1..$3 = start of each launch shot
ffmpeg -v error -y -ss $1 -t 4 -i saturn.mp4 -ss $2 -t 4 -i saturn.mp4 -ss $3 -t 4 -i saturn.mp4 -filter_complex "
[0:v]crop=1840:1035:40:20,scale=1600:900,setsar=1,fps=30,trim=0:4,setpts=PTS-STARTPTS,$G,eq=brightness=-.07[a];
[1:v]crop=1840:1035:40:20,scale=1600:900,setsar=1,fps=30,trim=0:4,setpts=PTS-STARTPTS,$G[b];
[2:v]crop=1840:1035:40:20,scale=1600:900,setsar=1,fps=30,trim=0:4,setpts=PTS-STARTPTS,$G[c];
[a][b][c]concat=n=3:v=1[v]" -map '[v]' -an -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart $O/launch.mp4 &
# night Earth, 12 s with a one second dissolve so the loop has no seam
ffmpeg -v error -y -ss 6 -t 13 -i airglow.mp4 -filter_complex "[0:v]scale=1280:720,fps=30,hqdn3d=2:1.5:4:3,split[x][y];[x]trim=0:1,setpts=PTS-STARTPTS[h];[y]trim=1:13,setpts=PTS-STARTPTS[m];[m][h]xfade=transition=fade:duration=1:offset=11,trim=0:12[v]" -map '[v]' -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart $O/earth.mp4 &
wait
