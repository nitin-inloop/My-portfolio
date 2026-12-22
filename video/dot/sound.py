"""The sound of the dot: a song at its own speed, and one small sound for everything the ball touches.
python3 sound.py heavenly|cool contacts.json OUT.wav        (contacts.json comes out of shoot.mjs --hits; the songs are not in the repository)
The instruments are those of ../music.py; only its functions are taken, not its score."""
import ast, json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfiltfilt
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent; name, contacts, target = sys.argv[1:4]
SHEET = {
    # cuts: film beat, song beat, beats. tune: semitones from D minor, where the effects are written
    "heavenly": dict(file="heavenly.mp3", bpm=130.0, first=0.1538, tune=1, cuts=[(0, 16, 48), (48, 8, 8), (56, 32, 20)], open=[(0, 18000)], level=[(0, 0), (47.8, 0), (48.2, 1), (55.5, 1), (56, 0)], hush=None, fx=1.0),
    "cool": dict(file="cool.mp3", bpm=115.82, first=-0.02, tune=0, cuts=[(0, 16, 16), (16, 32, 20), (36, 36, 12), (48, 24, 8), (56, 32, 20)], open=[(0, 18000), (47.9, 18000), (48.4, 500), (51, 900), (54, 9000), (55, 18000)], level=[(0, -5), (8, -4), (15.8, -2), (16, 0), (47.8, 0), (48.2, -1), (55, -1), (55.9, 0)], hush=(55.5, 55.98), fx=0.9),
}[name]
BEATS, FADE = 76, 70.2; SPB = 60 / SHEET["bpm"]; END = BEATS * SPB
M = {"np": np, "__name__": "tools"}; tree = ast.parse((HERE / "../music.py").read_text())
keep = [n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.FunctionDef, ast.ClassDef)) and getattr(n, "name", "") not in ("speech", "master", "echo")]
M |= {"SR": 48000, "PRE": 0.0, "END": END, "N": int(round(48000 * END)), "rng": np.random.default_rng(76)}; exec(compile(ast.Module(keep, []), "music.py", "exec"), M)
SR, N = M["SR"], M["N"]; fx, room, hall = M["Bus"](), M["Bus"](), M["Bus"](); M |= {"fx": fx, "room": room, "hall": hall}
tt, noise, band, fade, bell, pluck, tom, book, click, tick, boom, crash, sweep, hp, shelf, reverb = (M[k] for k in "tt noise band fade bell pluck tom book click tick boom crash sweep hp shelf reverb".split())
SCALE = [62, 65, 67, 69, 72, 74, 77, 79]; pitch = lambda i, up=0: 440 * 2 ** ((SCALE[i % 8] + SHEET["tune"] + 12 * up - 69) / 12)
low = lambda x, f, order=4: sosfiltfilt(butter(order // 2, f, "low", fs=SR, output="sos"), x, axis=0)
clock = np.arange(N) / SR / SPB; line = lambda p: np.interp(clock, [a for a, _ in p], [b for _, b in p]); db = lambda x: 10 ** (np.asarray(x) / 20)

def put(sig, b, g, pan=0.0, wet=0.0, far=0.0):
    fx.add(sig, b * SPB, g, pan)
    if wet: room.add(sig, b * SPB, g * wet, pan)
    if far: hall.add(sig, b * SPB, g * far, pan)
def air(b, beats, g, f, peak=0.96): x = sweep(beats * SPB, *f, peak=peak); fx.add(x, b * SPB - beats * SPB * peak, g); hall.add(x, b * SPB - beats * SPB * peak, g * 0.2)
def marimba(f):
    t = tt(0.5); return fade((np.sin(2 * np.pi * f * t) * np.exp(-t / 0.13) + 0.45 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.03) + 0.2 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / 0.012)) * np.minimum(1, t / 0.0008), 0.0004, 0.05)
def spring():
    t = tt(0.7); f = 150 + 330 * (1 - np.exp(-t / 0.2)) * (1 + 0.12 * np.exp(-t / 0.2) * np.sin(2 * np.pi * 17 * t)); return fade(np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 1.5) * np.exp(-t / 0.2), 0.001, 0.05) * 0.6
def slap():
    t = tt(0.3); return fade(band(noise(0.3), 350, 5200) * (np.exp(-t / 0.018) + 0.25 * np.exp(-t / 0.08)) + np.sin(2 * np.pi * np.cumsum(120 + 140 * np.exp(-t / 0.015)) / SR) * np.exp(-t / 0.06) * 0.9, 0.0005, 0.04)
