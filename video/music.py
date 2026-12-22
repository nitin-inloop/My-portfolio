"""The sound of the film: every note and every effect is made here, from sines and noise.
The one thing not made here is the voice at the start, voice/narrator.mp3 (ElevenLabs, "David - The Movie Trailer").
python3 music.py  ->  public/sound.wav (ends on the last chord), public/sound-loop.wav (ends as the picture closes)
                      and public/voice.json (how loud the voice is, 120 times a second, for the picture)"""
import json, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile

SR = 48000
CUES = json.load(open("src/cues.json"))
PRE, END = CUES["pre"], CUES["end"]      # times here are the film's: the eye opens at 0, the voice speaks from -PRE
N = int(SR * (PRE + END))
rng = np.random.default_rng(120)
BEAT = 0.5


def tt(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.normal(0, 1, int(SR * d))
def band(x, lo=None, hi=None, order=2):
    if lo and hi: s = butter(order, [lo, hi], "band", fs=SR, output="sos")
    elif lo: s = butter(order, lo, "high", fs=SR, output="sos")
    else: s = butter(order, hi, "low", fs=SR, output="sos")
    return sosfilt(s, x)
def ad(t, a, d): return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def fade(x, a=0.002, b=0.01):
    n, m = max(1, int(a * SR)), max(1, int(b * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def note(name):
    step = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[name[0]]; rest = name[1:]
    if rest[0] in "#b": step += 1 if rest[0] == "#" else -1; rest = rest[1:]
    return 440 * 2 ** ((step + 12 * (int(rest) + 1) - 69) / 12)


class Bus:
    def __init__(self): self.x = np.zeros((N + SR * 4, 2))
    def add(self, sig, at, gain=1.0, pan=0.0):
        i = int(round((at + PRE) * SR))
        if sig.ndim == 1: a = (pan + 1) * np.pi / 4; sig = np.stack([sig * np.cos(a), sig * np.sin(a)], 1) * np.sqrt(2) * 0.7071 * 1.0
        if i < 0: sig = sig[-i:]; i = 0
        n = min(len(sig), len(self.x) - i)
        if n > 0: self.x[i:i + n] += sig[:n] * gain


drums, bass, keys, pads, fx = Bus(), Bus(), Bus(), Bus(), Bus()
room, hall = Bus(), Bus()                      # what is sent to the short and to the long reverb

# ---------------------------------------------------------------- the instruments
def kick(hard=1.0):
    t = tt(0.42); f = 47 + 115 * np.exp(-t / 0.028) + 260 * np.exp(-t / 0.005)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13)
    return fade(np.tanh((x + 0.18 * band(noise(0.42), 2500) * np.exp(-t / 0.004)) * 1.9 * hard) * 0.85, 0.0005, 0.05)
def clap():
    t = tt(0.32); e = np.exp(-t / 0.075) * 0.9
    for d in (0.0, 0.011, 0.021): e += np.where(t >= d, np.exp(-(t - d) / 0.005), 0)
    s = np.sin(2 * np.pi * 188 * t) * np.exp(-t / 0.05) * 0.55
    return fade(band(noise(0.32), 900, 7800) * e * 0.62 + s, 0.0008)
def hat(open_=False):
    d = 0.22 if open_ else 0.06; t = tt(d)
    ring = sum(np.sign(np.sin(2 * np.pi * f * t + rng.random() * 6)) for f in (3170, 4210, 5480, 6630, 8210)) / 5
    return fade(band(noise(d) * 0.7 + ring * 0.6, 7600) * np.exp(-t / (0.075 if open_ else 0.016)), 0.0005)
def rim(f=1750):
    t = tt(0.07); return fade((np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 0.53 * t)) * np.exp(-t / 0.011) + band(noise(0.07), 1800, 6000) * np.exp(-t / 0.006) * 0.5, 0.0004)
def tom(f):
    t = tt(0.4); return fade(np.tanh(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-t / 0.03))) / SR) * np.exp(-t / 0.13) * 1.6) + band(noise(0.4), 700, 5000) * np.exp(-t / 0.03) * 0.4, 0.0006)
