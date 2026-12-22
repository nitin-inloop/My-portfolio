"""A song under the film, cut to its picture.
python3 songs.py aura  ->  public/sound-aura.wav   the film as it is: the voice, then the drop
python3 songs.py tape  ->  public/sound-tape.wav   the first film, 38 seconds without the voice (its effects are read from commit 481c6fb)

The same goes for the other sheets in songs/cuts.json (heavenly: the first film, cool: the film with the voice). The sheet says how fast each one runs, where its first bar falls, how far it has
to be tuned to sit with the effects, and which of its beats plays when. A beat of the film is half a second, a bar two seconds."""
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile

NAME = sys.argv[1]
SHEETS = json.load(open("songs/cuts.json")); SHEET = SHEETS[NAME]
if "like" in SHEET: SHEET = {**SHEETS[SHEET["like"]], **SHEET}

# ---------------------------------------------------------------- the effects: music.py, without its own score
MARK = "# ---------------------------------------------------------------- sound on picture"
code = subprocess.run(["git", "show", SHEET["effects"] + ":./music.py"], capture_output=True, check=True, text=True).stdout if SHEET.get("effects") else open("music.py").read()
score, picture = code.split(MARK)
if SHEET.get("effects"):                                                          # the jobs come in another order now than in that commit
    row = lambda c: next(l for l in c.split("\n") if l.startswith("JOBS = ")); picture = picture.replace(row(picture), row(open("music.py").read()))
if SHEET.get("silent"):                                                           # the film from the eye on, without the voice, and with the longer end
    VOICE_FROM = "# ---------------------------------------------------------------- before the film"
    a, b = picture.index(VOICE_FROM), picture.index("# ---------------------------------------------------------------- the desk"); picture = picture[:a] + "hit(0.03, 0.75)\n" + picture[b:]
    score = score.replace('PRE, END = CUES["pre"], CUES["end"]', 'PRE, END = 0.0, CUES["end"] + CUES["hold"]')
SR_ = 48000
M = {"__name__": "effects"}
exec(compile(score, "music.py", "exec"), M)
for bus in ("drums", "bass", "keys", "pads", "fx", "room", "hall"): M[bus].x[:] = 0
M["kicks"].clear()
if not SHEET.get("bells", 0.6):                                                  # a song with a tune of its own: ours keeps quiet
    for tune in ("bell", "pluck"): M[tune] = lambda f, d=0.6, *a, **k: np.zeros(int(SR_ * d))
