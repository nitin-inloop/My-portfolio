"""The three plates of the portfolio's hero, drawn again at full reel size, 1080 x 1920, 60 frames a second.
The drawings are the site's own (../films); only the size and the timing are new.
    python3 plates.py hook|reason|perceive|act [part of 4 | test second second ...]"""
import os, sys
os.environ['OMP_NUM_THREADS'] = '1'
D = os.path.dirname(os.path.abspath(__file__)) + '/'
sys.path.insert(0, D + '../films')
import warnings; warnings.filterwarnings('ignore')
from panels import *
from eye import Eye, noise
import walk as wk
import wave as wv
cv2.setNumThreads(1)
W, H, FPS = 1080, 1920, 60
OUT = os.environ.get('PLATES', D + 'public/plates') + '/'
cl = lambda x: np.clip(x, 0, 1)
out3 = lambda x: 1 - (1 - cl(x)) ** 3
out5 = lambda x: 1 - (1 - cl(x)) ** 5
in3 = lambda x: cl(x) ** 3
back = lambda x, s=1.4: 1 + (s + 1) * (cl(x) - 1) ** 3 + s * (cl(x) - 1) ** 2
io = lambda x: ease(x)


class Look(Eye):
    """The eye with a camera: R is its half width in px, (cx, cy) its middle; o how far it is open, (gx, gy) where
    it looks, rp the pupil. `quiet` fades the engraving out where words will stand."""
    NOISE = None

    def __init__(s):
        if Look.NOISE is None:
            Look.NOISE = [noise(900, 700, q, n) for q, n in ((26 * .55, 5), (9 * .55, 6))]
        s.w, s.h = W, H
        s.paper = 1 + noise(H, W, .8, 2) * .014 + noise(H, W, 40, 3) * .010
        c = lambda x: np.where(np.abs(x) < 1, np.cos(np.pi * np.clip(x, -1, 1) / 2), 0)
        s.b = lambda x: .07 * x
        s.uo = lambda x: s.b(x) + .53 * c(np.clip(x + .10 * (1 - x * x) * (np.abs(x) < 1), -1, 1)) ** .86
        s.lo = lambda x: s.b(x) - .31 * c(np.clip(x - .10 * (1 - x * x) * (np.abs(x) < 1), -1, 1)) ** 1.05
        rng = np.random.default_rng(11)
        s.lash = [(x, rng.uniform(.85, 1.12), rng.uniform(-.05, .05)) for x in np.linspace(-.80, .965, 50)]
        s.low = [(x, rng.uniform(.7, 1.1), rng.uniform(-.06, .06)) for x in np.linspace(-.55, .93, 34)]
        s.hairs = []
        for _ in range(520):
            x = rng.uniform(-1.05, 1.18); mid = .93 - .12 * (x - .15) ** 2 - (.10 * max(0, x - .55)); th = .105 * (1 - .62 * max(0, (x + .2) / 1.4)); y = mid + rng.uniform(-1, 1) * th
            a = np.radians(62 - 46 * (x + 1.05) / 2.2 + rng.uniform(-9, 9) + (-(y - mid) / th) * 20); ln = rng.uniform(.13, .24)
            P = []
            for q in np.linspace(0, 1, 7): aa = a - q * .55; P.append((x + ln * q * np.cos(aa), y + ln * q * np.sin(aa) * .9))
            s.hairs.append((P, rng.uniform(1.5, 2.6)))

    def stroke(s, img, P, wd):
        Q = [s.px(*p) for p in P]
        if all(q[0] < -3200 or q[0] > (W + 200) * 16 or q[1] < -3200 or q[1] > (H + 200) * 16 for q in Q): return
        n = len(P) - 1
        for i in range(n): cv2.line(img, Q[i], Q[i + 1], min(1., .35 + wd * (1 - i / n) / 1.5), max(1, int(round(wd * (1 - i / n)))), cv2.LINE_AA, 4)

    def see(s, R, cx, cy, o, gx, gy, rp, quiet=None, on=0., t=0.):
        s.R, s.cx, s.cy = R, cx, cy
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); X = (xx - cx) / R; Y = (cy - yy) / R; k = max(R / 340, .74)
        U, L, B = (f(X).astype(np.float32) for f in (s.uo, s.lo, s.b))
        mx, my = (X * 187 + 350).astype(np.float32), (Y * 187 + 450).astype(np.float32)
        n1, n2 = (cv2.remap(n, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) for n in Look.NOISE)
        q = 1. if quiet is None else 1 - quiet
        u = L + (U - L) * o; l = L - .02 * (1 - o) * (U - B)
        ink = np.zeros((H, W), np.float32)
        v = np.maximum(Y - u, 0)
        for _ in range(3): v = np.maximum(Y - B - (u - B) * np.exp(-v / .62), 0)
        cr = .165 + .10 * (1 - o); mid = np.exp(-(X / 1.05) ** 4)
        D_ = .13 + .16 * np.exp(-v / .05) + mid * (.80 * np.exp(-((v - cr) / .020) ** 2) + .46 * np.where(v > cr, np.exp(-(v - cr) / .15), 0)) + .20 * np.exp(-((v - .62) / .2) ** 2) * (1 - ease((X + .75) / 1.5)) + .26 * ease((np.abs(X) - .72) / .45) * np.exp(-v / .4) + n1 * .03
        D_ = np.clip(D_, .07, .93) * q + (q - 1) * .09
        A = s.lines(v * R / (7.4 * k) + n2 * .035, 7.4 * k, D_); cross = s.lines((X * .8 + Y * .62) * R / (7 * k), 7 * k, np.clip((D_ - .46) * 1.1, 0, .6)); up = Y >= u; ink = np.where(up, np.maximum(A, cross), ink)
        d = np.maximum(l - Y, 0)
        for _ in range(3): d = np.maximum(B + (l - B) * np.exp(-d / .7) - Y, 0)
        D_ = .12 + .10 * np.exp(-d / .03) + mid * (.38 * np.exp(-((d - .20 - .05 * X) / .032) ** 2) + .16 * np.where(d > .2, np.exp(-(d - .2) / .2), 0)) + .24 * ease((np.abs(X) - .74) / .4) * np.exp(-d / .35) + n1 * .03
        D_ = np.clip(D_, .06, .9) * q + (q - 1) * .09
        A = s.lines(d * R / (7.8 * k) + n2 * .035, 7.8 * k, D_); ink = np.where(Y <= l, A, ink)
        In = (Y < u) & (Y > l); sh = np.exp(-np.maximum(u - Y, 0) / .085)
        D_ = .10 + .62 * sh + .34 * np.abs(X) ** 3 + .16 * np.exp(-np.maximum(Y - l, 0) / .05); ball = s.lines((Y - .085) * R / (6.6 * k) / np.sqrt(np.maximum(1 - .55 * X * X, .2)), 6.6 * k, np.clip(D_, .05, .9))
        r = np.hypot(X - gx, Y - gy); th = np.arctan2(Y - gy, X - gx); ri = .435
        qq = np.clip((r - rp) / (ri - rp), 0, 1); f = np.sin(th * 23 + 3 * np.sin(th * 5)) * .5 + np.sin(th * 61 + 1.7) * .5
        Di = .40 + .16 * f * (1 - qq) + .38 * np.exp(-((qq - 1) / .10) ** 2) + .30 * np.exp(-(qq / .10) ** 2) - .14 * np.exp(-((qq - .36) / .10) ** 2) + .55 * sh - .16 * np.maximum(0, -np.sin(th))
        n = 110; ir = s.lines(th / (2 * np.pi) * n + .10 * np.sin(r * 60 + th * 7), np.maximum(2 * np.pi * r * R / n, 2.2), np.clip(Di, .12, .97)); ir = np.maximum(ir, s.lines(r * R / (9 * k), 9 * k, np.clip((Di - .5) * .9, 0, .6)))
        m = np.clip((ri - r) * R + .5, 0, 1); ball = ball * (1 - m) + ir * m; m = np.clip((rp - r) * R + .5, 0, 1); ball = ball * (1 - m) + m
        ink = np.where(In, ball, ink)
        if R < 2600:
            xs = np.linspace(-1, 1, 90); ue = s.lo(xs) + (s.uo(xs) - s.lo(xs)) * o; le = s.lo(xs) - .02 * (1 - o) * (s.uo(xs) - s.b(xs))
            for i in range(89):
                cv2.line(ink, s.px(xs[i], ue[i]), s.px(xs[i + 1], ue[i + 1]), 1., max(1, int(round((3 + 5 * (1 - xs[i] ** 2)) * k))), cv2.LINE_AA, 4); cv2.line(ink, s.px(xs[i], le[i]), s.px(xs[i + 1], le[i + 1]), 1., max(1, int(round(2 * k))), cv2.LINE_AA, 4)
            for x, ln, j in s.lash:
                y = s.lo(np.array(x)) + (s.uo(np.array(x)) - s.lo(np.array(x))) * o; dr = (-1 if x < -.25 else 1) * (.25 + .75 * abs(x + .25)); Ln = .215 * ln * (.72 + .45 * (x + .8) / 1.8); a0 = np.radians(90 - dr * 52) + j; c = .95 * np.sign(-dr) * -1; tilt = (1 - min(o, 1)) * 1.75
                P = []; px_, py_ = x, float(y)
                for g in range(8): P.append((px_, py_)); a = a0 + (g / 7) * c * .55 * (1 - 2 * (1 - min(o, 1))); px_ += Ln / 7 * np.cos(a); py_ += Ln / 7 * np.sin(a) * (1 - tilt)
                s.stroke(ink, P, 4.4 * k)
            for x, ln, j in s.low:
                y = float(s.lo(np.array(x))); a0 = np.radians(-90 + x * 48) + j; P = [(x + .095 * ln * g / 4 * np.cos(a0 + g * .07 * np.sign(x)), y - .012 + .095 * ln * g / 4 * np.sin(a0 + g * .07 * np.sign(x))) for g in range(5)]; s.stroke(ink, P, 2.2 * k)
            for P, wd in s.hairs: s.stroke(ink, P, wd * R / 340)
        out = (BONE * s.paper[..., None]) * (1 - ink[..., None]) + INK * ink[..., None]
        if on > .02:
            see = s.sees(t, int(rp * R * 2) + 2); hh = see.shape[0]; x0 = int(round(cx + gx * R - hh / 2)); y0 = int(round(cy - gy * R - hh / 2)); g = out[y0:y0 + hh, x0:x0 + hh]; mk = (np.clip((rp - r) * R - .5, 0, 1) * In)[y0:y0 + hh, x0:x0 + hh]
            g[:] = np.maximum(g, see * (mk * on)[..., None])
        hx, hy = gx - .165, gy + .150; z = R * .05
        w1 = np.clip(1 - np.maximum(np.abs(X - hx - .10 * (Y - hy)) / .062, np.abs(Y - hy) / .078), 0, 1); bar = (np.abs(X - hx - .10 * (Y - hy)) > .005) & (np.abs(Y - hy) > .005); w1 = np.clip(w1 * z, 0, 1) * bar * In
        return out * (1 - w1[..., None]) + np.array([.97, .99, 1.], np.float32) * w1[..., None]


