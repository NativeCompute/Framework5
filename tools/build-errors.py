#!/usr/bin/env python3
"""Solve the outlines of Framework5's error states and write them into
framework5/components.css between the BEGIN/END build-errors markers.

An emblem on a backing that hugs it, melted into a message pill below by
concave fillets (the loader's idea):
  warning   rounded-triangle backing, solid accent rounded triangle inside
  critical  round backing, solid accent circle with an X inside
Two pill fits:
  default   the pill hugs its text and is wider than the emblem; fillets
            join the emblem to the pill's top edge (independent of width)
  compact   short titles: the pill is a fixed width narrower than the
            emblem's join, so fillets join the emblem to the pill's corners
Units: --u (1px). Run from the repo root: python3 tools/build-errors.py
"""
import math, re

RR = 26        # pill corner radius
F = 10         # fillet radius
GAP = 8        # backing -> emblem gap (all corners concentric)

def X(x): return f"calc(50% {'+' if x >= 0 else '-'} {abs(x):.3f} * var(--u))"
def U(v): return f"calc({v:.3f} * var(--u))"
def dist(a, b): return math.hypot(a[0] - b[0], a[1] - b[1])
def toward(c, p, r):   # point on circle (c, r) toward p
    d = dist(c, p); return (c[0] + (p[0] - c[0]) * r / d, c[1] + (p[1] - c[1]) * r / d)
def circ_circ_fillet(c1, r1, c2, r2, f, pick):
    """centre of a circle of radius f externally tangent to both circles"""
    a_r, b_r = r1 + f, r2 + f
    d = dist(c1, c2); a = (a_r ** 2 - b_r ** 2 + d * d) / (2 * d); h = math.sqrt(a_r ** 2 - a * a)
    ex = ((c2[0] - c1[0]) / d, (c2[1] - c1[1]) / d); m = (c1[0] + a * ex[0], c1[1] + a * ex[1])
    cands = [(m[0] - h * ex[1], m[1] + h * ex[0]), (m[0] + h * ex[1], m[1] - h * ex[0])]
    return max(cands, key=pick)
def circ_line_fillet(c, r, y0, f):
    """centre of a circle of radius f above the line y = y0, tangent to it,
    externally tangent to circle (c, r), on the right"""
    py = y0 - f
    return (c[0] + math.sqrt((r + f) ** 2 - (py - c[1]) ** 2), py)

# ---------- emblems ----------
# critical: circle
R = 64
CC = (0.0, R)
# warning: triangle (60 deg corners). Backing apex r RA, base corners r RB,
# inner triangle GAP inside with radii RA - GAP / RB - GAP.
RA, RB = 24, 24
YA = -RA                                    # sharp apex, so the top is at y = 0
CA = (0.0, YA + 2 * RA)
N = (math.sin(math.radians(60)), -math.cos(math.radians(60)))   # right side's outward normal
HI = 118                                    # inner triangle height (sharp)
Y_IN_APEX = YA + 2 * GAP                    # inner sharp apex
Y_IN_BASE = Y_IN_APEX + HI
Y_BK_BASE = Y_IN_BASE + GAP                 # backing base line
VX = (Y_BK_BASE - YA) / math.tan(math.radians(60))           # backing sharp half base
KC = (VX - 2 * RB * math.cos(math.radians(30)), Y_BK_BASE - RB)   # backing base-corner centre

# ---------- pills ----------
Y0C = 2 * R - 6               # circle: pill top
Y0W = Y_IN_BASE               # triangle: pill top = the inner triangle's base
W_C = 132                     # compact widths
W_W = 140

