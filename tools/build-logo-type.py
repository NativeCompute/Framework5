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


# ---- square Lexend mark: F and 5 overlapped until width == cap height ----

def lifted_f(path, weight, size):
    """The F outline with its middle arm raised so the arm's top edge meets
    the 5's bowl where the bowl starts curving (the on-curve point that leads
    into the bowl's first curve above half the cap height)."""
    from fontTools.pens.recordingPen import RecordingPen
    tt, _ = load(path, weight)
    gs, cmap = tt.getGlyphSet(), tt.getBestCmap()
    capu = tt["OS/2"].sCapHeight
    rf, r5 = RecordingPen(), RecordingPen()
    gs[cmap[ord("F")]].draw(rf)
    gs[cmap[ord("5")]].draw(r5)
    bowl_top = None
    for (op, pts), (nop, _) in zip(r5.value, r5.value[1:]):
        if op == "lineTo" and nop == "qCurveTo" and capu * 0.5 < pts[-1][1] < capu * 0.85:
            bowl_top = pts[-1][1]
            break
    # middle arm = the two y values strictly between 0 and the top bar
    ys = sorted({round(pt[1], 3) for op, pts in rf.value for pt in pts})
    top_bar_low = ys[-2]
    arm = [y for y in ys if 0 < y < top_bar_low]
    lo, hi = min(arm), max(arm)
    shift = bowl_top - hi
    s = size / tt["head"].unitsPerEm
    pen = SVGPathPen(gs)
    tp = TransformPen(pen, (s, 0, 0, -s, 0, 0))
    for op, pts in rf.value:
        moved = tuple((x, y + shift if round(y, 3) in (lo, hi) else y) for x, y in pts)
        getattr(tp, op)(*moved)
    print(f"F arm {lo:.0f}-{hi:.0f} -> {lo + shift:.0f}-{hi + shift:.0f} (bowl starts at {bowl_top:.0f})")
    return pen.getCommands()


def build_square(folder, slug="lexend", file="Lexend[wght].ttf", weight=600, gap=5.0,
                 lift_arm=False, suffix=""):
    """F5 squeezed into a square: cap height 100, the 5 slides left over the
    F until the pair is exactly 100 wide. Two treatments:
      -square         the 5 sits on top of the F
      -square-cut     the F is also cut back `gap` units around the 5, the
                      same empty ring as the framework's carved pills.
    lift_arm moves the F's middle arm up (same thickness) until its top edge
    sits at the height where the 5's bowl starts to curve."""
    path = str(Path(folder) / file)
    size = 100 / cap(path, weight, 1)
    gf, _, (fx0, fy0, fx1, fy1) = shape(path, weight, "F", size, 0)
    g5, _, (fx5, fy5, fx15, fy15) = shape(path, weight, "5", size, 0)
    top, bot = min(fy0, fy5), max(fy1, fy15)
    h = bot - top
    dx = (fx0 + h) - fx15            # move the 5 so its right edge lands at x0 + h
    f_d, five_d = gf[0][1], g5[0][1]
    if lift_arm:
        f_d = lifted_f(path, weight, size)
    # left edge of the 5's stem: leftmost outline point in the upper 40%
    import re
    nums = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", five_d)]
    pts = list(zip(nums[0::2], nums[1::2]))
    stem_x = min(x for x, y in pts if y < top + h * 0.4)
    five = f'<path fill="{ACCENT}" transform="translate({dx:.3f} 0)" d="{five_d}"/>'
    plain = f'<path fill="{TEXT}" d="{f_d}"/>' + five
    mask = (f'<defs><mask id="cut" maskUnits="userSpaceOnUse" x="{fx0 - 10:.2f}" y="{top - 10:.2f}" '
            f'width="{h + 20:.2f}" height="{h + 20:.2f}">'
            f'<rect x="{fx0 - 10:.2f}" y="{top - 10:.2f}" width="{h + 20:.2f}" height="{h + 20:.2f}" fill="#fff"/>'
            f'<path fill="#000" stroke="#000" stroke-width="{2 * gap}" stroke-linejoin="round" '
            f'transform="translate({dx:.3f} 0)" d="{five_d}"/>'
            # also drop any bit of the F that peeks out to the right of the
            # 5's stem (its middle arm showing through the open bowl)
            f'<rect x="{stem_x + dx - gap:.2f}" y="{top + h * 0.45:.2f}" width="{h:.2f}" height="{h:.2f}" fill="#000"/>'
            f'</mask></defs>')
    cut = mask + f'<path fill="{TEXT}" mask="url(#cut)" d="{f_d}"/>' + five
    # F in front: the 5 is cut back around the F instead
    fmask = (mask.replace('id="cut"', 'id="cutf"')
             .replace(f'transform="translate({dx:.3f} 0)" d="{five_d}"', f'd="{f_d}"'))
    front = (fmask + f'<g mask="url(#cutf)"><path fill="{ACCENT}" transform="translate({dx:.3f} 0)" '
             f'd="{five_d}"/></g><path fill="{TEXT}" d="{f_d}"/>')
    for name, body in (("square", plain), ("square-cut", cut)):
        (OUT / f"{slug}-{name}{suffix}.svg").write_text(svg(fx0, top, h, h, body, "Framework5"))
        # lockup: square mark + Lexend wordmark, caps 46% of the mark
        ww = 600 if slug == "urbanist" else 500
        wsize = 46 / cap(path, ww, 1)
        wg, wadv, _ = shape(path, ww, "Framework5", wsize, -0.01)
        ox = fx0 + h + 34
        word = f'<g transform="translate({ox:.2f} {bot - 50 + 23:.2f})">{paths(wg)}</g>'
        (OUT / f"{slug}-{name}{suffix}-lockup.svg").write_text(
            svg(fx0, top, ox + wadv - fx0, h, body + word, "Framework5"))
    print("square: F width", round(fx1 - fx0, 1), "5 width", round(fx15 - fx5, 1),
          "overlap", round((fx1) - (fx5 + dx), 1), "of", round(h, 1))


if __name__ == "__main__" and len(sys.argv) == 2:
    build_square(sys.argv[1])
    build_square(sys.argv[1], "urbanist", "Urbanist[wght].ttf", 800)
    build_square(sys.argv[1], "urbanist", "Urbanist[wght].ttf", 800, lift_arm=True, suffix="-lifted")