EYEY = 880          # where the pupil sits on the frame
yy = np.mgrid[0:H, 0:W][0].astype(np.float32)


def hook():
    """0 to 2 s: shut; opens on the first beat; looks left, right, at you; then the camera goes in through the pupil."""
    E = Look()
    def f(t):
        o = .035 + (back((t - .10) / .26, 1.1) * .99 if t > .10 else 0)
        sac = lambda a: out5((t - a) / .09)
        gx = .02 - .20 * sac(.50) + .40 * sac(.75) - .22 * sac(1.0); gy = .085 - .02 * sac(.5) + .03 * sac(.75) - .01 * sac(1.)
        rp = .15 + .02 * np.sin(t * 9) * (t < 1) + .115 * back((t - 1.0) / .22, 2.)
        z = cl((t - 1.42) / .58); R = (500 + 70 * t) * (1 + (z ** 3.2) * 11)
        c = io((t - .95) / .35); px, py = 540, EYEY                                      # from the eye in the middle to the pupil in the middle
        cx = 540 - gx * R * c; cy = EYEY + gy * R * c + (1 - c) * .085 * R * .6
        return E.see(R, cx, cy, o, gx, gy, rp), (cx + gx * R, cy - gy * R, rp * R)
    return f, 2.0


def perceive():
    """2 s: shut, open, follows the word as it is set below, and a runner crosses what it sees."""
    E = Look()
    def f(t):
        o = .03 + (back((t - .02) / .24, 1.1) * .98 if t > .02 else 0)
        go = io((t - .25) / .75); look = out3((t - .12) / .14)
        gx = (-.17 * look + .36 * go) * (1 - out3((t - 1.18) / .16)); gy = .085 - .055 * look * (1 - out3((t - 1.18) / .16))
        rp = .165 + .125 * io((t - .06) / .35); R = 505 + 26 * t
        q = io((yy - 1165) / 110) * (1 - io((yy - 1455) / 130))
        cx, cy = 540, 790
        return E.see(R, cx, cy, o, gx, gy, rp, q, on=io((t - .2) / .3), t=4.2 + t * 1.05), (cx + gx * R, cy - gy * R, rp * R)
    return f, 2.0


