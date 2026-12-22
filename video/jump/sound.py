"""The sound of the jump: a song at its own speed, cut to the storyboard, with his feet, his kicks and what they set off.
python3 sound.py heavenly|cool OUT.wav        (the songs belong in ../songs and are not in the repository)
The instruments are those of ../music.py; only its functions are taken, not its score."""
import ast, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt

HERE = Path(__file__).resolve().parent; name, target = sys.argv[1:3]
SHEET = {
    # cuts: film beat, song beat, beats. tune: semitones from D minor
    "heavenly": dict(file="heavenly.mp3", bpm=130.0, first=0.1538, tune=1, cuts=[(0, 24, 8), (8, 32, 32), (40, 16, 8), (48, 32, 28)], open=[(0, 18000)], level=[(0, 1), (7.8, 1), (8, 0), (39.8, 0), (40.2, 3.5), (47, 4), (47.9, 0)], fade=71.4, fx=1.0),
    "cool": dict(file="cool.mp3", bpm=115.82, first=-0.02, tune=0, cuts=[(0, 24, 8), (8, 32, 20), (28, 36, 12), (40, 0, 8), (48, 32, 28)], open=[(0, 18000)], level=[(0, -2.5), (7.8, -2), (8, 0), (39.8, 0), (40, 11), (41.2, 6), (43, 3), (46, 0.5), (48, 0)], fade=72.6, fx=0.9),
}[name]
BEATS = 76; SPB = 60 / SHEET["bpm"]; END = BEATS * SPB
M = {"np": np, "__name__": "tools"}; tree = ast.parse((HERE / "../music.py").read_text())
keep = [n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.FunctionDef, ast.ClassDef)) and getattr(n, "name", "") not in ("speech", "master", "echo")]
M |= {"SR": 48000, "PRE": 0.0, "END": END, "N": int(round(48000 * END)), "rng": np.random.default_rng(80)}; exec(compile(ast.Module(keep, []), "music.py", "exec"), M)
SR, N = M["SR"], M["N"]; fx, room, hall = M["Bus"](), M["Bus"](), M["Bus"](); M |= {"fx": fx, "room": room, "hall": hall}; R = np.random.default_rng(8)
tt, noise, band, fade, bell, tom, book, click, tick, boom, crash, sweep, hp, shelf, reverb = (M[k] for k in "tt noise band fade bell tom book click tick boom crash sweep hp shelf reverb".split())
SCALE = [62, 65, 67, 69, 72, 74, 77, 79]; pitch = lambda i, up=0: 440 * 2 ** ((SCALE[i % 8] + SHEET["tune"] + 12 * (up + i // 8) - 69) / 12)
low = lambda x, f, order=4: sosfiltfilt(butter(order // 2, f, "low", fs=SR, output="sos"), x, axis=0)
clock = np.arange(N) / SR / SPB; line = lambda p: np.interp(clock, [a for a, _ in p], [b for _, b in p]); db = lambda x: 10 ** (np.asarray(x) / 20)

def put(sig, b, g, pan=0.0, wet=0.0, far=0.0):
    fx.add(sig, b * SPB, g, pan)
    if wet: room.add(sig, b * SPB, g * wet, pan)
    if far: hall.add(sig, b * SPB, g * far, pan)
def air(b, beats, g, f, peak=0.96): x = sweep(beats * SPB, *f, peak=peak); fx.add(x, b * SPB - beats * SPB * peak, g); hall.add(x, b * SPB - beats * SPB * peak, g * 0.2)
def marimba(f):
    t = tt(0.5); return fade((np.sin(2 * np.pi * f * t) * np.exp(-t / 0.13) + 0.45 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.03)) * np.minimum(1, t / 0.0008), 0.0004, 0.05)
def thock(f=190, hard=1.0):                                                       # a key going down on its plate
    t = tt(0.16); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.022) + 0.5 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t / 0.009) + band(noise(0.16), 1400, 7000) * np.exp(-t / 0.004) * 0.9 * hard, 0.0004, 0.03)
def slap():
    t = tt(0.3); return fade(band(noise(0.3), 350, 5200) * (np.exp(-t / 0.018) + 0.25 * np.exp(-t / 0.08)) + np.sin(2 * np.pi * np.cumsum(120 + 140 * np.exp(-t / 0.015)) / SR) * np.exp(-t / 0.06) * 0.9, 0.0005, 0.04)
def hit(b, notes, g=1.0): put(boom(1.9), b, 0.62 * g); put(crash(), b, 0.4 * g, 0, 0, 0.4); put(slap(), b, 0.5 * g, 0, 0.4); [put(bell(pitch(i, 1)), b + 0.015 * k, 0.13 * g, (k - 1.5) * 0.3, 0.3, 0.8) for k, i in enumerate(notes)]

def foot(b, g=1.0, pan=0.0): put(slap(), b, 0.3 * g, pan, 0.3); put(tom(84), b, 0.42 * g, pan * 0.4); put(thock(150, 0.6), b, 0.3 * g, pan, 0.2)          # a sole coming down
def step(b, g=1.0, pan=0.0): put(click(), b, 0.28 * g, pan, 0.2); put(thock(210 + 40 * R.random(), 0.7), b, 0.36 * g, pan, 0.3)                          # and one while running
def hop(b, beats=0.5, g=0.2, up=True, pan=0.0): air(b, beats, g, (380, 4600) if up else (4600, 380), 0.8)
def triad(b, notes, g=0.17): [put(bell(pitch(i, 1)), b + 0.012 * k, g, (k - 1) * 0.45, 0.4, 0.9) for k, i in enumerate(notes)]
def effects():
    air(1.35, 0.9, 0.12, (300, 2400), 0.6); put(tom(60), 0.4, 0.2); [put(bell(pitch(i)), 1.5 + 0.03 * k, 0.12, (k - 1) * 0.4, 0.3, 1.2) for k, i in enumerate((0, 4, 7))]                    # the eye opens
    for k in range(11): put(marimba(pitch((0, 2, 3, 4, 2, 5, 3, 4, 6, 5, 7)[k], 1)), 0.95 + 0.05 * k, 0.1, -0.4 + 0.08 * k, 0.5, 0.6)
    for k in range(4): step(1.35 + 0.5 * k, 0.55 + 0.1 * k, -0.3 + 0.1 * k)
    foot(3.6, 0.5); [foot(b, 0.75 + 0.12 * k, (-0.2, 0.2, 0)[k]) or hop(b, 0.4, 0.1) for k, b in enumerate((5, 6, 7))]; put(tom(92), 4, 0.3); air(8, 1.0, 0.5, (200, 8200), 0.97)
    hit(8, (0, 3, 5), 1.1); foot(8, 1.2); foot(9, 0.8, -0.2); hop(9, 0.35, 0.1)
    for k, b in enumerate((10, 12, 14)): air(b - 0.02, 0.6, 0.3, (240, 3800), 0.85); foot(b, 1.3); put(book(92 + 8 * k), b, 0.4, 0, 0.4); triad(b, ((0, 3), (2, 5), (4, 7))[k], 0.15); [put(marimba(pitch((0, 2, 4, 5, 7, 8)[i], 1)), b - 0.4 + 0.06 * i, 0.1, -0.5 + 0.2 * i, 0.4, 0.3) for i in range(5)]
    for k, b in enumerate((11, 13, 15)): foot(b, 0.85, (0.3, -0.3, 0.2)[k]); hop(b, 0.38, 0.14)
    foot(16, 1.3); hop(16, 0.6, 0.24); put(boom(1.2), 16, 0.3)
    for k in range(12): b = 17 + k; s = 1 if k % 2 else -1; air(b - 0.36, 0.4, 0.26, (420, 5400), 0.6); put(book(96 + 5 * k), b - 0.1, 0.34, 0.4 * s, 0.4); foot(b, 1.05, 0.1 * s); put(marimba(pitch((0, 2, 3, 4, 3, 4, 5, 6, 5, 6, 7, 8)[k])), b, 0.2, 0, 0.4, 0.4)          # a project slides under him
    put(boom(1.4), 28, 0.34); air(28.75, 0.8, 0.4, (6400, 260), 0.35); [put(tom(70 + 14 * k), 28.6 + 0.16 * k, 0.4, (-0.4, 0.4, 0)[k]) or put(slap(), 28.6 + 0.16 * k, 0.3, (-0.4, 0.4, 0)[k], 0.4) for k in range(3)]; triad(28.95, (0, 4, 7), 0.16)
    foot(29, 0.6); air(30.95, 1.35, 0.46, (5200, 240), 0.95); hit(31, (0, 4, 7), 0.72); foot(31, 1.2)
    foot(32, 0.85); [step(32.1 + 0.2 * k, 0.9, -0.2 + 0.2 * k) for k in range(3)]; foot(34, 0.85); [step(34.1 + 0.2 * k, 0.9, -0.2 + 0.2 * k) for k in range(3)]
    for k, b in enumerate((33, 35, 36, 37, 38, 39)):
        air(b - 0.1, 0.42, 0.24, (420, 4800), 0.6); foot(b, 1.0); triad(b, (k % 4, k % 4 + 3), 0.11); put(book(110 + 6 * k), b, 0.22, 0, 0.4)
        if b > 34: [step(b + 0.2 + 0.18 * i, 0.9, -0.2 + 0.2 * i) for i in range(3)]
    air(40, 0.7, 0.3, (300, 6400), 0.6); triad(40.05, (0, 4, 7), 0.13)
    for k in range(16): put(marimba(pitch((0, 2, 3, 5, 4, 6, 5, 7, 3, 5, 6, 8, 7, 5, 6, 8)[k], 1)), 40.9 + 0.1 * k, 0.09, 0.5 * np.sin(k * 1.9), 0.7, 0.9)                                         # thoughts branch
    for k in range(7): put(thock(200 + 14 * k, 0.6), 41.1 + 0.07 * k, 0.3, -0.4 + 0.12 * k, 0.4)
    air(42.75, 0.8, 0.26, (4200, 260), 0.4); triad(43.1, (2, 4, 6), 0.14); [put(thock(200 + 14 * k, 0.6), 43.1 + 0.05 * k, 0.3, -0.4 + 0.1 * k, 0.4) for k in range(9)]; air(45.05, 1.3, 0.34, (260, 5200), 0.92); put(tom(62), 45.05, 0.4)
    air(46.2, 1.0, 0.36, (180, 2600), 0.7); [put(thock(180 + 20 * k, 0.8), 46.05 + 0.06 * k, 0.42, -0.3 + 0.2 * k, 0.4) for k in range(4)]; triad(46.05, (3, 5, 7), 0.15); air(47.3, 1.0, 0.2, (300, 3000), 0.6); air(47.95, 0.8, 0.5, (240, 8800), 0.95)
    hit(48, (0, 4, 7), 1.1); [foot(b + d, g, p) for b in (48, 49, 50, 51) for d, g, p in ((0, 1.0, 0), (0.02, 0.5, -0.5), (0.035, 0.5, 0.5))]; [hop(b, 0.36, 0.16) for b in (49, 50, 51)]; [put(marimba(pitch(i % 9, 1)), 49 + 2.0 * i / 10, 0.13, -0.6 + 0.12 * i, 0.4, 0.3) for i in range(10)]
    air(52.7, 1.3, 0.34, (400, 6000), 0.7); [foot(b + d, g, p) for b in (52, 53, 54, 55) for d, g, p in ((0, 0.9, 0), (0.02, 0.5, -0.6), (0.04, 0.5, 0.6))]; [air(b + 0.3, 0.7, 0.18, (700, 3600), 0.5) for b in (53, 54, 55)]; triad(53.05, (2, 5, 8), 0.16)
    for k, b in enumerate((56, 57, 58)): s = (-1, 1, 0)[k]; air(b - 0.02, 0.42, 0.24, (500, 3600), 0.9); foot(b, 0.9); put(slap(), b, 0.75, 0.4 * s, 0.5); put(tom(118), b, 0.5, 0.4 * s); air(b + 0.3, 0.42, 0.26, (900, 7000), 0.5); triad(b + 0.02, ((0, 3, 5), (2, 4, 7), (3, 5, 8))[k], 0.15)      # kicked
    foot(59, 1.0); triad(59.05, (0, 3, 5, 7), 0.13); hop(59, 0.5, 0.2); air(59.9, 0.6, 0.28, (5000, 300), 0.6); hit(60, (0, 4), 0.5); foot(60, 1.1)
    for k in range(7): step(60.5 + 0.5 * k, 1.0, 0.2 if k % 2 else -0.2)
    for k in range(48): put(tick(1700 + 22 * k), 60.25 + 0.075 * k, 0.1, 0.3 * np.sin(k))                                                                                                 # the page runs under him
    foot(64, 1.2); air(64.75, 0.8, 0.42, (300, 6800), 0.55); [put(tick(3200 - 60 * k), 64.2 + 0.03 * k, 0.1, 0.2) for k in range(24)]; foot(65, 1.2); put(book(90), 65, 0.4, 0, 0.4); triad(65, (2, 5, 7), 0.13); foot(66, 0.9); hop(66, 0.36, 0.16); foot(67, 1.0); air(67.45, 0.4, 0.4, (320, 6400), 0.6)
    air(67.98, 0.5, 0.1, (500, 2400), 0.96); hit(68, (0, 2, 5, 7), 1.15); foot(68, 1.4)
    for k in range(20): put(marimba(pitch((0, 3, 5, 7, 4, 8, 6, 2)[k % 8], 1)), 68.15 + 0.09 * k, 0.1 * (1 - k / 26), 0.8 * np.sin(k * 2.3), 0.5, 0.7)
    foot(69, 0.8); triad(68.55, (4, 7), 0.12); foot(70, 0.9); foot(71, 1.0); hop(71, 0.5, 0.18); foot(72, 0.5); air(73.2, 2.2, 0.3, (3800, 220), 0.45); [put(bell(pitch(i)), 73.1 + 0.03 * k, 0.13, (k - 1.5) * 0.4, 0.3, 1.2) for k, i in enumerate((0, 3, 5, 7))]
    put(tom(58), 75.1, 0.7); air(75.1, 0.5, 0.2, (1800, 220), 0.8); put(bell(pitch(7, 1)), 75.2, 0.12, 0, 0.3, 1.2)                                                                       # and it shuts
    x = fx.x[:N] + (reverb(hp(room.x, 160), 0.7, 200, 9000) * 0.9 + reverb(hp(hall.x, 200), 2.8, 240, 7000, 0.02) * 0.95)[:N]
    x = shelf(hp(x, 32), 4200, 1.5, True); beat = np.where(((clock > 8) & (clock < 40)) | ((clock > 48) & (clock < 67.5)), 1, 0)[:, None]; beat = low(beat.astype(float), 6, 2)
    return x * (1 - beat) + hp(x, 110) * beat                                    # while the song's own kick runs, ours stays out of its way

def song():
    f = f"adelay=1000:all=1,atrim=start={SHEET['first'] + 1},asetpts=PTS-STARTPTS"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "../songs" / SHEET["file"]), "-af", f, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; src = np.frombuffer(raw, "f4").reshape(-1, 2).astype("f8"); src = np.concatenate([src, np.zeros((SR * 4, 2))]); out = np.zeros((N + SR, 2))
    for at, beat, beats in SHEET["cuts"]:                                         # each piece comes in over 4 ms and leaves in 12
        a, b, n = (int(round(v * SPB * SR)) for v in (at, beat, beats)); more, lead = 576, min(192, a, b); x = src[b - lead:b + n + more].copy()
        x[:max(lead, 240)] *= np.linspace(0, 1, max(lead, 240))[:, None]; x[-more:] *= np.linspace(1, 0, more)[:, None]; m = min(len(x), len(out) - a + lead); out[a - lead:a - lead + m] += x[:m]
    y = out[:N] * db(line(SHEET["level"]))[:, None]
    return y * low(np.where((clock > 67.5) & (clock < 67.975), 0.0, 1.0), 45, 2)[:, None].clip(0, 1)   # half a beat of nothing before the last fall

