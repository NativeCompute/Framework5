#!/usr/bin/env python3
"""Solve the outlines of Framework5's error states and write them into
framework5/components.css between the BEGIN/END build-errors markers.

Both states are an emblem on a backing that hugs it, melted into a message
pill below by concave fillets (the loader's idea):
  warning   rounded triangle backing, solid amber rounded triangle inside
  critical  round backing, solid red circle with an X inside
The pill is a rounded rectangle (corner r 26) that grows with its text; the
emblem is centred, so every x is 50% +- a fixed offset. Units: --u (1px).
Run from the repo root: python3 tools/build-errors.py
"""
import math, re

RR = 26          # pill corner radius
F = 12           # melt fillet radius
GAP = 8          # backing -> emblem gap (concentric)

def X(x):
    return f"calc(50% {'+' if x >= 0 else '-'} {abs(x):.3f} * var(--u))"
def U(v):
    return f"calc({v:.3f} * var(--u))"

def pill(y0, t, left_tangent_x):
    """From the right fillet's line tangent, around the pill, back to the
    left fillet's line tangent. t = hairline inset (0 outer, 1 inner)."""
    r = RR - t
    return [
        f"hline to calc(100% - {RR} * var(--u))",
        f"arc to calc(100% - {t}px) {U(y0 + RR)} of {U(r)} cw",
        f"vline to calc(100% - {RR} * var(--u))",
        f"arc to calc(100% - {RR} * var(--u)) calc(100% - {t}px) of {U(r)} cw",
        f"hline to calc({RR} * var(--u))",
        f"arc to {t}px calc(100% - {RR} * var(--u)) of {U(r)} cw",
        f"vline to {U(y0 + RR)}",
        f"arc to calc({RR} * var(--u)) {U(y0 + t)} of {U(r)} cw",
        f"hline to {X(-left_tangent_x)}",
    ]

# ---------------- warning: triangle ----------------
RA = 20                      # backing apex radius
YA = -RA                     # sharp apex y, so the rounded top sits at y = 0
CA = (0.0, YA + 2 * RA)      # apex arc centre (60deg corner: centre 2r below)
S60, C60 = math.sin(math.radians(60)), math.cos(math.radians(60))
N = (S60, -C60)              # outward normal of the right side
D = (C60, S60)               # right side direction, downwards
Y0W = 72                     # pill top

def tri(t):
    """outer (t=0) / inner hairline (t=1) path of the warning backing"""
    ra = RA - t
    apex = (CA[0] + N[0] * ra, CA[1] + N[1] * ra)
    # right side meets the pill top at Q; fillet centre on the bisector
    q = ((Y0W - YA) / math.tan(math.radians(60)), Y0W)
    fc = (q[0] + F / math.tan(math.radians(60)), Y0W - F)
    side_t = (fc[0] - N[0] * (F + t), fc[1] - N[1] * (F + t))
    line_t = (fc[0], Y0W + t)
    cmds = [f"{'from' if t == 0 else 'move to'} {X(-side_t[0])} {U(side_t[1])}",
            f"line to {X(-apex[0])} {U(apex[1])}",
            f"arc to {X(apex[0])} {U(apex[1])} of {U(ra)} cw",
            f"line to {X(side_t[0])} {U(side_t[1])}",
            f"arc to {X(line_t[0])} {U(line_t[1])} of {U(F + t)} ccw"]
    cmds += pill(Y0W, t, line_t[0])
    cmds += [f"arc to {X(-side_t[0])} {U(side_t[1])} of {U(F + t)} ccw", "close"]
    return cmds, fc[0]

