"""Letter shapes for the solid type: python3 glyphs.py -> glyphs.json (Albert Sans, weight 800, one em = 1)"""
import json, os
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
here = os.path.dirname(os.path.abspath(__file__)); f = TTFont(f"{here}/../public/albert-sans.woff2"); em = f["head"].unitsPerEm
f = instantiateVariableFont(f, {"wght": 800}); cmap, glyphs = f.getBestCmap(), f.getGlyphSet(); out = {}
def soft(text):
    """ı: an i without its dot"""
    return cmap.get(ord(text))
for c in "NitinMshraHI'm,vision.https:/AEgeMultimodal&AcSyProductsbefoPhDck!10×9ı":
    if c in out or not soft(c): print("no", c) if not soft(c) else None; continue
    pen = DecomposingRecordingPen(glyphs); glyphs[soft(c)].draw(pen)
    out[c] = {"w": round(glyphs[soft(c)].width / em, 4), "d": [[op, [[round(x / em, 4), round(y / em, 4)] for x, y in (p for p in a if p)]] for op, a in pen.value]}
json.dump(out, open(f"{here}/glyphs.json", "w"), separators=(",", ":")); print(len(out), {c: out[c]["w"] for c in "Niti"}, f["OS/2"].sCapHeight / em, f["OS/2"].sxHeight / em)