def reason():
    """2 s: the cells grow from their axons up to the last twig, and signals run down through them."""
    z = np.load(S + 'neuron.npz'); a = z['a'].astype(np.float32) / 255; kn = z['kn'].astype(np.float32); ph = np.where(z['kn'], z['ph'].astype(np.float32), 0)
    sc = 1.22; cx, cy = 1085, 1125; fit_ = lambda i: fit(i, W, H, cx, cy, sc)
    A = cl(fit_(a)); K = fit_(kn); P = np.where(K > .05, fit_(ph) / np.maximum(K, .05), np.nan); known = cl(K * 1.6)
    far = np.where(np.isnan(P), 343 - (H - yy) / H * 760, P); paper = (1 + cv2.GaussianBlur(np.random.default_rng(4).normal(0, 1, (H, W)).astype(np.float32), (0, 0), .8) * .018)[..., None]
    def f(t):
        head = 360 - 830 * (cl(t / 1.05) ** .8); grow = cl((far - head) / 14); tip = np.exp(-((far - head) / 16) ** 2) * (t < 1.1)
        g = np.zeros_like(A)
        for t0, amp in ((.72, 1.), (1.12, .8), (1.5, 1.)): x = (-470 + (t - t0) * 980 - far) / 62; g = np.maximum(g, amp * np.where(x > 0, np.exp(-x * 1.1), np.exp(-(x * 3.2) ** 2)))
        g = cl(np.maximum(g * known, tip * .9)); ink = A * grow
        glow = cl(cv2.GaussianBlur(cv2.resize(g * ink, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 3.2) * 1.3)
        glow = cv2.resize(glow, (W, H))[..., None]; g, ink = g[..., None], ink[..., None]
        base = LILAC * paper; base = base + (WHITE - base) * np.clip(glow, 0, .8)
        return base * (1 - ink) + (INK + (1 - INK) * g) * ink, None
    return f, 2.0


class Tall(wv.Wave):
    def __init__(s, k, o, paper):
        super().__init__(W, H, at=o, size=k, bold=1., bands=13, ss=2)
        s.paper = np.empty((H * 2, W * 2, 3), np.uint8); s.paper[:] = paper


def act():
    """2.5 s: the wave comes up out of the bottom edge and throws its spray; then the camera goes into its stripes.
    Drawn on two papers, so what is not wave can be cut away."""
    a = Tall(1.8, (0, 0), (0, 0, 0)); b = Tall(1.8, (0, 0), (255, 255, 255)); F = np.float32([118, 372])
    def f(t):
        up = 1200 * (1 - back((t - .16) / .72, .9)); z = in3((t - 1.90) / .55); k = (1.80 + .05 * t) * (1 + 3.9 * z)
        at = F * (1.80 + .05 * t) + np.float32([-70, 640 + up + 22 * np.sin(t * 2.4)]); at = at + (np.float32([540, 960]) - at) * io((t - 1.85) / .55)
        for w in (a, b): w.k, w.o, w.b = k, at - F * k, 1.12
        tt = 7.7 + t * 1.15; A, B = (w.frame(tt) for w in (a, b)); al = cl(1 - (B - A).mean(2)); return np.dstack([A / np.maximum(al, .02)[..., None], al]), None
    return f, 2.45


SCENES = dict(hook=hook, perceive=perceive, reason=reason, act=act)
if __name__ == '__main__':
    import json
    name = sys.argv[1]; f, T_ = SCENES[name](); n = int(round(T_ * FPS))
    u8 = lambda x: np.clip(x * 255, 0, 255).astype(np.uint8)
    if len(sys.argv) > 2 and sys.argv[2] == 'test':
        import time; t0 = time.time(); F = []
        for t in map(float, sys.argv[3:]):
            i = u8(f(t)[0]); F.append((i[..., :3] * (i[..., 3:] / 255.) + np.array([163, 223, 134]) * (1 - i[..., 3:] / 255.)).astype(np.uint8) if i.shape[2] == 4 else i)
        print(name, round((time.time() - t0) / len(F), 2)); cv2.imwrite(OUT + f'../{name}-test.png', cv2.resize(np.hstack(F), None, fx=.4, fy=.4, interpolation=cv2.INTER_AREA)); sys.exit()
    os.makedirs(OUT + name, exist_ok=True); q = int(sys.argv[2]); marks = {}
    for i in range(q, n, 4):
        im, m = f(i / FPS); marks[i] = m and [round(float(v), 1) for v in m]
        cv2.imwrite(OUT + f'{name}/{i:03d}.webp', u8(im), [cv2.IMWRITE_WEBP_QUALITY, 90])
    if any(marks.values()): json.dump(marks, open(OUT + f'{name}.{q}.json', 'w'))