def strings(f, d, cut, attack=0.05, release=0.3, voices=5, spread=0.11, seed=0):
    """detuned saws, built from harmonics so that nothing folds back; `cut` is where they start to fall off"""
    r = np.random.default_rng(int(f * 10) + seed); t = tt(d); out = np.zeros((len(t), 2))
    for v in range(voices):
        g = f * 2 ** (((v - (voices - 1) / 2) / max(1, voices - 1)) * 2 * spread / 12); x = np.zeros(len(t)); p = r.random() * 6
        for h in range(1, int(min(48, 11000 / g)) + 1): x += np.sin(2 * np.pi * g * h * t + p * h) / h / (1 + (g * h / cut) ** 2.2)
        a = (v / max(1, voices - 1) * 1.5 - 0.75 + 1) * np.pi / 4; out += np.stack([x * np.cos(a), x * np.sin(a)], 1)
    e = np.minimum(1, t / attack) * np.minimum(1, (d - t) / release)
    return out * e[:, None] / voices
def pluck(f, d=0.6, bright=9.0, warm=1.0):
    """a string whose upper harmonics die first"""
    t = tt(d); x = np.zeros(len(t))
    for h in range(1, int(min(30, 14000 / f)) + 1): x += np.sin(2 * np.pi * f * h * (1 + 0.00012 * h * h) * t) / h ** 1.05 * np.exp(-t * (3.2 * warm + bright * (h - 1) * 0.55))
    return fade(x * np.minimum(1, t / 0.0015), 0.0005, 0.03) * 0.55
def bell(f, d=1.4):
    t = tt(d); m = np.sin(2 * np.pi * f * 3.51 * t) * 1.5 * np.exp(-t / 0.14)
    return fade((np.sin(2 * np.pi * f * t + m) * np.exp(-t / 0.42) + 0.35 * np.sin(2 * np.pi * f * 2.003 * t) * np.exp(-t / 0.2)) * np.minimum(1, t / 0.001), 0.0005, 0.1) * 0.5
def low(f, d, bright=3.0):
    """bass: a round sub with a saw that closes"""
    t = tt(d); x = np.sin(2 * np.pi * f * t) * 1.0
    for h in range(2, 26): x += np.sin(2 * np.pi * f * h * t) / h * np.exp(-t * bright * (h - 1) * 0.6) * 1.25
    return fade(np.tanh(x * 1.15) * np.minimum(1, (d - t) / 0.03), 0.003, 0.02) * 0.62

# ---------------------------------------------------------------- the effects
def sweep(d, f0, f1, peak=0.7, q=0.8, seed=0):
    """air going past: noise through a band that moves; loudest at `peak` of its length"""
    n = int(SR * d); t = np.linspace(0, 1, n); x = rng.normal(0, 1, (n, 2)); out = np.zeros((n, 2)); f = f0 * (f1 / f0) ** t; K = 14
    grid = np.geomspace(min(f0, f1), max(f0, f1), K)
    for g in grid:
        w = np.exp(-(np.log2(f / g) / 0.42) ** 2)
        s = butter(1, [g / (1 + q * 0.45), min(g * (1 + q * 0.45), 22000)], "band", fs=SR, output="sos"); out += sosfilt(s, x, axis=0) * w[:, None]
    e = np.where(t < peak, (t / peak) ** 2.4, ((1 - t) / (1 - peak)) ** 1.6)
    return out * e[:, None] * 0.9
def boom(d=2.2, f=36, drop=70):
    t = tt(d); x = np.sin(2 * np.pi * np.cumsum(f + drop * np.exp(-t / 0.06)) / SR) * np.exp(-t / (d * 0.26))
    return fade(np.tanh(x * 1.7), 0.001, 0.2)
def crash(d=2.4):
    t = tt(d); x = np.stack([band(noise(d), 3200), band(noise(d), 3200)], 1); return x * (np.exp(-t / 0.5) * np.minimum(1, t / 0.002))[:, None] * 0.35
def zap(seed):
    r = np.random.default_rng(seed); t = tt(0.34); f = 420 + 2600 * np.exp(-t / 0.05); gate = np.repeat(r.random(60) > 0.42, len(t) // 60 + 1)[:len(t)]
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.35 + rng.normal(0, 1, len(t)) * 0.6
    return fade(band(x * gate, 1500, 9500) * np.exp(-t / 0.09), 0.0005, 0.02)
def page():
    d = 0.2; t = tt(d); g = 1 + 0.8 * band(noise(d), None, 60); e = np.exp(-((t - 0.07) / 0.035) ** 2) + 0.8 * np.exp(-((t - 0.128) / 0.009) ** 2)
    return fade(band(noise(d), 1300, 9800) * e * g, 0.001) * 0.7
def book(f):
    t = tt(0.2); return fade(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t / 0.012))) / SR) * np.exp(-t / 0.05) + band(noise(0.2), 500, 3600) * np.exp(-t / 0.013) * 0.85, 0.0005)
