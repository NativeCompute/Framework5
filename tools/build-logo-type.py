#!/usr/bin/env python3
"""Typeset the "F5" mark in Framework5's own fonts and a few geometric ones.

Each font gives two SVGs (text outlined, no font needed at runtime):
  brand/logos/type/<slug>-mark.svg     F5, white F + accent 5
  brand/logos/type/<slug>-lockup.svg   F5 + "Framework5" in the same family

Needs: pip install fonttools uharfbuzz
Fonts: Google Fonts TTFs (all OFL) from github.com/google/fonts, in one folder.
Run:   python3 tools/build-logo-type.py path/to/font-folder
"""
import io
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "brand" / "logos" / "type"
TEXT, ACCENT = "#f4f4f5", "#ff6b1a"

# slug, file, mark weight, word weight, mark tracking (em), label, group
FONTS = [
    ("urbanist", "Urbanist[wght].ttf", 800, 600, -0.02, "Urbanist", "Framework5 font"),
    ("questrial", "Questrial-Regular.ttf", None, None, 0.0, "Questrial", "Framework5 font"),
    ("numans", "Numans-Regular.ttf", None, None, 0.0, "Numans", "Framework5 font"),
    ("jost", "Jost[wght].ttf", 600, 500, 0.0, "Jost", "Geometric"),
    ("outfit", "Outfit[wght].ttf", 700, 500, -0.02, "Outfit", "Geometric"),
    ("sora", "Sora[wght].ttf", 700, 500, -0.03, "Sora", "Geometric"),
    ("lexend", "Lexend[wght].ttf", 600, 500, -0.02, "Lexend", "Geometric"),
    ("unbounded", "Unbounded[wght].ttf", 700, 500, 0.0, "Unbounded", "Geometric"),
    ("michroma", "Michroma-Regular.ttf", None, None, 0.02, "Michroma", "Geometric"),
]

_cache = {}


def load(path, weight):
    key = (path, weight)
    if key not in _cache:
        tt = TTFont(path)
        if weight and "fvar" in tt:
            tt = instancer.instantiateVariableFont(tt, {"wght": weight})
        buf = io.BytesIO()
        tt.save(buf)
        data = buf.getvalue()
        _cache[key] = (TTFont(io.BytesIO(data)), hb.Font(hb.Face(data)))
    return _cache[key]


def shape(path, weight, text, size, tracking):
    """[(char, d)], advance, (xmin, ymin, xmax, ymax) with baseline y=0."""
    tt, hbf = load(path, weight)
    s = size / tt["head"].unitsPerEm
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbf, buf, {"kern": True})
    gs, names = tt.getGlyphSet(), tt.getGlyphOrder()
    out, x = [], 0.0
    bp = BoundsPen(gs)
    for i, (inf, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        m = (s, 0, 0, -s, x + pos.x_offset * s, -pos.y_offset * s)
        pen = SVGPathPen(gs)
        gs[names[inf.codepoint]].draw(TransformPen(pen, m))
        gs[names[inf.codepoint]].draw(TransformPen(bp, m))
        out.append((text[inf.cluster], pen.getCommands()))
        x += pos.x_advance * s + (tracking * size if i < len(text) - 1 else 0)
    return out, x, bp.bounds


def cap(path, weight, size):
    tt, _ = load(path, weight)
    return tt["OS/2"].sCapHeight / tt["head"].unitsPerEm * size


def paths(glyphs, color5=ACCENT, first=TEXT):
    return "".join(f'<path fill="{color5 if c == "5" else first}" d="{d}"/>' for c, d in glyphs)


def svg(x, y, w, h, body, label):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.2f} {y:.2f} {w:.2f} {h:.2f}" '
            f'width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{label}">'
            f"<title>{label}</title>{body}</svg>\n")


def build(folder):
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, file, mw, ww, tr, *_ in FONTS:
        path = str(Path(folder) / file)
        # mark: cap height 100, tight box
        size = 100 / (cap(path, mw, 1))
        g, _, (x0, y0, x1, y1) = shape(path, mw, "F5", size, tr)
        # bounds are already in SVG space (y down) because the pen was flipped
        (OUT / f"{slug}-mark.svg").write_text(svg(x0, y0, x1 - x0, y1 - y0, paths(g), "Framework5"))

        # lockup: wordmark cap height 46% of the mark's, centred on it
        wsize = 46 / cap(path, ww, 1)
        wg, wadv, _ = shape(path, ww, "Framework5", wsize, -0.01)
        gap = 34
        ox = x1 + gap
        oy = -50 + 23          # baseline so the word's caps centre on the mark's caps
        body = paths(g) + f'<g transform="translate({ox:.2f} {oy:.2f})">{paths(wg)}</g>'
        top, bot = min(y0, -100), max(y1, 0)
        (OUT / f"{slug}-lockup.svg").write_text(
            svg(x0, top, ox + wadv - x0, bot - top, body, "Framework5"))
    print("wrote", len(FONTS) * 2, "SVGs to", OUT.relative_to(ROOT))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    build(sys.argv[1])
