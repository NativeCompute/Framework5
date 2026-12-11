#!/usr/bin/env python3
"""Build the Framework5 logo concepts as self-contained SVGs.

Three concepts, each in three variants (mark, lockup = mark + wordmark,
wordmark) and three accent themes (orange, lime, blue). Text is converted
to outlines, so the SVGs need no font at runtime.

Needs: pip install fonttools uharfbuzz
Font:  Urbanist variable TTF (Google Fonts, OFL). Static instances are cut
       from it at the weights used here.

Run:   python3 tools/build-logos.py path/to/Urbanist[wght].ttf
Out:   brand/logos/<concept>/<concept>-<variant>-<theme>.svg
"""
import io
import math
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "brand" / "logos"

TEXT = "#f4f4f5"          # --f5-text
THEMES = {                # --f5-accent per theme
    "orange": "#ff6b1a",
    "lime": "#9dff3a",
    "blue": "#4d9fff",
}

# ---------------------------------------------------------------- fonts ----

_FONTS = {}


def font(weight):
    if weight not in _FONTS:
        vf = TTFont(sys.argv[1])
        inst = instancer.instantiateVariableFont(vf, {"wght": weight})
        buf = io.BytesIO()
        inst.save(buf)
        data = buf.getvalue()
        _FONTS[weight] = (TTFont(io.BytesIO(data)), hb.Font(hb.Face(data)))
    return _FONTS[weight]


def cap_height(weight):
    tt, _ = font(weight)
    return tt["OS/2"].sCapHeight / tt["head"].unitsPerEm