def click():
    t = tt(0.09); a = np.exp(-t / 0.0022); b = np.where(t > 0.055, np.exp(-(t - 0.055) / 0.002), 0); return fade(band(noise(0.09), 1500, 8000) * (a + b * 0.7) + np.sin(2 * np.pi * 1150 * t) * np.exp(-t / 0.006) * 0.4, 0.0003)
def tick(f=2600):
    t = tt(0.03); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.004) + band(noise(0.03), 3000) * np.exp(-t / 0.002) * 0.4, 0.0003)
def hit(at, big=1.0, cr=True):
    fx.add(boom(), at, 0.62 * big); hall.add(band(boom(1.0), 90), at, 0.2 * big)
    if cr: fx.add(crash(), at, 0.4 * big); hall.add(crash(1.0), at, 0.22 * big)
def swell(at, d, gain=0.3, f=(500, 7000)): x = sweep(d, *f, peak=0.96); fx.add(x, at - d, gain); hall.add(x, at - d, gain * 0.25)
def whoosh(at, d=0.5, gain=0.26, f=(300, 3800), peak=0.55): x = sweep(d, *f, peak=peak); fx.add(x, at - d * peak, gain); room.add(x, at - d * peak, gain * 0.2)

# ---------------------------------------------------------------- the piece: D minor, one chord a bar, home on F
CH = {
    "Dm": ("D", ["D3", "A3", "C4", "E4", "F4"]), "Bb": ("Bb", ["Bb2", "F3", "A3", "D4", "F4"]), "F": ("F", ["F3", "A3", "C4", "G4"]),
    "C": ("C", ["C3", "G3", "D4", "E4", "G4"]), "Fend": ("F", ["F3", "C4", "E4", "G4", "A4", "C5"]),
}
ROOT = {"D": "D2", "Bb": "Bb1", "F": "F1", "C": "C2"}
BARS = ["Dm", "Dm", "Dm", "Bb", "F", "C", "Dm", "Bb", "F", "C", "Dm", "Bb", "C", "Dm", None, "C"]
SPANS = [(i * 2.0, 2.0, c) for i, c in enumerate(BARS) if c] + [(28.0, 1.0, "Bb"), (29.0, 1.0, "F"), (32.0, 1.0, "Bb"), (33.0, 1.6, "Fend")]
SPANS.sort()
def chord_at(t): return next(c for a, d, c in SPANS if a <= t < a + d)
FULL = [(12, 16), (16, 22), (26, 32)]
inside = lambda t, spans: any(a <= t < b for a, b in spans)

kicks = []
def k(at, g=1.0): kicks.append(at); drums.add(kick(), at, 0.95 * g)

# pads: closed at the start, open in the drop, wide at the end
for a, d, c in SPANS:
    if a < 2: continue
    level, cut = (0.10, 700) if a < 12 else (0.17, 2400) if inside(a, [(12, 22), (26, 32)]) else (0.12, 1100) if a < 26 else (0.2, 2300) if a < 33 else (0.26, 3200)
    end = d + (0.35 if a < 33 else 0.4)
    for n in CH[c][1]:
        x = strings(note(n), end, cut, attack=0.03 if inside(a, FULL) or a >= 32 else 0.25, release=0.35 if a < 33 else 1.7, seed=int(a))
        pads.add(x, a, level); hall.add(x, a, level * 0.35)
# the drone under the eye
t = tt(2.05); fx.add(fade(sum(np.sin(2 * np.pi * note(n) * t + i) * g for i, (n, g) in enumerate([("D1", 0.5), ("D2", 0.5), ("A2", 0.18), ("Eb3", 0.03)])) * np.minimum(1, t / 0.4), 0.01, 0.06), 0, 0.3)

# drums
for i in range(4): k(i * 0.5, 0.5 if i else 0.0001)
for b in np.arange(2, 5, 0.5): k(b)
for b in (6, 7, 7.75, 8, 9, 9.75): k(b, 0.95)
for b in np.arange(10, 11.5, 0.5): k(b, 0.9)
for a, z in FULL:
    for b in np.arange(a, z, 0.5):
        k(b)
        if round(b * 2) % 2: x = clap(); drums.add(x, b, 0.5); room.add(x, b, 0.22); hall.add(x, b, 0.05)
        drums.add(hat(True), b + 0.25, 0.2, 0.15)
        for s in range(4): drums.add(hat(), b + s * 0.125, [0.1, 0.07, 0.12, 0.075][s] * rng.uniform(0.85, 1.1), -0.25)
        if round(b * 2) % 4 == 3: drums.add(rim(), b + 0.375, 0.14, 0.4)
