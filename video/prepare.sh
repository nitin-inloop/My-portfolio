#!/bin/sh
# Bring together what the film is made of: pictures of the site, its hero film, the drawn plates, grain and sound.
# Needs ffmpeg and a Python (PY=...) with numpy, scipy and opencv.
set -e; cd "$(dirname "$0")"; py=${PY:-python3}
mkdir -p public/dust public/projects public/logos public/film
cp ../public/dust/*.webp public/dust/; cp ../public/projects/*.webp public/projects/; cp ../public/experience/*.webp public/logos/
cp node_modules/@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2 public/albert-sans.woff2
ffmpeg -y -v error -ss 4.6 -t 4 -i ../public/films/plates.mp4 -vf fps=30 -q:v 2 public/film/%03d.jpg
$py - <<'P'
import cv2, numpy as np
n = cv2.GaussianBlur(np.random.default_rng(9).normal(0, 1, (1920, 1080)).astype("f4"), (0, 0), .8); n /= n.std()
a = np.zeros((1920, 1080, 4), "u1"); a[..., :3] = (n > 0)[..., None] * 255; a[..., 3] = np.clip(np.abs(n) * 3.2, 0, 14); cv2.imwrite("public/grain.png", a)
P
PY=$py sh plates.sh
$py music.py
