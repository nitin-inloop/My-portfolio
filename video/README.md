# Showcase film

38 seconds, 1080 x 1920 at 60 frames, made with [Remotion](https://www.remotion.dev) from the site's own pictures, copy and shaders. The music and every sound are synthesised in `music.py`.

```
npm install
PY=python3 sh prepare.sh        # plates, grain, sound
npm run studio                  # look at it and change it
python3 render.py frames        # every frame; eight per frame where things move fast
python3 render.py film          # out/reel-9x16.mp4 ends on the first picture, so it loops;
                                # out/linkedin-4x5.mp4 is 1080 x 1350 and holds the address at the end
```

Everything is a function of `t` in seconds; one beat is half a second. The storyboard is the list in `src/index.jsx`.