for b in np.arange(3, 5, 0.25): drums.add(hat(), b + 0.125, 0.1, 0.2)
for b in np.arange(6, 11.5, 0.5): drums.add(hat(), b + 0.25, 0.12, 0.2); drums.add(hat(), b + 0.375, 0.06, -0.2)
for b in (7.0 - 0.0, 9.0): x = clap(); drums.add(x, b, 0.34); room.add(x, b, 0.25)
for b in np.arange(22, 25.6, 1.0): k(b, 0.85); k(b + 0.75, 0.5) if b < 25 else None; x = clap(); drums.add(x, b + 0.5, 0.26); room.add(x, b + 0.5, 0.2)
for b in np.arange(22, 25.6, 0.125): drums.add(hat(), b, 0.07 if round(b * 8) % 2 else 0.11, 0.25)
k(32, 0.9); k(32.5, 0.9)
k(33, 1.1)
def roll(a, z, g0, g1):                                                        # a roll that doubles as it goes
    b, s = a, 0.125
    while b < z - 1e-6:
        q = (b - a) / (z - a); drums.add(clap() * 0.7, b, g0 + (g1 - g0) * q, rng.uniform(-0.3, 0.3)); s = 0.125 if q < 0.5 else 0.0625; b += s
roll(11.0, 11.94, 0.08, 0.3); roll(21.0, 21.94, 0.05, 0.22); roll(32.0, 32.94, 0.05, 0.24)

# bass
PAT = [(0.25, 1), (0.5, 0.7), (0.75, 0.9), (1.0 + 0.25, 1), (1.375, 0.6), (1.75, 1)]
for a, d, c in SPANS:
    r = note(ROOT[CH[c][0]])
    if 2 <= a < 10 or 22 <= a < 26:
        for s, g in ((0.0, 1), (0.75, 0.8), (1.25, 0.9)):
            if a + s < (5 if a < 5 else 99) and not (a + s >= 25.5): bass.add(low(r, 0.3, 5), a + s, 0.5 * g)
    elif a == 10: bass.add(low(r, 1.5, 0.8), a, 0.45)
    elif inside(a, FULL):
        for s, g in PAT:
            if s < d: bass.add(low(r * (2 if s in (0.75, 1.75) else 1), 0.22, 3.2), a + s, 0.62 * g)
    elif a == 32: bass.add(low(r, 0.96, 1.5), a, 0.4)
    elif a >= 33: bass.add(low(r, 1.9, 1.2) * np.exp(-tt(1.9) / 0.9), a, 0.6)

# plucks: sixteenths through the chord, echoing from side to side
def echo(sig, at, g, pan, bus=keys, n=3, step=0.375, fall=0.42):
    for i in range(n + 1): bus.add(sig, at + i * step, g * fall ** i, pan * (1 if i % 2 == 0 else -1))
    hall.add(sig, at, g * 0.4, pan)
ORDER = [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 4, 3, 1, 3, 2, 4]
for b in np.arange(2.0, 33.0, 0.125):
    if 5 <= b < 6 or 11.5 <= b < 12 or 25.5 <= b < 26: continue
    s = int(round(b * 8)) % 16; tones = CH[chord_at(b)][1]
    loud = 0.17 if inside(b, FULL) else 0.10 if b < 12 else 0.12
    if b < 12 and s % 4 == 1: continue
    if 32 <= b: loud = 0.09 + 0.07 * (b - 32)
    f = note(tones[ORDER[s] % len(tones)]) * 2
    echo(pluck(f, 0.4, bright=12 if b < 12 else 7), b, loud * (1.0 if s % 4 == 0 else 0.72) * rng.uniform(0.9, 1.05), 0.45 if s % 2 else -0.45, n=2)

# the tune, in the drop, and under the wins
TUNE = [(0, "A4", .5), (.75, "C5", .25), (1, "D5", .75), (2, "F5", .5), (2.75, "E5", .25), (3, "D5", .75), (4, "C5", .5), (4.75, "A4", .25), (5, "C5", .75), (6, "G4", .5), (6.75, "C5", .25), (7, "E5", .75)]
def lead(at, name, d, g):
    x = strings(note(name), d + 0.25, 3600, attack=0.01, release=0.22, voices=3, spread=0.07); y = pluck(note(name) * 2, 0.7, 5) * 0.9
    keys.add(x, at, g); hall.add(x, at, g * 0.35); echo(y, at, g * 0.7, 0.2, n=2)