def pill(y0, t, entry_x, compact, w):
    """from the right junction, round the pill, to the left junction"""
    r = RR - t
    cmds = []
    if compact:
        cmds.append(f"arc to calc(100% - {t}px) {U(y0 + RR)} of {U(r)} cw")
    else:
        cmds += [f"hline to calc(100% - {RR} * var(--u))",
                 f"arc to calc(100% - {t}px) {U(y0 + RR)} of {U(r)} cw"]
    cmds += [f"vline to calc(100% - {RR} * var(--u))",
             f"arc to calc(100% - {RR} * var(--u)) calc(100% - {t}px) of {U(r)} cw",
             f"hline to calc({RR} * var(--u))",
             f"arc to {t}px calc(100% - {RR} * var(--u)) of {U(r)} cw",
             f"vline to {U(y0 + RR)}"]
    if not compact:
        cmds += [f"arc to calc({RR} * var(--u)) {U(y0 + t)} of {U(r)} cw"]
    return cmds

def build(kind, compact, t):
    """right-half segments from the top, pill, mirrored left half"""
    segs = []      # (kind, endpoint, radius, dir) ; kind 'line' or 'arc'
    if kind == "critical":
        y0 = Y0C
        if compact:
            K = (W_C / 2 - RR, y0 + RR)
            P = circ_circ_fillet(CC, R, K, RR, F, pick=lambda p: -p[1])
            start = toward(CC, P, R - t)
            segs.append(("arc", toward(K, P, RR - t), F + t, "ccw"))
        else:
            P = circ_line_fillet(CC, R, y0, F)
            start = toward(CC, P, R - t)
            segs.append(("arc", (P[0], y0 + t), F + t, "ccw"))
        top = ("arc", (start[0], start[1]), R - t, "cw large")
    else:
        y0 = Y0W
        apex = (CA[0] + N[0] * (RA - t), CA[1] + N[1] * (RA - t))
        start = apex
        side_t = (KC[0] + N[0] * (RB - t), KC[1] + N[1] * (RB - t))
        segs.append(("line", side_t, None, None))
        if compact:
            K = (W_W / 2 - RR, y0 + RR)
            P = circ_circ_fillet(KC, RB, K, RR, F, pick=lambda p: p[0] - p[1])
            segs.append(("arc", toward(KC, P, RB - t), RB - t, "cw"))
            segs.append(("arc", toward(K, P, RR - t), F + t, "ccw"))
        else:
            P = circ_line_fillet(KC, RB, y0, F)
            segs.append(("arc", toward(KC, P, RB - t), RB - t, "cw"))
            segs.append(("arc", (P[0], y0 + t), F + t, "ccw"))
        top = ("arc", None, RA - t, "cw")
    word = "from" if t == 0 else "move to"
    cmds = [f"{word} {X(-start[0])} {U(start[1])}",
            f"arc to {X(start[0])} {U(start[1])} of {U(top[2])} {top[3]}"]
    pts = [start]
    for k, p, r, d in segs:
        cmds.append(f"line to {X(p[0])} {U(p[1])}" if k == "line" else f"arc to {X(p[0])} {U(p[1])} of {U(r)} {d}")
        pts.append(p)
    entry = pts[-1]
    cmds += pill(y0, t, entry[0], compact, None)
    if not compact:
        cmds.append(f"hline to {X(-entry[0])}")
    else:
        # last pill command must land on the mirrored entry point on the corner circle
        cmds.append(f"arc to {X(-entry[0])} {U(entry[1])} of {U(RR - t)} cw")
    for i in range(len(segs) - 1, -1, -1):
        k, p, r, d = segs[i]
        a = pts[i]
        cmds.append(f"line to {X(-a[0])} {U(a[1])}" if k == "line" else f"arc to {X(-a[0])} {U(a[1])} of {U(r)} {d}")
    cmds.append("close")
    return cmds, P, y0

def shape(outer, inner=None):
    s = ",\n    ".join(outer)
    if inner: return "shape(evenodd " + s + ",\n    " + ",\n    ".join(inner) + ")"
    return "shape(" + s + ")"