def debris():
    x = np.zeros((int(SR * 1.3), 2)); r = np.random.default_rng(22)
    for _ in range(46): i = int(r.beta(1.2, 3.2) * 1.1 * SR); s = book(260 + 900 * r.random()) * (0.12 + 0.3 * r.random()); a = r.random() * np.pi / 2; m = min(len(s), len(x) - i); x[i:i + m] += (s[:, None] * [np.cos(a), np.sin(a)])[:m]
    return x

def effects(hits):
    for h in hits:
        b, k, s, n = h["b"], h["kind"], h["s"], h["note"] or 0
        if k == "wood": put(marimba(pitch(n)), b, 0.42 * s + 0.12, -0.25 + 0.08 * n, 0.5, 0.25); put(book(310), b, 0.3 * s, 0, 0.2)
        elif k == "block": put(marimba(pitch(n)), b, 0.34, 0.1, 0.5, 0.3); put(tom(96 + 7 * n), b, 0.42, 0, 0.3); put(book(170), b - 0.62, 0.13)
        elif k == "spring": put(spring(), b, 0.5, 0, 0.3, 0.3); put(tom(90), b, 0.5)
        elif k in ("drop", "smash", "home"):
            put(boom(1.9), b, 0.6); put(crash(), b, 0.4, 0, 0, 0.4); put(slap(), b, 0.5, 0, 0.4)
            for i in {"drop": (0, 3, 5), "smash": (0, 4, 7), "home": (0, 2, 3, 5, 6)}[k]: put(bell(pitch(i, 1)), b + (0.09 * i if k == "home" else 0), 0.13, (i - 3) * 0.2, 0.3, 0.8)
        elif k == "floor": put(tom(112), b, 0.36 * min(1, s + 0.3), 0, 0.3); put(tick(1500), b, 0.2 * s)
        elif k == "board":
            put(slap(), b, 0.52, 0, 0.35); put(tom(78), b, 0.3)
            if b == 20: put(book(120), b + 0.42, 0.34, -0.5, 0.4); put(book(130), b + 0.47, 0.3, 0.5, 0.4)
            if b == 22: put(debris(), b, 0.8, 0, 0.4)
            if b == 24:
                for i in range(7): put(sweep(0.13, 700, 2400, peak=0.5), b + 0.1 + 0.02 * i * i + 0.12 * i, 0.22 / (1 + 0.25 * i))
        elif k == "slam": put(book(92), b, 0.3, 0, 0.35)
        elif k == "slab": put(marimba(pitch(n)), b, 0.2 + 0.24 * s, -0.3 if n % 2 else 0.3, 0.5, 0.3); put(tom(120), b, 0.3 * s, 0, 0.2); (s >= 0.8 or n < 4) and put(book(140), b - 0.95, 0.14, 0.3)
        elif k == "hole": air(b + 2.2, 2.6, 0.3, (3200, 160), 0.18); put(tom(60), b, 0.4, 0, 0.4)
        elif k == "post": put(bell(pitch(n, 1), 0.8), b, 0.2, 0.45, 0.3, 0.4); put(click(), b, 0.34, 0.45)
        elif k == "cap": put(bell(pitch(n, 1)), b, 0.26, -0.2, 0.3, 0.5); put(bell(pitch(n + 1, 1), 0.7), b + 0.125, 0.15, 0, 0.3, 0.4); put(slap(), b, 0.42, -0.2, 0.3); put(tom(85), b, 0.35)
        elif k == "score": side = 0.55 * (1 if h["x"] > 0 and round(b * 2) % 2 else -1); put(bell(pitch(n, 1), 0.7), b, 0.2, side, 0.3, 0.35); put(click(), b, 0.32, side); [put(tick(2100 + 260 * i), b + 0.06 * i, 0.12, side) for i in range(1, 5)]
        elif k == "flip": put(slap(), b, 0.6, 0.2, 0.4); put(click(), b - 0.07, 0.4, 0.2); put(tom(100), b, 0.4)
    air(16, 1.7, 0.3, (350, 6500)); air(32.9, 0.9, 0.2, (400, 4200), 0.6); air(56, 0.8, 0.26, (300, 8000)); air(68, 1.7, 0.28, (350, 6500))
    for i, b in enumerate((49.5, 51.4, 53.0, 53.3)): put(marimba(pitch([0, 2, 4, 5][i], -1)), b - 0.35, 0.3, 0, 0.4, 0.8)
    x = fx.x[:N] + (reverb(hp(room.x, 160), 0.7, 200, 9000) * 0.9 + reverb(hp(hall.x, 200), 2.6, 240, 7000, 0.02) * 0.95)[:N]
    x = shelf(hp(x, 32), 4200, 1.5, True); beat = np.where(((clock > 16) & (clock < 48)) | (clock > 56), 1, 0)[:, None]; beat = low(beat.astype(float), 6, 2)
    return x * (1 - beat) + hp(x, 110) * beat                                    # while the song's own kick runs, ours stays out of its way

