#!/usr/bin/env python3
"""Print the CSS mask for Framework5's carved pill end.

A pill of height h holds an icon circle inset by p; the pill is carved
around the circle with a concentric notch of radius r + carve. When
carve == p (Framework5's default) the notch radius is exactly h/2, so the
shape is the same at every size and can be drawn once in a 100-unit-tall
box. Where the notch meets the pill's top and bottom edges it would leave
razor-thin tips; each tip is rounded with a fillet of radius F, tangent to
the edge and to the notch.

Run: python3 tools/build-carve.py   (paste the output into tokens.css)
"""
import math

H = 100.0
N = (50.0, 50.0)       # notch centre = icon circle centre
RN = 50.0              # notch radius (= h/2 when carve == p)
F = 6.0                # fillet radius, in units of h/100

cx = N[0] + math.sqrt((RN + F) ** 2 - (N[1] - F) ** 2)     # fillet centre x
W = math.ceil(max(cx, N[0] + RN) + 2)                        # mask tile width (covers the whole notch)


def tangent(cy):
    dx, dy = cx - N[0], cy - N[1]
    d = math.hypot(dx, dy)
    return N[0] + dx / d * RN, N[1] + dy / d * RN


tt = tangent(F)
tb = tangent(H - F)
path = (f"M{cx:.3f} 0H{W}V{H:.0f}H{cx:.3f}"
        f"A{F} {F} 0 0 1 {tb[0]:.3f} {tb[1]:.3f}"
        f"A{RN} {RN} 0 0 0 {tt[0]:.3f} {tt[1]:.3f}"
        f"A{F} {F} 0 0 1 {cx:.3f} 0Z")


def uri(mirror):
    g = f"<g transform='translate({W} 0) scale(-1 1)'>" if mirror else "<g>"
    svg = (f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='100' viewBox='0 0 {W} 100'>"
           f"{g}<path d='{path}'/></g></svg>")
    return 'url("data:image/svg+xml,' + svg.replace("<", "%3C").replace(">", "%3E").replace("#", "%23") + '")'


print(f"  --f5-carve-start: {uri(False)};")
print(f"  --f5-carve-end: {uri(True)};")
print(f"  --f5-carve-solid: {(W - 2) / H:.2f};   /* from here on (x h) the pill body is solid */")
print(f"  --f5-carve-tile: {W / H:.2f};")