for s, n, d in TUNE: lead(12 + s, n, d, 0.27)
for s, n, d in [(0, "A4", .5), (.75, "C5", .25), (1, "D5", .75), (2, "F5", .4), (2.5, "D5", .4), (3, "A5", .4), (3.5, "F5", .4), (4, "E5", .5), (4.75, "D5", .25), (5, "E5", .4), (5.5, "G5", .4)]: lead(26 + s, n, d, 0.27)
for i, n in enumerate(["F4", "A4", "C5", "G5", "C6"]): x = bell(note(n), 1.9); keys.add(x, 33 + i * 0.03, 0.17, (i - 2) * 0.3); hall.add(x, 33 + i * 0.03, 0.2)

# ---------------------------------------------------------------- sound on picture
fx.add(boom(1.6, 32, 50), 0.04, 0.5); whoosh(0.22, 0.34, 0.12, (500, 2600)); room.add(tick(1900), 0.5, 0.3); room.add(tick(2200), 0.75, 0.3)
for i in range(6): room.add(tick(2400 + i * 160), 1.02 + i * 0.022, 0.16)
swell(2.0, 1.1, 0.34); hit(2.0, 1.0)
whoosh(2.86, 0.5, 0.2); x = click(); fx.add(x, 3.02, 0.2); room.add(x, 3.02, 0.15); whoosh(3.28, 0.5, 0.07, (2500, 7000)); x = bell(note("A5"), 0.8); echo(x, 2.55, 0.1, 0.3); echo(bell(note("D6"), 0.7), 4.0, 0.07, -0.3)
for i, (at, f) in enumerate([(5.0, 73), (5.25, 98), (5.5, 131)]): whoosh(at, 0.24, 0.22, (500, 4000), 0.6); x = tom(f); drums.add(x, at, 0.62, (-0.3, 0.3, 0)[i]); room.add(x, at, 0.3); drums.add(clap(), at, 0.3); drums.add(kick(), at, 0.5)
swell(6.0, 0.4, 0.22, (900, 9000)); hit(6.0, 0.6, False)
for i in range(6): f = note(["Bb4", "D5", "F5", "A5", "Bb5", "D6"][i]); x = pluck(f, 0.3, 9); keys.add(x, 6.5 + i * 0.083, 0.26, -0.4 + i * 0.16); room.add(x, 6.5 + i * 0.083, 0.12)
for i, at in enumerate((6.72, 7.12, 7.5)): x = zap(i); fx.add(x, at, 0.17, (-0.4, 0.4, 0)[i]); hall.add(x, at, 0.09); fx.add(zap(i + 9), at + 0.42, 0.1, (0.4, -0.4, 0)[i])
whoosh(7.97, 0.24, 0.3, (400, 2500), 0.8); hit(8.0, 0.6, False); x = click(); fx.add(x, 7.99, 0.3)
for i in range(8): x = tick(1500 + i * 140); fx.add(x, 8.2 + i * 0.1, 0.17, -0.5 + i * 0.14); room.add(x, 8.2 + i * 0.1, 0.14)
whoosh(9.86, 0.5, 0.26, (250, 3000), 0.62); hit(10.0, 0.75)
surf = sweep(2.5, 260, 5200, peak=0.93, q=1.4); fx.add(surf, 9.62, 0.34); hall.add(surf, 9.62, 0.05)
for i in range(3): x = tom([82, 73, 65][i]); drums.add(x, 10.12 + i * 0.1, 0.4, (i - 1) * 0.35); room.add(x, 10.12 + i * 0.1, 0.2)
hit(12.0, 1.15)
for i, at in enumerate((12.0, 12.125, 12.25)): whoosh(at + 0.04, 0.24, 0.26, (600, 5000), 0.5); fx.add(tom((110, 131, 147)[i]), at + 0.03, 0.3, (i - 1) * 0.6)
whoosh(13.18, 0.5, 0.32, (4500, 350), 0.55); x = click(); fx.add(x, 13.4, 0.3); whoosh(13.66, 0.36, 0.14, (900, 4500)); whoosh(14.06, 0.6, 0.18)
for at in (14.5, 15.0, 15.5):
    for i in range(6): fx.add(tick(1900 + 110 * i), at - 0.02 + 0.3 * (i / 6) ** 1.5, 0.1, 0.35)