# The round (critical) shape is shared by the neutral empty state.
SEL = {"warning": ".f5-errorstate--warning",
       "critical": ":is(.f5-errorstate--critical, .f5-errorstate--empty)"}
out = []
info = {}
for kind in ("warning", "critical"):
    for compact in (False, True):
        o, P, y0 = build(kind, compact, 0); i, _, _ = build(kind, compact, 1)
        sel = SEL[kind] + (".f5-errorstate--compact" if compact else ":not(.f5-errorstate--compact)")
        out.append(f"{sel}::before {{ --f5-shape: {shape(o)}; clip-path: var(--f5-shape-before, var(--f5-shape)); }}")
        out.append(f"{sel}::after {{ --f5-shape: {shape(o, i)}; clip-path: var(--f5-shape-after, var(--f5-shape)); }}")
        info[(kind, compact)] = (P, y0)

# inner triangle (in its own box)
ri = RA - GAP
apex_i = (CA[0] + N[0] * ri, CA[1] + N[1] * ri)
half_i = (Y_IN_BASE - Y_IN_APEX) / math.tan(math.radians(60))
bci = (half_i - 2 * ri * math.cos(math.radians(30)), Y_IN_BASE - ri)
b_side = (bci[0] + N[0] * ri, bci[1] + N[1] * ri)
top_i = CA[1] - ri
def by(y): return U(y - top_i)
tri = ["from " + f"{X(apex_i[0])} {by(apex_i[1])}",
       f"line to {X(b_side[0])} {by(b_side[1])}",
       f"arc to {X(bci[0])} {by(Y_IN_BASE)} of {U(ri)} cw",
       f"hline to {X(-bci[0])}",
       f"arc to {X(-b_side[0])} {by(b_side[1])} of {U(ri)} cw",
       f"line to {X(-apex_i[0])} {by(apex_i[1])}",
       f"arc to {X(apex_i[0])} {by(apex_i[1])} of {U(ri)} cw", "close"]

wP = info[("warning", False)][0][0]; cP = info[("critical", False)][0][0]
tri_w = 2 * half_i
css = "/* BEGIN build-errors (generated by tools/build-errors.py; edit the script) */\n" + f"""\
.f5-errorstate--warning {{ --y0: {U(Y0W)}; --min-w: {U(2 * wP + 2 * RR)}; }}
{SEL["critical"]} {{ --y0: {U(Y0C)}; --min-w: {U(2 * cP + 2 * RR)}; }}
.f5-errorstate--warning.f5-errorstate--compact {{ --w: {U(W_W)}; }}
{SEL["critical"]}.f5-errorstate--compact {{ --w: {U(W_C)}; }}
""" + "\n".join(out) + f"""
.f5-errorstate--warning .f5-errorstate__icon {{
  top: {U(top_i)};
  width: {U(tri_w)};
  height: {U(Y_IN_BASE - top_i)};
  padding-top: {U((Y_IN_BASE - top_i) * 0.30)};
  --f5-shape: {shape(tri)};
  clip-path: var(--f5-shape);
}}
{SEL["critical"]} .f5-errorstate__icon {{
  top: {U(GAP)};
  width: {U(2 * (R - GAP))};
  height: {U(2 * (R - GAP))};
  border-radius: 50%;
  -webkit-mask: var(--f5-round-mask);
          mask: var(--f5-round-mask);
}}
/* END build-errors */"""

p = "framework5/components.css"
s = open(p).read()
s = re.sub(r"/\* BEGIN build-errors.*?/\* END build-errors \*/", lambda m: css, s, flags=re.S)
open(p, "w").write(s)
for k, v in info.items(): print(k, "fillet centre", [round(c, 2) for c in v[0]], "y0", v[1])
print("min widths: warning", round(2 * wP + 2 * RR, 1), "critical", round(2 * cP + 2 * RR, 1))
print("triangle backing max half width ~", round(KC[0] + RB, 1), "inner tri width", round(tri_w, 1))