exec(compile(picture, "music.py", "exec"), M)
if SHEET.get("silent"): del M["speech"]
SR, N, PRE = M["SR"], M["N"], M.get("PRE", 0.0)
END = N / SR - PRE
clock = np.arange(N) / SR - PRE                                               # the film's time, sample by sample
hp, shelf, reverb = M["hp"], M["shelf"], M["reverb"]
def low(x, f, order=4): return sosfiltfilt(butter(order // 2, f, "low", fs=SR, output="sos"), x, axis=0)
def curve(points): p = np.array(points, float); return np.interp(clock, p[:, 0], p[:, 1])
def db(x): return 10 ** (np.asarray(x) / 20)

# ---------------------------------------------------------------- the song, brought to 120 beats a minute and into D minor
def song():
    pace = 120 / SHEET["bpm"]; tune = 2 ** (SHEET.get("tune", 0) / 12)
    f = f"adelay=1000:all=1,atrim=start={SHEET['first'] + 1},asetpts=PTS-STARTPTS,rubberband=tempo={pace}:pitch={tune}:transients=crisp:pitchq=quality:channels=together"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", SHEET["file"], "-af", f, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).astype("f8")

def lay(src):
    """[film beat, song beat, beats, dB]: each piece fades in over 4 ms and gives way to the next in 12"""
    out = np.zeros((N + SR * 4, 2))
    for at, beat, beats, gain in SHEET["cuts"]:
        a = int(round((at * 0.5 + PRE) * SR)); b = int(round(beat * 0.5 * SR)); n = int(round(beats * 0.5 * SR)); more = int(0.012 * SR); lead = int(0.004 * SR)
        lead = min(lead, a, b); x = src[b - lead:b + n + more].copy(); 
        if lead: x[:lead] *= np.linspace(0, 1, lead)[:, None]
        x[-more:] *= np.linspace(1, 0, more)[:, None]
        m = min(len(x), len(out) - a + lead); out[a - lead:a - lead + m] += x[:m] * db(gain)
    return out[:N]

def closed(x, points):
    """a low-pass that opens and shuts: `points` are [film second, Hz]"""
    steps = np.geomspace(180, 18000, 14); want = np.log(np.exp(np.interp(clock, [p[0] for p in points], [np.log(p[1]) for p in points]))); g = np.log(steps); out = np.zeros_like(x)
    for i, f in enumerate(steps):
        w = np.clip(1 - np.abs(want - g[i]) / (g[1] - g[0]), 0, 1)
        if i == len(steps) - 1: w = np.where(want >= g[-1], 1, w)
        if w.any(): out += (x if f > 17000 else low(x, f)) * w[:, None]
    return out

# ---------------------------------------------------------------- the desk
def effects():
    """whooshes, hits and clicks; their low end leaves while the song's own is running"""
    x = M["drums"].x * 0.92 + hp(M["keys"].x, 180) * SHEET.get("bells", 0.6) + M["fx"].x + (hp(M["bed"].x, 30) * np.interp(np.arange(len(M["bed"].x)) / SR - PRE, [SHEET.get("bed_until", 0) - 0.4, SHEET.get("bed_until", 0)], [1, "bed_until" not in SHEET])[:, None] if "bed" in M else 0)
    x += reverb(hp(M["room"].x, 160), 0.7, 200, 9000) * 0.9 + reverb(hp(M["hall"].x, 200), 3.0, 240, 7000, 0.025) * 0.95
    x = shelf(shelf(hp(x, 30), 85, -4, False), 4200, 2, True)[:N]; full = curve([[a + d, v] for a, z in SHEET["full"] for a, d, v in ((a, -0.05, 0), (a, 0.12, 1), (z, -0.05, 1), (z, 0.05, 0))])[:, None]
    return (x * (1 - full) + hp(x, 120) * full) * db(curve(SHEET["effects_level"]))[:, None]

def master():
    """the last thing is the way out: `fade` says from which second, and how steeply, everything goes down to nothing"""
    s = closed(lay(song()), SHEET["open"]) * db(curve(SHEET["level"]))[:, None]; e = effects()
    lev = np.sqrt(low((e ** 2).mean(1), 12, 2).clip(1e-9)); s *= (1 / (1 + (lev / 0.25) ** 2) ** 0.18)[:, None]       # a hit pushes the song back for a moment
    for at in SHEET["punch"]:                                                 # a card lands: the song catches its breath, then a kick
        g = np.ones(N); a, b = int((at + PRE - 0.1) * SR), int((at + PRE - 0.006) * SR); g[a:b] = 0.12; s *= np.convolve(np.pad(g, 96, "edge"), np.ones(193) / 193, "valid")[:, None]
        i = int((at + PRE) * SR); x = np.tanh(M["kick"](1.3) * 1.6) * SHEET.get("punch_kick", 0.62); s[i:i + len(x)] = s[i:i + len(x)] * (1 - 0.6 * np.exp(-np.arange(len(x)) / SR / 0.09))[:, None] + x[:, None]
    s = shelf(s, 85, SHEET.get("low_shelf", 0), False)
    mix = (e + s)
    if "under" in M: mix *= db(-8 * M["under"][:N, None])                      # everything makes way for the voice
    out, bend = SHEET.get("fade", [END - 0.8, 1.2]); g = np.cos(np.clip((clock - out) / (END - 0.03 - out), 0, 1) * np.pi / 2) ** bend
    lev = np.sqrt(low((mix ** 2).mean(1), 9, 2).clip(1e-9)); mix *= np.where(lev > 0.25, (lev / 0.25) ** -0.3, 1)[:, None] * g[:, None]
    return (mix + M["speech"]()[:N] * M["VOICE"] if "speech" in M else mix), s, e

if __name__ == "__main__":
    m, s, e = master(); loud, limit = M["loud"], M["limit"]; g = 10 ** ((-14 - loud(m)) / 20)
    for _ in range(5): y = limit(1.05 * np.tanh(m * g / 1.05)); g *= 10 ** ((-14 - loud(y)) / 20)
    print(NAME, "LUFS", round(loud(y), 2), "peak", round(20 * np.log10(np.abs(y).max()), 2), "seconds", N / SR)
    r = lambda x, a, b: round(20 * np.log10(np.sqrt((x[int((a + PRE) * SR):int((b + PRE) * SR)] ** 2).mean()) + 1e-6), 1)
    print("song / effects, dB:", {f"{a}-{b}": (float(r(s, a, b)), float(r(e, a, b))) for a, b in ((0, 2), (2, 6), (6, 11.5), (12, 16), (16, 22), (22, 25.5), (26, 32), (32, END - 0.6))})
    wavfile.write(f"public/sound-{NAME}.wav", SR, (y * 32767).astype("<i2"))