whoosh(16.06, 0.4, 0.28, (3500, 300), 0.4); hit(16.0, 0.75)
SCALE = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440, 523.3, 587.3, 698.5]
for i in range(12): x = book(SCALE[i]); fx.add(x, 16 + i / 12, 0.4, -0.35 + (i * 37 % 11) / 11 * 0.7); room.add(x, 16 + i / 12, 0.14)
whoosh(17.03, 0.36, 0.26, (300, 5000), 0.6)
at = 17.0
for d in (0.75, 0.75, 0.5, 0.5, 0.5, 0.5, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25): at += d; x = page(); fx.add(x, at - 0.17, 0.42, 0.25); room.add(x, at - 0.17, 0.12)
swell(22.0, 0.9, 0.2, (700, 8000)); hit(22.0, 0.6)
for i, at in enumerate(np.arange(22.05, 25.0, 0.245)): x = book(105 if i % 2 else 92); fx.add(x, at, 0.17, -0.5 + (at - 22) / 3); room.add(x, at, 0.1)
JOBS = [22.05, 22.442, 22.582, 23.28, 23.28, 23.559, 23.838]                  # STEPS in src/scenes/Experience.jsx
for i, at in enumerate(JOBS): x = bell(note(["D5", "F5", "G5", "A5", "C6", "D6", "F6"][i]), 0.9); echo(x, at, 0.11, -0.5 + i * 0.15, n=1); fx.add(tick(1200), at, 0.12)
dust = sweep(0.75, 1200, 9000, peak=0.6, q=1.6)
fx.add(dust, 25.6, 0.24); hall.add(dust, 25.6, 0.08); swell(26.0, 0.5, 0.22, (400, 6000))
for i, at in enumerate((26, 28, 29, 30, 31)):
    hit(at, 1.1 if i == 0 else 0.72)
    if i: x = sweep(0.6, 1500, 9000, peak=0.62, q=1.6); fx.add(x, at - 0.38, 0.2)
    x = bell(note(["D5", "F5", "A5", "C6", "E6"][i]), 1.4); keys.add(x, at, 0.16); hall.add(x, at, 0.2)
x = sweep(1.0, 9000, 700, peak=0.3, q=1.6); fx.add(x, 31.6, 0.2); hall.add(x, 31.6, 0.1); hall.add(boom(1.8, 34, 40), 32.0, 0.3); fx.add(boom(2.0, 34, 40), 32.0, 0.42)
swell(33.0, 0.95, 0.26, (300, 8000)); whoosh(32.42, 0.36, 0.14)
x = click(); fx.add(x, 32.955, 0.55); room.add(x, 32.955, 0.2); hit(33.0, 1.1)
x = sweep(1.4, 900, 7000, peak=0.35, q=1.6); fx.add(x, 33.05, 0.09); hall.add(x, 33.05, 0.06)

# ---------------------------------------------------------------- before the film: the voice, and the dark around it
W = CUES["words"]; u = lambda x: x - PRE                                      # seconds from the very start
bed = Bus(); said = np.zeros(N + SR * 4)
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "voice/narrator.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "f4").astype("f8")
for a, b, at in CUES["voice"]:
    x = fade(raw[int(a * SR):int(b * SR)], 0.012, 0.05); i = int(at * SR); said[i:i + len(x)] += x
def held(x, attack, release):
    """how loud, following quickly up and slowly down"""
    hop = SR // 120; r = np.sqrt((x[:len(x) // hop * hop].reshape(-1, hop) ** 2).mean(1)); y = 0.0; out = []
    for v in r: y += (v - y) * (1 - np.exp(-1 / (120 * (attack if v > y else release)))); out.append(y)
    return np.array(out)
level = held(said, 0.012, 0.09); level = np.clip(level / np.percentile(level[level > 0.02], 92), 0, 1.15)
json.dump([round(float(v), 3) for v in level[:int(PRE * 120) + 2]], open("public/voice.json", "w"))
under = np.interp(np.arange(len(said)) / SR, np.arange(len(level)) / 120, np.clip(held(said, 0.03, 0.22) / 0.12, 0, 1))
# a low chord that opens, holds its breath when the word is gone, and climbs to the eye
for n, g, cut in (("D1", 0.55, 220), ("D2", 0.5, 420), ("A2", 0.3, 520), ("D3", 0.2, 700)):
    x = strings(note(n), 2.75, cut, attack=0.5, release=0.18, seed=1); bed.add(x, u(0), g)
