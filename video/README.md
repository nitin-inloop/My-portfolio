# Showcase film

40 seconds, 1080 x 1920 at 60 frames, made with [Remotion](https://www.remotion.dev) from the site's own pictures, copy and shaders. The music and every sound are synthesised in `music.py`; the voice in the first five seconds is `voice/narrator.mp3`, made with ElevenLabs (voice "David - The Movie Trailer", model eleven_v4, text: "People wondered... where did he vanish? He was just busy... building."). What is said when stands in `src/cues.json`, and both the words on screen and the music follow it.

```
npm install
PY=python3 sh prepare.sh        # plates, grain, sound
npm run studio                  # look at it and change it
python3 render.py frames        # every frame; eight per frame where things move fast
python3 render.py film          # out/reel-9x16.mp4 closes into the dark it begins in, so it loops;
                                # out/linkedin-4x5.mp4 is 1080 x 1350 and holds the address at the end
```

Everything is a function of `t` in seconds, where 0 is the opening of the eye, after the voice; one beat is half a second. The storyboard is the list in `src/index.jsx`.
