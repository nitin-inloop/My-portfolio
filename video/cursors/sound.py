"""The sound of the cursors: a song at its own speed, cut to the storyboard, with keys, clicks and pictures landing.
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
    "heavenly": dict(file="heavenly.mp3", bpm=130.0, first=0.1538, tune=1, cuts=[(0, 24, 8), (8, 32, 32), (40, 16, 8), (48, 32, 28)], open=[(0, 18000)], level=[(0, 1), (7.8, 1), (8, 0), (39.8, 0), (40.2, 3.5), (47, 4), (47.9, 0)], fade=70.8, fx=1.0),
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

def key(b, g=0.4, pan=0.0): put(click(), b, 0.5 * g, pan); put(thock(330 + 260 * R.random(), 0.8), b, 0.8 * g, pan, 0.25)
def tap(b, i=0, pan=0.0, g=1.0): put(click(), b, 0.5 * g, pan, 0.15); put(thock(210), b, 0.42 * g, pan, 0.3); put(marimba(pitch(i, 1)), b, 0.16 * g, pan, 0.4, 0.3)   # a pointer pressing something
def land(b, pan=0.0, g=1.0): put(slap(), b, 0.42 * g, pan, 0.35); put(tom(86), b, 0.4 * g, pan * 0.5)

def triad(b, notes, g=0.17): [put(bell(pitch(i, 1)), b + 0.012 * k, g, (k - 1) * 0.45, 0.4, 0.9) for k, i in enumerate(notes)]
def pop(b, i=0, g=1.0): put(marimba(pitch(i)), b, 0.3 * g, 0, 0.4, 0.3); put(slap(), b, 0.24 * g, 0, 0.3)
def later():
    air(32, 0.7, 0.32, (400, 5600), 0.6)
    for k, b in enumerate((32, 33.5, 35, 36.5)):                                   # a job is pulled out to its length while the months run past
        if k:
            air(b + 0.02, 0.45, 0.24, (500, 5200), 0.6); [put(tick(2100 + 60 * i), b - 0.12 + 0.035 * i, 0.16, 0.5 - 0.1 * i) for i in range(9)]
        air(b + 0.42, 0.5, 0.16, (300, 3000), 0.9); land(b + 0.04, -0.2, 1.1); put(book(118), b + 0.04, 0.3, 0, 0.4); tap(b + 0.44, k * 2, 0.4, 0.9)
    air(38.1, 0.8, 0.32, (6000, 320), 0.45); [land(b, p, 0.8) or put(marimba(pitch(i)), b, 0.2, p, 0.4, 0.3) for b, p, i in ((38.25, -0.1, 2), (38.5, 0.3, 4), (38.75, 0, 5))]
    air(40, 0.6, 0.2, (4200, 260), 0.5)
    for k in range(19): key(40.7 + k * 0.055, 0.3, -0.4 + 0.02 * k)
    for k in range(8): key(41.85 + k * 0.055, 0.3, -0.4 + 0.02 * k)
    for k in range(7): put(marimba(pitch((0, 2, 3, 5, 6, 7, 8)[k])), 40.75 + 0.17 * k, 0.13, -0.5 + 0.16 * k, 0.6, 0.7); put(thock(190 + 20 * k, 0.6), 40.75 + 0.17 * k, 0.16, -0.5 + 0.16 * k, 0.4)   # the page comes apart
    for b, n in ((42.5, (0, 3, 5)), (44, (2, 4, 6)), (45.5, (3, 5, 7))): air(b, 0.9, 0.2, (260, 5200)); triad(b, n); put(tom(70), b, 0.35); put(thock(150), b, 0.4, 0, 0.5)
    air(47.2, 0.6, 0.22, (3600, 300), 0.6); air(48, 0.9, 0.4, (300, 8600)); hit(48, (0, 4, 7))
    for k in range(5):
        b = 48 + 2 * k; s = -1 if k % 2 else 1
        if k: air(b, 0.36, 0.3, (420, 6200), 0.7); land(b, 0, 1.2); triad(b, (k % 4, k % 4 + 2), 0.11)
        put(click(), b - 0.24, 0.3, -0.5 * s)
        if k < 3: air(b + 0.36, 0.42, 0.22, (220, 2600), 0.92); put(slap(), b + 1, 0.8, 0.45 * s, 0.4); put(book(96), b + 1, 0.5, 0.45 * s, 0.4); put(tom(76), b + 1, 0.45)
        else:
            a, n = ((0, 10), (10, 9))[k - 3]
            for i in range(1, n + 1): c = b + 0.95 * (1 - max(0, 1 - i / n) ** (1 / 3)) - 0.05; put(marimba(pitch((i + a) % 9, 0 if k == 3 else 1)), c, 0.2, -0.5 + i / n, 0.4, 0.3); put(tick(1800 + 90 * i), c, 0.2, -0.5 + i / n)
            land(b + 0.92, 0, 1.0)
    air(58.05, 0.8, 0.32, (6000, 320), 0.45); [put(marimba(pitch(i, 1)), 58.25 + 0.08 * k, 0.14, -0.5 + 0.25 * k, 0.4, 0.4) for k, i in enumerate((0, 2, 4, 5, 7))]
    air(60, 0.6, 0.3, (400, 5600), 0.6); land(60.2); tap(60.62, 0, 0.5, 1.2); air(61.6, 0.95, 0.22, (420, 3600), 0.9); land(61.66, 0, 1.0); put(bell(pitch(5, 1)), 61.7, 0.16, 0, 0.4, 0.7)
    for k, b in enumerate((62.46, 63.46, 64.46, 65.4)): air(b, 0.4, 0.2, (700, 4600), 0.55); [put(tick(1900 + 50 * i), b - 0.12 + 0.03 * i, 0.12, 0.2) for i in range(9)]; put(thock(180 + 14 * k), b + 0.12, 0.34, 0, 0.3)
    pop(65.52, 3, 1.2); [key(65.65 + k * 0.069, 0.55, -0.2 + 0.05 * k) for k in range(8)]; pop(66.37, 5, 1.2); air(67.45, 0.9, 0.2, (260, 4200))
    put(click(), 67.5, 1.0, 0.1, 0.5); put(thock(150), 67.5, 1.1, 0.1, 0.6); put(click(), 67.74, 0.4, 0.1, 0.4)                             # Publish
    air(68, 0.45, 0.4, (260, 9000)); hit(68, (0, 2, 5, 7), 1.08); air(69.15, 0.7, 0.26, (4600, 400), 0.55); land(69.02, -0.3, 1.2); land(69.27, 0.3, 1.2); put(bell(pitch(7, 1)), 70.02, 0.22, 0.4, 0.4, 0.9); land(70, 0.4, 0.6)
    pop(70.97, 4); [key(71.25 + k * 1.35 / 12, 0.42, -0.4 + 0.06 * k) for k in range(12)]; [put(marimba(pitch((0, 2, 3, 2, 4, 5, 3, 4, 5, 4, 6, 7)[k], 1)), 71.25 + k * 1.35 / 12, 0.1, -0.4 + 0.06 * k, 0.5, 0.6) for k in range(12)]
    tap(72.95, 7, 0.5, 1.3); [put(bell(pitch(i)), 72.97 + 0.02 * k, 0.16, (k - 1.5) * 0.4, 0.3, 1.2) for k, i in enumerate((0, 3, 5, 7))]
def effects():
    for k in range(19): key(0.0 + k * 3.0 / 19, 0.5 + 0.2 * R.random(), -0.35 + 0.035 * k)                  # Build my portfolio.
    put(tom(92), 0, 0.3); air(1.05, 0.5, 0.06, (900, 5000)); tap(4, 4, 0.3, 1.5); air(4.35, 0.5, 0.16, (500, 3600), 0.5)
    for k in range(3): put(marimba(pitch((0, 2, 4)[k], 1)), 4.4 + 0.12 * k, 0.22, (k - 1) * 0.5, 0.5, 0.5)
    for k in range(3): b = 5 + k; air(b, 0.5, 0.36, (260, 6500)); land(b, 0, 1.3); put(boom(1.2), b, 0.3); [put(bell(pitch(i, 1)), b + 0.015 * j, 0.13, (j - 1) * 0.4, 0.3, 0.8) for j, i in enumerate(((0, 3), (2, 5), (4, 7))[k])]
    land(7.5, 0, 0.8); air(8, 0.9, 0.4, (300, 8000)); hit(8, (0, 3, 5)); tap(8.5, 0, 0.5)
    air(9, 0.4, 0.2, (500, 4200)); land(9, -0.3); tap(9.5, 1, -0.4, 0.7)
    for k in range(12): key(9.5 + k * 1.25 / 12, 0.42, -0.5 + 0.08 * k)                                     # Nitin Mishra
    put(bell(pitch(7, 1)), 11, 0.24, 0.4, 0.4, 0.9); land(11, 0.3, 0.8); air(12, 0.42, 0.22, (4200, 500), 0.6); land(12)
    for k, b in enumerate((12.33, 12.66, 13, 13.33, 13.66, 14)): tap(b, k, (-0.4, 0.4)[k % 2], 0.95); air(b, 0.25, 0.07, (900, 4200))
    air(15.2, 0.7, 0.14, (500, 3400), 0.6); tap(15.5, 5, 0, 1.5); air(16.05, 0.5, 0.26, (400, 5200), 0.6)
    for k in range(12): b = 16.12 + k * 0.145; put(book(100 + 5 * k), b, 0.36, -0.6 + 0.11 * k, 0.4); put(thock(150 + 9 * k), b, 0.3, -0.6 + 0.11 * k, 0.3)
    for k in range(12): b = 18 + k; air(b + 0.02, 0.42, 0.3, (420, 5600), 0.62); put(click(), b + 0.4, 0.4, 0.3 if k % 2 else -0.3, 0.2); put(slap(), b + 0.4, 0.3, 0.3 if k % 2 else -0.3, 0.3); put(marimba(pitch(k % 8)), b + 0.4, 0.13, 0, 0.4, 0.3)
    air(30.35, 0.9, 0.36, (6000, 300), 0.4); put(boom(1.4), 30, 0.3)
    for k in range(12): put(marimba(pitch(k % 8, 1)), 30.62 + 0.075 * k, 0.12, -0.6 + 0.11 * k, 0.5, 0.4); put(tick(2400 + 90 * k), 30.62 + 0.075 * k, 0.14, -0.6 + 0.11 * k)
    later()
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