for n, g, cut in (("D2", 0.5, 500), ("A2", 0.34, 700), ("D3", 0.26, 1000), ("F3", 0.2, 1200), ("C4", 0.13, 1500)):
    x = strings(note(n), PRE - W["He"] + 0.08, cut, attack=1.6, release=0.1, seed=2); bed.add(x, u(W["He"] - 0.08), g * 1.15)
x = strings(note("D5"), PRE - W["He"], 4200, attack=1.8, release=0.06, voices=5, spread=0.16) * (0.72 + 0.28 * np.sin(2 * np.pi * 8 * tt(PRE - W["He"])))[:, None]; bed.add(x, u(W["He"]), 0.09); hall.add(x, u(W["He"]), 0.05)
fx.add(boom(2.0, 33, 45), u(0.02), 0.42); hall.add(band(boom(1.0), 80), u(0.02), 0.16)
for i in range(4):                                                            # his steps, as the figure sets its feet down
    at = W["dust"] - 0.1 - i * 1.45 * 100 * 2.35 / 262 / 2
    if at > 0.05: x = book(86); fx.add(x, u(at), 0.2, -0.3 + at * 0.12); hall.add(x, u(at), 0.1)
swell(u(W["vanish"]), 0.55, 0.2, (300, 5000))
x = sweep(1.15, 2600, 7600, peak=0.28, q=1.7); fx.add(x, u(W["dust"]) - 0.06, 0.085); hall.add(x, u(W["dust"]) - 0.06, 0.05)   # "sh" goes on as the wind
fx.add(boom(1.5, 30, 80), u(W["dust"] + 0.14), 0.4); hall.add(boom(1.0, 40, 60), u(W["dust"] + 0.14), 0.2)
b = W["He"] - 0.02; i = 0
while b < W["stop"] - 0.1:                                                    # a clock that will not wait
    g = 0.07 + 0.13 * (b - W["He"]) / 1.7; x = tick(1750 if i % 2 else 2300); fx.add(x, u(b), g, 0.4 if i % 2 else -0.4); room.add(x, u(b), g * 0.7)
    if i % 4 == 0: x = tom(55); drums.add(x, u(b), 0.26)
    b += 0.125; i += 1
swell(0.0, 1.2, 0.17, (240, 7000))
x = band(noise(0.32), 2600, 9000) * np.sin(np.pi * np.linspace(0, 1, int(SR * 0.32))) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * 31 * tt(0.32))); fx.add(x, u(W["building"] - 0.36), 0.06, -0.2)   # the plan is drawn
for i in range(8):                                                            # and the letters are laid
    at = u(W["building"] + 0.02 + i * 0.028); x = rim(620 * 2 ** (i / 7)); fx.add(x, at, 0.17, -0.5 + i * 0.13); room.add(x, at, 0.16); x = book(120 + i * 14); fx.add(x, at + 0.05, 0.13, -0.5 + i * 0.13)
x = tt(0.27); x = np.sin(2 * np.pi * np.cumsum(1500 * (0.24 ** (x / 0.27))) / SR) * (x / 0.27) ** 2; fx.add(fade(x, 0.002, 0.004), u(W["stop"] - 0.27), 0.07, 0.35)
x = tom(98); drums.add(x, u(W["stop"]), 0.6, 0.25); room.add(x, u(W["stop"]), 0.3); fx.add(click(), u(W["stop"]), 0.25, 0.25)
whoosh(u(PRE - 0.04), 0.4, 0.3, (260, 3600), 0.8); hit(0.03, 0.75)

# ---------------------------------------------------------------- the desk
clock = np.arange(N + SR * 4) / SR
duck = np.ones(len(clock))
for at in kicks:
    if at < 2: continue
    d = clock - at - PRE; duck = np.minimum(duck, np.where(d < 0, 1, 1 - 0.72 * np.exp(-np.maximum(0, d - 0.03) / 0.095)))
duck = duck[:, None]

def reverb(x, d, lo, hi, pre=0.012):
    n = int(SR * d); t = np.arange(n) / SR; ir = np.random.default_rng(5).normal(0, 1, (n, 2)) * (np.exp(-t / (d * 0.17)) * np.minimum(1, t / 0.004))[:, None]
    ir = sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0)); p = int(pre * SR)
    out = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1); return np.pad(out, ((p, 0), (0, 0)))[:len(x)]
def hp(x, f): return sosfilt(butter(2, f, "high", fs=SR, output="sos"), x, axis=0)

