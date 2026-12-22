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

## With a song under it

`python3 songs.py aura` and `python3 songs.py tape` lay a phonk track under the film in place of its own score; whooshes, hits, clicks and the voice stay. `aura` belongs to the film as it is now (`public/sound-aura.wav`, 40 seconds), `tape` to the first one without the voice, whose effects are read from commit `481c6fb` (`public/sound-tape.wav`, 38 seconds). `songs/cuts.json` says which beat of the song plays on which beat of the film. Both tracks were made with Eleven Music (`eleven_music_v2_5`); the files themselves are not in the repository and belong in `songs/aura.mp3` and `songs/tape.mp3`.

`heavenly` (first film) and `cool` (film with the voice) are cut the same way to two songs supplied by the owner of the site, slowed from 130 and raised from 115.82 beats a minute to the film's 120. Those recordings are not in the repository either: `songs/heavenly.mp3`, `songs/cool.mp3`.

`cool-novoice` is `cool` without the narrator: 37 seconds, from the eye on, with 2.4 seconds more at the end (`hold` in `src/cues.json`) while the song fades out. Its picture is cut from `python3 render.py master`, which writes the 4:5 film with that longer end, close to lossless, so that small files can be made from it: frames 0 to 2399 with the voice, 324 to 2543 without.

## The dot

A second film, in `dot/`: the dot of the first i in Nitin jumps off its letter and the whole film is one take that follows it, with something under it on every beat, until it lands as the dot in nitin.vision. It has nothing to do with Remotion: `world.js` places everything and moves the camera as a function of the beat, `engine.js` draws a frame as the sum of twelve moments with three.js, `shoot.mjs` takes the frames and `sound.py` cuts a song to the picture and gives every contact its sound. Because it counts beats, each song runs at its own speed: 76 beats are 35.1 seconds at 130 (`heavenly`, by day) and 39.4 at 115.82 (`cool`, by night).

```
cd dot && npm install                                                      # three.js; shoot.mjs also needs Playwright
node shoot.mjs --look day --out sheet --scale .4 --samples 4 --at 0,16,34  # single beats, small
node shoot.mjs --look day --bpm 130 --out day --hits contacts.json         # every frame that is not there yet; --from and --to share the work
python3 sound.py heavenly contacts.json heavenly.wav                       # or: cool; the songs belong in ../songs
```

`glyphs.json` holds the outlines of the letters that stand as solids; `glyphs.py` takes them out of the font.

## The wall

A third film, in `wall/`, about the site itself: eighty blocks, eight across and ten down, are a keyboard on which somebody types nitin.vision, stand up when Enter is pressed and become the site; then its projects, its experience, its achievements and the site on a phone. In the quiet part every block floats somewhere else on its own line of sight, so the words are whole from a single point only. The film is cut hard on the beat, and a shot can go back to an earlier moment of another scene.

`pics.js` prints what is on the blocks from `src/data.js` and the site's own pictures, `world.js` holds the scenes, the cameras and the list of shots, `engine.js` draws a frame as the mean of many looks, more of them where something moves quickly. By day three lamps, red, green and blue, make white together and every shadow has a colour; by night the pictures give the light. `site-wide.webp` and `site-phone.webp` are photographs of the site at 840 and 390 points wide. three.js is the one in `dot/node_modules`.

```
cd wall
node shoot.mjs --look day --out sheet --scale .4 --samples 4 --at 0.2,9,45        # single beats, small
for k in 0 1 2 3; do node shoot.mjs --look night --bpm 115.82 --out night --samples 8 --pages 1 --part $k/4 & done; wait   # every frame that is not there yet
python3 sound.py cool cool.wav                                                    # or: heavenly, with --look day --bpm 130
```