def song():
    f = f"adelay=1000:all=1,atrim=start={SHEET['first'] + 1},asetpts=PTS-STARTPTS"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "../songs" / SHEET["file"]), "-af", f, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; src = np.frombuffer(raw, "f4").reshape(-1, 2).astype("f8"); out = np.zeros((N + SR, 2))
    for at, beat, beats in SHEET["cuts"]:                                         # each piece comes in over 4 ms and leaves in 12
        a, b, n = (int(round(v * SPB * SR)) for v in (at, beat, beats)); more, lead = 576, min(192, a); x = src[b - lead:b + n + more].copy()
        if lead: x[:lead] *= np.linspace(0, 1, lead)[:, None]
        else: x[:480] *= np.linspace(0, 1, 480)[:, None]
        x[-more:] *= np.linspace(1, 0, more)[:, None]; m = min(len(x), len(out) - a + lead); out[a - lead:a - lead + m] += x[:m]
    x = out[:N]; steps = np.geomspace(300, 18000, 12); want = np.log(line(SHEET["open"])); g = np.log(steps); y = np.zeros_like(x)
    for i, f in enumerate(steps):
        w = np.clip(1 - np.abs(want - g[i]) / (g[1] - g[0]), 0, 1); w = np.where(want >= g[-1] - 1e-9, i == len(steps) - 1, w)
        if w.any(): y += (x if f > 17000 else low(x, f)) * w[:, None]
    y *= db(line(SHEET["level"]))[:, None]
    if SHEET["hush"]: a, b = SHEET["hush"]; y *= low(np.where((clock > a) & (clock < b), 0.0, 1.0), 45, 2)[:, None].clip(0, 1)
    return y

if __name__ == "__main__":
    s, e = song(), effects(json.load(open(contacts))["hits"]) * SHEET["fx"]; s *= 0.16 / np.sqrt((s[int(17 * SPB * SR):int(31 * SPB * SR)] ** 2).mean())
    e *= 0.92; lev = np.sqrt(low((e ** 2).mean(1), 12, 2).clip(1e-9)); s *= (1 / (1 + (lev / 0.22) ** 2) ** 0.2)[:, None]; m = s + e
    lev = np.sqrt(low((m ** 2).mean(1), 9, 2).clip(1e-9)); m *= np.where(lev > 0.25, (lev / 0.25) ** -0.3, 1)[:, None]
    m *= (np.cos(np.clip((clock - FADE) / (BEATS - 0.1 - FADE), 0, 1) * np.pi / 2) ** 1.5)[:, None]; loud, limit = M["loud"], M["limit"]; g = 10 ** ((-14 - loud(m)) / 20)
    for _ in range(6): y = limit(1.05 * np.tanh(m * g / 1.05)); g *= 10 ** ((-14 - loud(y)) / 20)
    wavfile.write(target, SR, (y * 32767).astype("<i2")); r = lambda x, a, b: float(round(20 * np.log10(np.sqrt((x[int(a * SPB * SR):int(b * SPB * SR)] ** 2).mean()) + 1e-6), 1))
    print(name, round(N / SR, 3), "s,", round(loud(y), 2), "LUFS, peak", round(20 * np.log10(np.abs(y).max()), 2)); print(" song/effects/out dB:", {f"{a}-{b}": (r(s, a, b), r(e, a, b), r(y, a, b)) for a, b in ((0, 4), (4, 8), (8, 14), (14, 16), (16, 24), (24, 32), (32, 44), (44, 48), (48, 54), (54.6, 55.9), (56, 62), (62, 68), (68, 71), (71, 74), (75, 75.9))})
