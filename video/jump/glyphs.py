"""Letter shapes for the solid type: python3 glyphs.py -> glyphs.js (Albert Sans, weight 800, one em = 1)"""
import json, os
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
here = os.path.dirname(os.path.abspath(__file__)); f = TTFont(f"{here}/../public/albert-sans.woff2"); em = f["head"].unitsPerEm
f = instantiateVariableFont(f, {"wght": 800}); cmap, glyphs = f.getBestCmap(), f.getGlyphSet(); out = {}
def simple(value):
    """a curve with many handles becomes many curves with one"""
    for op, a in value:
        if op == "qCurveTo":
            for pair in decomposeQuadraticSegment(a): yield op, pair
        else: yield op, a
for c in [chr(i) for i in range(32, 127)] + list("×ı–é’"):
    if ord(c) not in cmap: print("no", c); continue
    pen = DecomposingRecordingPen(glyphs); glyphs[cmap[ord(c)]].draw(pen)
    out[c] = {"w": round(glyphs[cmap[ord(c)]].width / em, 4), "d": [[op, [[round(x / em, 4), round(y / em, 4)] for x, y in (p for p in a if p)]] for op, a in simple(pen.value)]}
open(f"{here}/glyphs.js", "w").write("/* Albert Sans, weight 800, one em = 1; made by glyphs.py */\nexport default " + json.dumps(out, separators=(",", ":")) + ";\n"); print(len(out), f["OS/2"].sCapHeight / em, f["OS/2"].sxHeight / em)