# the amber triangle inside: the backing's sides moved in by GAP, corners
# r = RA - GAP at the apex (concentric) and the same at the base
ri = RA - GAP
apex_i = (CA[0] + N[0] * ri, CA[1] + N[1] * ri)
side = 2 * (YA + GAP / C60 * 1) * 0  # unused, kept simple below
h_apex_sharp = YA + GAP / math.sin(math.radians(30))          # inner sharp apex y
base_y = Y0W                                                   # inner base sits on the pill top
half = (base_y - h_apex_sharp) / math.tan(math.radians(60))   # inner half base
V = (half, base_y)
bc = (V[0] - 2 * ri * math.cos(math.radians(30)), V[1] - 2 * ri * math.sin(math.radians(30)))
b_side = (bc[0] + N[0] * ri, bc[1] + N[1] * ri)
b_base = (bc[0], base_y)
top_i = CA[1] - ri
tri_box = (2 * half, base_y - top_i)
def bx(x):   # x in the inner triangle's own box
    return f"calc(50% {'+' if x >= 0 else '-'} {abs(x):.3f} * var(--u))"
def by(y):
    return U(y - top_i)
inner_tri = ["from " + f"{bx(apex_i[0])} {by(apex_i[1])}",
             f"line to {bx(b_side[0])} {by(b_side[1])}",
             f"arc to {bx(b_base[0])} {by(b_base[1])} of {U(ri)} cw",
             f"hline to {bx(-b_base[0])}",
             f"arc to {bx(-b_side[0])} {by(b_side[1])} of {U(ri)} cw",
             f"line to {bx(-apex_i[0])} {by(apex_i[1])}",
             f"arc to {bx(apex_i[0])} {by(apex_i[1])} of {U(ri)} cw",
             "close"]

# ---------------- critical: circle ----------------
R = 44
Y0C = 2 * R - 8
def circ(t):
    dy = (Y0C - F) - R
    fx = math.sqrt((R + F) ** 2 - dy ** 2)
    k = (R - t) / (R + F)
    tc = (fx * k, R + dy * k)
    cmds = [f"{'from' if t == 0 else 'move to'} {X(-tc[0])} {U(tc[1])}",
            f"arc to {X(tc[0])} {U(tc[1])} of {U(R - t)} cw large",
            f"arc to {X(fx)} {U(Y0C + t)} of {U(F + t)} ccw"]
    cmds += pill(Y0C, t, fx)
    cmds += [f"arc to {X(-tc[0])} {U(tc[1])} of {U(F + t)} ccw", "close"]
    return cmds, fx

def shape(cmds, evenodd_inner=None):
    body = ",\n    ".join(cmds)
    if evenodd_inner:
        return "shape(evenodd " + body + ",\n    " + ",\n    ".join(evenodd_inner) + ")"
    return "shape(" + body + ")"

w0, wfx = tri(0); w1, _ = tri(1)
c0, cfx = circ(0); c1, _ = circ(1)

css = f"""/* BEGIN build-errors (generated by tools/build-errors.py; edit the script) */
.f5-error--warning {{ --y0: {U(Y0W)}; --min-w: {U(2 * wfx + 2 * RR)}; }}
.f5-error--critical {{ --y0: {U(Y0C)}; --min-w: {U(2 * cfx + 2 * RR)}; }}
.f5-error--warning::before {{ clip-path: {shape(w0)}; }}
.f5-error--warning::after {{ clip-path: {shape(w0, w1)}; }}
.f5-error--critical::before {{ clip-path: {shape(c0)}; }}
.f5-error--critical::after {{ clip-path: {shape(c0, c1)}; }}
.f5-error--warning .f5-error__icon {{
  top: {U(top_i)};
  width: {U(tri_box[0])};
  height: {U(tri_box[1])};
  padding-top: {U(tri_box[1] * 0.33)};
  clip-path: {shape(inner_tri)};
}}
.f5-error--critical .f5-error__icon {{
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
if "/* BEGIN build-errors" in s:
    s = re.sub(r"/\* BEGIN build-errors.*?/\* END build-errors \*/", lambda m: css, s, flags=re.S)
else:
    s = s.rstrip() + "\n\n" + css + "\n"
open(p, "w").write(s)
print("warning fillet x", round(wfx, 3), "min width", round(2 * wfx + 2 * RR, 1))
print("critical fillet x", round(cfx, 3), "min width", round(2 * cfx + 2 * RR, 1))
print("inner triangle box", [round(v, 2) for v in tri_box], "top", round(top_i, 2))