def shape(text, weight, size, tracking=0.0):
    """Outline `text`. Returns ([(char, path_d)], advance width), baseline y=0,
    in units where the font size is `size`. tracking is in em."""
    tt, hbf = font(weight)
    upem = tt["head"].unitsPerEm
    s = size / upem
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbf, buf, {"kern": True, "liga": False})
    glyphs = tt.getGlyphSet()
    names = tt.getGlyphOrder()
    out, x = [], 0.0
    for i, (info, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        pen = SVGPathPen(glyphs)
        tp = TransformPen(pen, (s, 0, 0, -s, x + pos.x_offset * s, -pos.y_offset * s))
        glyphs[names[info.codepoint]].draw(tp)
        out.append((text[info.cluster], pen.getCommands()))
        x += pos.x_advance * s
        if i < len(text) - 1:
            x += tracking * size
    return out, x


# ---------------------------------------------------------------- marks ----
# Every mark is drawn in a 100 x 100 box. A mark returns (svg body, defs).


def rrect(x, y, w, h, r):
    """Rounded rectangle as a path (clockwise)."""
    return (f"M{x + r} {y}H{x + w - r}A{r} {r} 0 0 1 {x + w} {y + r}"
            f"V{y + h - r}A{r} {r} 0 0 1 {x + w - r} {y + h}"
            f"H{x + r}A{r} {r} 0 0 1 {x} {y + h - r}"
            f"V{y + r}A{r} {r} 0 0 1 {x + r} {y}Z")


def carved_arm(x0, cy, a, cx, rc, gap, f):
    """Horizontal bar of half-height a, from x0 to a concave notch cut
    around a circle (centre cx,cy, radius rc) with an empty ring `gap`.
    Corners where the notch meets the bar are rounded with radius f.
    Same construction as tools/build-carve.py on PR 1's branch."""
    R = rc + gap
    dy = a - f
    fx = cx - math.sqrt((R + f) ** 2 - dy ** 2)

    def tangent(fy):
        vx, vy = fx - cx, fy - cy
        d = math.hypot(vx, vy)
        return cx + vx / d * R, cy + vy / d * R

    t1, t2 = tangent(cy - dy), tangent(cy + dy)
    return (f"M{x0} {cy - a}H{fx:.3f}"
            f"A{f} {f} 0 0 1 {t1[0]:.3f} {t1[1]:.3f}"
            f"A{R} {R} 0 0 0 {t2[0]:.3f} {t2[1]:.3f}"
            f"A{f} {f} 0 0 1 {fx:.3f} {cy + a}H{x0}Z")


def mark_carve(accent):
    """Concept A: an F built from pills. The middle arm is carved around an
    accent circle, the same carved notch as the framework's buttons."""
    s, a = 18, 9
    stem = rrect(16, 12, s, 76, a)
    top = rrect(16, 12, 68, s, a)
    mid = carved_arm(25, 50, a, cx=75, rc=a, gap=5, f=3)
    return (f'<path fill="{TEXT}" d="{stem}{top}{mid}"/>'
            f'<circle fill="{accent}" cx="75" cy="50" r="9"/>'), ""


def mark_monogram(accent):
    """Concept B: one continuous-looking 5 whose top half is an F (white)
    and whose bowl is the accent, split by a small gap."""
    w = 14
    dx = -6.5   # centre the drawing in the box
    f_part = f"M{72 + dx} 16H{32 + dx}V49H{44 + dx}"
    bowl = f"M{62 + dx} 49A19 19 0 0 1 {62 + dx} 87H{32 + dx}"
    common = f'fill="none" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
    return (f'<path {common} stroke="{TEXT}" d="{f_part}"/>'
            f'<path {common} stroke="{accent}" d="{bowl}"/>'), ""


def mark_concentric(accent, uid="c"):
    """Concept C: concentric badge. Ring r30 -> 8 ring -> r22, 6 gap ->
    accent tile r16 (inner radius = outer minus gap, all the way in), with
    a 5 cut out of the tile."""
    ring = rrect(4, 4, 92, 92, 30) + rrect(12, 12, 76, 76, 22)
    glyphs, adv = shape("5", 800, 54)
    ch = cap_height(800) * 54
    tx, ty = 50 - adv / 2, 50 + ch / 2
    five = "".join(d for _, d in glyphs)
    defs = (f'<mask id="{uid}5" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">'
            f'<rect width="100" height="100" fill="#fff"/>'
            f'<path fill="#000" transform="translate({tx:.3f} {ty:.3f})" d="{five}"/></mask>')
    body = (f'<path fill="{TEXT}" fill-rule="evenodd" d="{ring}"/>'
            f'<path fill="{accent}" mask="url(#{uid}5)" d="{rrect(18, 18, 64, 64, 16)}"/>')
    return body, defs


# ------------------------------------------------------------- wordmarks ---
# A wordmark returns (svg body, defs, width, cap height); baseline at y=0.


def word_carve(accent, size):
    """Concept A: 'Framework' semibold, '5' in the accent."""
    g, w = shape("Framework5", 600, size, -0.01)
    body = "".join(f'<path fill="{accent if c == "5" else TEXT}" d="{d}"/>' for c, d in g)
    return body, "", w, cap_height(600) * size


def word_monogram(accent, size):
    """Concept B: wide-tracked caps, the 5 set apart in the accent."""
    g, w = shape("FRAMEWORK", 500, size, 0.16)
    g5, w5 = shape("5", 600, size)
    gap = 0.30 * size
    body = "".join(f'<path fill="{TEXT}" d="{d}"/>' for _, d in g)
    body += f'<g transform="translate({w + gap:.3f} 0)"><path fill="{accent}" d="{g5[0][1]}"/></g>'
    return body, "", w + gap + w5, cap_height(500) * size


def word_concentric(accent, size, uid="c"):
    """Concept C: lowercase 'framework' and a 5 cut out of an accent pill
    chip, like the framework's badges."""
    g, w = shape("framework", 600, size, -0.01)
    ch = cap_height(600) * size
    g5, w5 = shape("5", 800, size * 0.82)
    ch5 = cap_height(800) * size * 0.82
    ph = ch * 1.32                       # chip height
    pw = max(ph, w5 + ph * 0.62)         # chip width
    px = w + 0.16 * size
    py = -ch / 2 - ph / 2                # centred on the cap height
    tx, ty = px + pw / 2 - w5 / 2, -ch / 2 + ch5 / 2
    defs = (f'<mask id="{uid}w5" maskUnits="userSpaceOnUse" x="{px:.3f}" y="{py:.3f}" '
            f'width="{pw:.3f}" height="{ph:.3f}">'
            f'<rect x="{px:.3f}" y="{py:.3f}" width="{pw:.3f}" height="{ph:.3f}" fill="#fff"/>'
            f'<path fill="#000" transform="translate({tx:.3f} {ty:.3f})" d="{g5[0][1]}"/></mask>')
    body = "".join(f'<path fill="{TEXT}" d="{d}"/>' for _, d in g)
    body += (f'<rect fill="{accent}" mask="url(#{uid}w5)" x="{px:.3f}" y="{py:.3f}" '
             f'width="{pw:.3f}" height="{ph:.3f}" rx="{ph / 2:.3f}"/>')
    return body, defs, px + pw, ch


# ---- geometric round: flat cells on a grid (squares + quarter discs) -----


def qdisc(x, y, u, corner):
    """Quarter disc filling the u x u cell at (x, y). `corner` (tl, tr, bl,
    br) is where its centre sits; the curve faces the opposite corner."""
    cx = x + (u if corner[1] == "r" else 0)
    cy = y + (u if corner[0] == "b" else 0)
    sx = -1 if corner[1] == "r" else 1
    sy = -1 if corner[0] == "b" else 1
    p1 = (cx + sx * u, cy)
    p2 = (cx, cy + sy * u)
    cross = (p1[0] - cx) * (p2[1] - cy) - (p1[1] - cy) * (p2[0] - cx)
    sweep = 1 if cross > 0 else 0
    return f"M{cx} {cy}L{p1[0]} {p1[1]}A{u} {u} 0 0 {sweep} {p2[0]} {p2[1]}Z"


def cells(spec, u, ox, oy):
    """spec: list of (col, row, kind) with kind 'sq' or a qdisc corner.
    Squares are padded by a hair so neighbours fuse without seams."""
    out = []
    for c, r, k in spec:
        x, y = ox + c * u, oy + r * u
        if k == "sq":
            out.append(f"M{x} {y}h{u}v{u}h{-u}Z")
        else:
            out.append(qdisc(x, y, u, k))
    return "".join(out)


def mark_grid(accent):
    """Concept D: a 5 on a 3 x 5 grid of squares and quarter discs. The cells
    that also spell an F (top bar, stem, middle arm) are white; the bowl that
    turns the F into a 5 is the accent."""
    u, ox, oy = 18, 23, 5
    f = [(0, 0, "sq"), (1, 0, "sq"), (2, 0, "sq"),
         (0, 1, "sq"), (0, 2, "sq"), (1, 2, "sq")]
    five = [(2, 2, "bl"), (2, 3, "sq"), (2, 4, "tl"), (1, 4, "sq"), (0, 4, "tr")]
    return (f'<path fill="{TEXT}" shape-rendering="geometricPrecision" d="{cells(f, u, ox, oy)}"/>'
            f'<path fill="{accent}" d="{cells(five, u, ox, oy)}"/>'), ""


def mark_ligature(accent):
    """Concept E: F and 5 as one ligature on a 6 x 5 grid. They share the top
    bar; the F is white, the 5 that hangs off the same bar is the accent."""
    u, ox, oy = 16, 2, 10
    f = [(c, 0, "sq") for c in range(3)] + [(0, r, "sq") for r in (1, 2, 3, 4)] + [(1, 2, "sq")]
    five = ([(3, 0, "sq"), (4, 0, "sq"), (5, 0, "sq"), (3, 1, "sq"), (3, 2, "sq"),
             (4, 2, "sq"), (5, 2, "bl"), (5, 3, "sq"), (5, 4, "tl"), (4, 4, "sq"), (3, 4, "tr")])
    return (f'<path fill="{TEXT}" d="{cells(f, u, ox, oy)}"/>'
            f'<path fill="{accent}" d="{cells(five, u, ox, oy)}"/>'), ""


def tri(x, y, u, corner):
    """Right triangle filling half the u x u cell, right angle at `corner`:
    the faceted twin of qdisc."""
    pts = {"tl": (x, y), "tr": (x + u, y), "bl": (x, y + u), "br": (x + u, y + u)}
    c = pts[corner]
    nx = pts[corner[0] + ("l" if corner[1] == "r" else "r")]
    ny = pts[("t" if corner[0] == "b" else "b") + corner[1]]
    return f"M{c[0]} {c[1]}L{nx[0]} {nx[1]}L{ny[0]} {ny[1]}Z"


def mark_facet(accent):
    """Concept F: the grid 5 cut with 45-degree facets instead of curves.
    Same cells and colour split as D, so the two can be compared directly."""
    u, ox, oy = 18, 23, 5

    def draw(spec):
        out = []
        for c, r, k in spec:
            x, y = ox + c * u, oy + r * u
            out.append(f"M{x} {y}h{u}v{u}h{-u}Z" if k == "sq" else tri(x, y, u, k))
        return "".join(out)

    f = [(0, 0, "sq"), (1, 0, "sq"), (2, 0, "bl"),
         (0, 1, "sq"), (0, 2, "sq"), (1, 2, "sq")]
    five = [(2, 2, "bl"), (2, 3, "sq"), (2, 4, "tl"), (1, 4, "sq"), (0, 4, "tr")]
    return (f'<path fill="{TEXT}" d="{draw(f)}"/>'
            f'<path fill="{accent}" d="{draw(five)}"/>'), ""


def word_geo(accent, size):
    """Wordmark for the geometric round: bold, tight, accent 5."""
    g, w = shape("Framework5", 700, size, -0.02)
    body = "".join(f'<path fill="{accent if c == "5" else TEXT}" d="{d}"/>' for c, d in g)
    return body, "", w, cap_height(700) * size


CONCEPTS = {
    "carve": (mark_carve, word_carve),
    "monogram": (mark_monogram, word_monogram),
    "concentric": (mark_concentric, word_concentric),
    "grid": (mark_grid, word_geo),
    "ligature": (mark_ligature, word_geo),
    "facet": (mark_facet, word_geo),
}

# ---------------------------------------------------------------- output ---


def svg(width, height, body, defs, title):
    d = f"<defs>{defs}</defs>" if defs else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.2f} {height:.2f}" '
            f'width="{width:.0f}" height="{height:.0f}" role="img" aria-label="{title}">'
            f"<title>{title}</title>{d}{body}</svg>\n")


