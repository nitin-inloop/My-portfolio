"""The sound of the wall: a song at its own speed, cut to the storyboard, and the noises eighty blocks would make.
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
def flaps(b, beats, n=34, g=0.16, side=0):                                       # many blocks turning over, each with its own small clack
    for i in range(n): x = (i + R.random()) / n; put(thock(300 + 420 * R.random(), 0.7), b + beats * x, g * (0.5 + 0.7 * R.random()) * (0.5 + np.sin(np.pi * x)), np.clip((2 * x - 1) * 0.7 * (side or R.choice([-1, 1])) + 0.2 * R.normal(), -0.9, 0.9), 0.35)
def hit(b, notes, g=1.0): put(boom(1.9), b, 0.62 * g); put(crash(), b, 0.4 * g, 0, 0, 0.4); put(slap(), b, 0.5 * g, 0, 0.4); [put(bell(pitch(i, 1)), b + 0.015 * k, 0.13 * g, (k - 1.5) * 0.3, 0.3, 0.8) for k, i in enumerate(notes)]

def effects():
    tune = [0, 2, 3, 2, 4, 5, 3, 4, 5, 4, 6, 7]                                    # n i t i n . v i s i o n
    for k, n in enumerate(tune): b = k / 2; put(thock(170 + 6 * k), b, 0.62, -0.4 + 0.07 * k, 0.4); put(marimba(pitch(n)), b, 0.3, -0.3 + 0.05 * k, 0.5, 0.35); put(tom(92), b, 0.3); put(thock(420, 0.5), b + 0.17, 0.14, -0.4 + 0.07 * k, 0.3)
    put(thock(120), 7, 0.9, 0.2, 0.5); put(slap(), 7, 0.5, 0.1, 0.4); put(tom(70), 7, 0.6); flaps(7.05, 0.8, 26, 0.12); air(8, 1.6, 0.34, (300, 7000))
    hit(8, (0, 3, 5)); flaps(8, 0.7, 40, 0.15)
    for b in (10, 11): put(click(), b, 0.3); put(slap(), b, 0.26, 0.3 if b % 2 else -0.3, 0.3)
    put(thock(150), 11.5, 0.8, -0.3, 0.4); put(marimba(pitch(4)), 11.5, 0.26, -0.3, 0.5, 0.4)                # My work is pressed
    air(13.0, 1.1, 0.24, (500, 3600), 0.6); air(15.6, 1.1, 0.24, (500, 4200), 0.6)
    for b, s in ((16, 1), (18, -1), (20, 1), (22, -1)): flaps(b - 0.25, 0.62, 38, 0.17, s); put(slap(), b + 0.02, 0.4, 0, 0.35); put(bell(pitch(b // 2 % 8, 1), 0.7), b, 0.15, 0.3 * s, 0.3, 0.5); put(click(), b + 1, 0.32, -0.3 * s); air(b + 1.05, 0.4, 0.12, (900, 5200))
    for b in range(24, 28): air(b + 0.22, 0.55, 0.26, (420, 3000), 0.5); put(tom(80), b + 0.3, 0.5, 0, 0.3); put(book(120), b + 0.3, 0.34, 0.3 if b % 2 else -0.3, 0.4)
    for k in range(4): b = 28 + k / 2; put(slap(), b + 0.04, 0.6, -0.5 if k % 2 == 0 else 0.5, 0.4); put(tom(104 - 8 * k), b + 0.04, 0.55); put(marimba(pitch(k + 2)), b + 0.04, 0.24, 0, 0.5, 0.3)
    flaps(29.8, 0.6, 44, 0.16); air(32, 1.2, 0.22, (400, 5200))
    for k in range(5):                                                             # wagons coupling: seven clacks closing up, then the stop
        b, s = 32 + k, 1 if k % 2 else -1; air(b, 0.4, 0.16, (600, 2400), 0.8)
        for i in range(8): put(thock(230 + 14 * i), b - 0.02 + 0.035 * i * 0.9, 0.26, s * (0.7 - 0.17 * i), 0.3)
        put(tom(84), b + 0.02, 0.5); put(book(110), b + 0.2, 0.3, 0, 0.4); put(marimba(pitch([0, 2, 3, 4, 5][k])), b, 0.2, 0, 0.5, 0.3)
    air(38.9, 0.8, 0.16, (500, 3000), 0.6); air(41.0, 1.3, 0.2, (240, 1800), 0.5)
    for b, notes in ((42.45, (0, 3, 5)), (44.85, (2, 4, 6)), (46.85, (3, 5, 7))):   # the blocks fall into line
        air(b, 1.3, 0.24, (260, 5200)); flaps(b - 1.2, 1.0, 22, 0.07); put(thock(150), b, 0.4, 0, 0.5); [put(bell(pitch(i, 1)), b + 0.01 * k, 0.17, (k - 1) * 0.45, 0.4, 0.9) for k, i in enumerate(notes)]
    air(48, 1.1, 0.34, (300, 8000)); hit(48, (0, 4, 7)); flaps(47.85, 0.6, 40, 0.15)
    for b, s in ((50, -1), (52, 1), (54, -1), (56, 1), (58, -1)): flaps(b - 0.22, 0.6, 36, 0.16, s); put(slap(), b, 0.42, 0, 0.35); put(tom(82), b, 0.42); [put(bell(pitch(i + (b - 50) // 2, 1), 0.8), b + 0.02 * k, 0.13, s * 0.4 * k, 0.3, 0.6) for k, i in enumerate((0, 2))]
    for b in range(49, 60, 2): put(click(), b, 0.32, 0.3); air(b + 0.05, 0.4, 0.12, (900, 5200))
    air(60.4, 0.8, 0.28, (400, 4200), 0.5); put(slap(), 60, 0.4, 0, 0.35); flaps(60, 0.5, 20, 0.12); air(62.3, 0.9, 0.2, (500, 3400), 0.5); air(63.4, 0.8, 0.2, (500, 3800), 0.5)
    for k in range(7): b = 64 + k / 2; put(click(), b, 0.42, 0.5 if k % 2 else -0.5, 0.2); put(slap(), b, 0.3 + 0.03 * k, 0.4 if k % 2 else -0.4, 0.3); put(marimba(pitch(k)), b, 0.2, 0, 0.5, 0.3)
    air(68, 1.0, 0.42, (260, 9000)); hit(68, (0, 2, 5, 7), 1.05); flaps(67.7, 0.5, 30, 0.13)
    for k, n in enumerate(tune): b = 70 + k / 4; put(thock(260 + 8 * k, 0.6), b, 0.24, -0.5 + 0.09 * k, 0.5); put(marimba(pitch(n, 1)), b, 0.17, -0.5 + 0.09 * k, 0.5, 0.7)
    for k, i in enumerate((0, 3, 5, 7)): put(bell(pitch(i)), 73 + 0.02 * k, 0.16, (k - 1.5) * 0.4, 0.3, 1.2)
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