def shelf(x, f, db, high):
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; c = np.cos(w); al = np.sin(w) / 2 * np.sqrt(2); q = 2 * np.sqrt(A) * al; m = 1 if high else -1
    b = [A * ((A + 1) + m * (A - 1) * c + q), -2 * m * A * ((A - 1) + m * (A + 1) * c), A * ((A + 1) + m * (A - 1) * c - q)]
    a = [(A + 1) - m * (A - 1) * c + q, 2 * m * ((A - 1) - m * (A + 1) * c), (A + 1) - m * (A - 1) * c - q]
    return sosfilt(np.array([[*b, *a]]) / a[0], x, axis=0)

def speech():
    """the voice made ready: rumble out, chest and consonants up, evened, and set in a small and a very large room"""
    x = hp(said[:, None], 72); x = shelf(shelf(x, 170, 2.0, False), 3600, 3.0, True)[:, 0]
    lev = np.sqrt(sosfiltfilt(butter(1, 14, "low", fs=SR, output="sos"), x ** 2).clip(1e-9)); x = x * np.where(lev > 0.07, (lev / 0.07) ** -0.45, 1)
    wet = np.stack([x, x], 1); return wet + reverb(hp(wet, 220), 0.5, 250, 7000, 0.008) * 0.22 + reverb(hp(wet, 260), 2.6, 300, 6000, 0.045) * 0.2

VOICE = 2.3
def master(tail):
    mix = drums.x * 0.92 + hp(bass.x, 28) * (0.25 + 0.75 * duck) + hp(keys.x, 180) * (0.45 + 0.55 * duck) + hp(pads.x, 130) * duck * 1.35 + fx.x + hp(bed.x, 30)
    mix += reverb(hp(room.x, 160), 0.7, 200, 9000) * 0.9 + reverb(hp(hall.x, 200), 3.0, 240, 7000, 0.025) * (0.5 + 0.5 * duck) * 0.95
    # lean below, open above: most people will hear this through a telephone
    mix = shelf(shelf(hp(mix, 30), 85, -5.5, False), 4200, 3.2, True); mix = mix[:N]
    mix *= 10 ** (-8 * under[:N, None] / 20)                                 # everything makes way for the voice
    # a second of air at the end, so that nothing is cut
    if tail:
        g = np.ones(N); a = int((PRE + END - 0.8) * SR); g[a:] = np.cos(np.linspace(0, np.pi / 2, N - a)) ** 1.2; mix *= g[:, None]
    # glue: a slow, gentle compressor over everything, then a soft ceiling
    lev = np.sqrt(sosfiltfilt(butter(1, 9, "low", fs=SR, output="sos"), (mix ** 2).mean(1)).clip(1e-9)); th = 0.22
    mix *= np.where(lev > th, (lev / th) ** -0.32, 1)[:, None]
    return mix + speech()[:N] * VOICE

def loud(x):
    """integrated loudness, BS.1770"""
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0); y = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y, axis=0)
    w, h = int(0.4 * SR), int(0.1 * SR); c = np.vstack([np.zeros((1, 2)), np.cumsum(y ** 2, 0)]); p = np.array([(c[i + w] - c[i]).sum() / w for i in range(0, len(x) - w, h)]); L = -0.691 + 10 * np.log10(p + 1e-12)
    q = p[L > -70]; r = -0.691 + 10 * np.log10(q.mean()) - 10; return -0.691 + 10 * np.log10(p[(L > -70) & (L > r)].mean())
def limit(x, top=0.84):
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    peak = np.abs(x).max(1); n = int(0.004 * SR); g = np.minimum(1, top / np.maximum(maximum_filter1d(peak, 2 * n + 1), 1e-9)); return x * uniform_filter1d(g, n)[:, None]

if __name__ == "__main__":
    for name in ("sound", "sound-loop"):
        if name == "sound-loop":
            whoosh(END - 0.06, 0.36, 0.2, (2600, 300), 0.8)
        m = master(True); m /= np.abs(m).max()
        g = 10 ** ((-14 - loud(m)) / 20)
        for _ in range(5): y = limit(1.05 * np.tanh(m * g / 1.05)); g *= 10 ** ((-14 - loud(y)) / 20)
        m = y
        print(name, "LUFS", round(loud(m), 2), "peak", round(20 * np.log10(np.abs(m).max()), 2)); wavfile.write(f"public/{name}.wav", SR, (m * 32767).astype("<i2"))