def build(name, theme, accent):
    mark_fn, word_fn = CONCEPTS[name]
    files = {}

    body, defs = mark_fn(accent)
    files["mark"] = svg(100, 100, body, defs, "Framework5")

    # wordmark alone: cap height 40, 6 units of air above and below
    wb, wd, ww, wch = word_fn(accent, 56)
    asc = 56 * 0.76  # room for ascenders (f, k) above the cap line
    h = asc + 56 * 0.06 + 12
    files["wordmark"] = svg(ww + 4, h, f'<g transform="translate(2 {asc + 6:.3f})">{wb}</g>',
                            wd, "Framework5")

    # lockup: mark 100 high, wordmark cap height 42% of the mark, centred
    size = 42 / (wch / 56)
    wb, wd, ww, wch = word_fn(accent, size)
    gap = 26
    base = 50 + wch / 2
    lock = (f"{body}<g transform=\"translate({100 + gap} {base:.3f})\">{wb}</g>")
    files["lockup"] = svg(100 + gap + ww + 2, 100, lock, defs + wd, "Framework5")

    d = OUT / name
    d.mkdir(parents=True, exist_ok=True)
    for variant, text in files.items():
        (d / f"{name}-{variant}-{theme}.svg").write_text(text)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    for name in CONCEPTS:
        for theme, accent in THEMES.items():
            build(name, theme, accent)
    print("wrote", sum(1 for _ in OUT.rglob("*.svg")), "SVGs to", OUT.relative_to(ROOT))
