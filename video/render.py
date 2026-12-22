"""Pictures of the whole film, and the finished files.
python3 render.py frames          every frame, and eight per frame where things move fast (draws only those that are not there yet)
python3 render.py film            lays the eight over each other, as a shutter does, and joins picture and sound
python3 render.py master          the same 4:5 picture alone, close to lossless and with the longer end, to cut the small files from"""
import glob, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
OUT = os.environ.get("OUT", "out"); FPS = 60; SUBS = 8
CUES = json.load(open("src/cues.json")); PRE, END = CUES["pre"], CUES["end"]; HEAD = round(PRE * FPS); LAST = HEAD + round(END * FPS) - 1; HELD = LAST + round(CUES["hold"] * FPS)
frame = lambda t: HEAD + round(t * FPS)      # times are the film's: the eye opens at 0, after the voice
BROWSER = os.environ.get("BROWSER")
FAST = [(-PRE, 0), (1.86, 3.3), (4.98, 6.0), (6.5, 7.3), (7.83, 8.0), (9.6, 10.8), (11.5, 14.7), (14.92, 15.38), (15.42, 17.6), (17.6, 17.84), (18.26, 18.6), (18.76, 19.1), (19.26, 19.6), (19.76, 20.1), (20.26, 25.0), (25.6, 26.0), (32.0, 32.95)]
LOOP = END - 0.35; GLOW = [(-PRE, 0), (25.7, 32.4)]
GRAIN = np.round(np.random.default_rng(3).normal(0, 1.7, (2320, 1480, 1))).astype("i2")

def jobs():
    """the frames that are still missing, in runs"""
    want = {("film", 0): range(0, HELD + 1), **{("film", s): [n for a, b in FAST for n in range(frame(a), frame(b))] for s in range(1, SUBS)}, **{("loop", s): range(frame(LOOP), LAST + 1) for s in range(SUBS)}}
    j = []
    for (kind, s), ns in want.items():
        run = []
        for n in [n for n in ns if not os.path.exists(f"{OUT}/{kind}-{s}/{n:04d}.jpg")] + [None]:
            if run and (n != run[-1] + 1 if n is not None else True) or len(run) == 150: j.append((run[0], run[-1], s, kind == "loop")); run = []
            if n is not None: run.append(n)
    return j

def frames():
    if not os.path.exists(f"{OUT}/bundle/index.html"): subprocess.run(["npx", "remotion", "bundle", "src/index.jsx", f"--out-dir={os.path.abspath(OUT)}/bundle", "--log=error"], check=True)
    for a, b, s, loop in jobs():
        name = f"{'loop' if loop else 'film'}-{s}"
        tmp = f"{OUT}/tmp"; subprocess.run(["rm", "-rf", tmp])
        subprocess.run(["npx", "remotion", "render", f"{OUT}/bundle", "Reel", tmp, "--sequence", f"--frames={a}-{b}", "--image-format=jpeg", "--jpeg-quality=96", "--concurrency=4", "--gl=swangle", "--log=error", "--timeout=60000",
                        f'--props={{"sub":{s / SUBS},"loop":{str(loop).lower()}}}', *([f"--browser-executable={BROWSER}"] if BROWSER else [])], check=True)
        os.makedirs(f"{OUT}/{name}", exist_ok=True); got = glob.glob(f"{tmp}/*.jpeg"); assert len(got) == b - a + 1, (name, a, len(got))
        for f in got: os.replace(f, f"{OUT}/{name}/{int(re.findall(r'(\d+)\.jpeg', f)[0]):04d}.jpg")
        print(name, a, b, flush=True)
    print("all frames done", flush=True)

LIN = (np.arange(256) / 255.0) ** 2.2
LIN = LIN.astype("f4"); GAM = np.round((np.arange(4097) / 4096) ** (1 / 2.2) * 255).astype("u1")
def picture(n, loop):
    import cv2
    p = [f"{OUT}/film-{s}/{n:04d}.jpg" for s in range(SUBS)]
    if loop and n >= frame(LOOP): p = [f"{OUT}/loop-{s}/{n:04d}.jpg" for s in range(SUBS)]
    im = [cv2.imread(q) for q in p if os.path.exists(q)]
    out = im[0] if len(im) == 1 else GAM[(sum(LIN[i] for i in im) / len(im) * 4096).astype("u2")]
    if any(a <= n / FPS - PRE < b for a, b in GLOW):    # a little grain, or the soft lights in the dark show rings
        y, x = np.random.default_rng(n).integers(0, 400, 2); out = np.clip(out + GRAIN[y:y + 1920, x:x + 1080], 0, 255).astype("u1")
    return out

def film():
    """both files in one go: the reel ends in the dark in which it begins, so that it loops; the 4:5 cut holds the address"""
    from collections import deque
    from concurrent.futures import ThreadPoolExecutor
    def encoder(name, wav, crop):
        return name, subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1080x1920", "-r", str(FPS), "-i", "-", "-i", wav, "-vf", crop + "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-aq-mode", "3", "-maxrate", "24M", "-bufsize", "40M", "-profile:v", "high", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-g", "120",
            "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str((LAST + 1) / FPS), "-movflags", "+faststart", f"{OUT}/{name}"], stdin=subprocess.PIPE)
    enc = [encoder("reel-9x16.mp4", "public/sound-loop.wav", ""), encoder("linkedin-4x5.mp4", "public/sound.wav", "crop=1080:1350:0:278,")]
    def both(n): x = picture(n, False).tobytes(); return (picture(n, True).tobytes() if n >= frame(LOOP) else x), x
    with ThreadPoolExecutor(3) as pool:
        wait = deque(); n = 0
        while n <= LAST or wait:
            while n <= LAST and len(wait) < 9: wait.append(pool.submit(both, n)); n += 1
            for (_, e), x in zip(enc, wait.popleft().result()): e.stdin.write(x)
            if n % 300 == 0: print(n, flush=True)
    for name, e in enc: e.stdin.close(); assert e.wait() == 0; print(name, os.path.getsize(f"{OUT}/{name}") // 1000, "kB", flush=True)

def master():
    from concurrent.futures import ThreadPoolExecutor
    e = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1080x1350", "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "8", "-g", "60",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", f"{OUT}/master-4x5.mp4"], stdin=subprocess.PIPE)
    with ThreadPoolExecutor(3) as pool:
        for a in range(0, HELD + 1, 60):
            for x in pool.map(lambda n: picture(n, False)[278:1628].tobytes(), range(a, min(HELD + 1, a + 60))): e.stdin.write(x)
    e.stdin.close(); assert e.wait() == 0

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if sys.argv[1] == "frames": frames()
    elif sys.argv[1] == "master": master()
    else: film()