if __name__ == "__main__":
    s, e = song(), effects() * SHEET["fx"]; s *= 0.16 / np.sqrt((s[int(9 * SPB * SR):int(27 * SPB * SR)] ** 2).mean())
    e *= 0.92; lev = np.sqrt(low((e ** 2).mean(1), 12, 2).clip(1e-9)); s *= (1 / (1 + (lev / 0.22) ** 2) ** 0.2)[:, None]; m = s + e
    lev = np.sqrt(low((m ** 2).mean(1), 9, 2).clip(1e-9)); m *= np.where(lev > 0.25, (lev / 0.25) ** -0.3, 1)[:, None]
    m *= (np.cos(np.clip((clock - SHEET["fade"]) / (BEATS - 0.05 - SHEET["fade"]), 0, 1) * np.pi / 2) ** 1.5)[:, None]; loud, limit = M["loud"], M["limit"]; g = 10 ** ((-14 - loud(m)) / 20)
    for _ in range(6): y = limit(1.05 * np.tanh(m * g / 1.05)); g *= 10 ** ((-14 - loud(y)) / 20)
    wavfile.write(target, SR, (y * 32767).astype("<i2")); r = lambda x, a, b: float(round(20 * np.log10(np.sqrt((x[int(a * SPB * SR):int(b * SPB * SR)] ** 2).mean()) + 1e-6), 1))
    print(name, round(N / SR, 3), "s,", round(loud(y), 2), "LUFS, peak", round(20 * np.log10(np.abs(y).max()), 2)); print(" song/effects/out dB:", {f"{a}-{b}": (r(s, a, b), r(e, a, b), r(y, a, b)) for a, b in ((0, 3), (3, 7), (7, 8), (8, 16), (16, 24), (24, 32), (32, 40), (40, 42), (42, 45), (45, 48), (48, 58), (58, 64), (64, 67.5), (67.55, 67.95), (68, 70), (70, 73), (73, 75), (75, 75.9))})
