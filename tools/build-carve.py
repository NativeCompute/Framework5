#!/usr/bin/env python3
"""Print the CSS custom properties for Framework5's carved pill end.

A pill of height h holds an icon circle of the same diameter h at one end.
The pill body is carved around that circle: a concentric notch of radius
h/2 + G leaves an empty ring of width G. Where the notch meets the pill's
top and bottom edges the corners are rounded with fillets of radius F
(tangent to the edge and to the notch).

Everything is drawn once in a 100-unit-tall tile and scaled to h, so the
shape is identical at every size.

Two masks are produced for each end:
  carve       the carved body (the part of the pill that is painted)
  carve-line  a hairline band T units thick that follows the carved
              outline (top edge, fillet, notch, fillet, bottom edge), so the
              pill's border continues around the carve instead of being cut.
              It is the carved shape minus the same shape offset inward by T
              (notch radius + T, fillet radius - T, same fillet centres).

Run: python3 tools/build-carve.py   (paste the output into tokens.css)
"""
import math

H = 100.0
N = (50.0, 50.0)      # circle centre (circle diameter = h)
G = 9.0               # ring between circle and pill (about 4px on a 48px pill)
F = 9.0               # fillet radius
T = 2.0               # hairline thickness (about 1px on a 48px pill)


def outline(rn, f, edge):
    """Closed path of the carved body: notch radius rn, fillet radius f,
    straight edges at y=edge and y=H-edge. Returns (path, tile width)."""
    # fillet centres sit at y = F (top) and H - F (bottom) for both the
    # outer and the offset outline, so the two outlines are parallel
    cy_top = F
    cx = N[0] + math.sqrt((RN + F) ** 2 - (N[1] - F) ** 2)

    def tangent(cy):
        dx, dy = cx - N[0], cy - N[1]
        d = math.hypot(dx, dy)
        return N[0] + dx / d * rn, N[1] + dy / d * rn

    tt, tb = tangent(cy_top), tangent(H - cy_top)
    w = W
    return (f"M{cx:.3f} {edge:.3f}H{w}V{H - edge:.3f}H{cx:.3f}"
            f"A{f:.3f} {f:.3f} 0 0 1 {tb[0]:.3f} {tb[1]:.3f}"
            f"A{rn:.3f} {rn:.3f} 0 0 0 {tt[0]:.3f} {tt[1]:.3f}"
            f"A{f:.3f} {f:.3f} 0 0 1 {cx:.3f} {edge:.3f}Z")


RN = N[0] + G
W = math.ceil(N[0] + RN + 2)          # tile covers the whole notch
body = outline(RN, F, 0)
inner = outline(RN + T, F - T, T)


def uri(d, mirror, evenodd=False):
    g = f"<g transform='translate({W} 0) scale(-1 1)'>" if mirror else "<g>"
    rule = " fill-rule='evenodd'" if evenodd else ""
    svg = (f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='100' viewBox='0 0 {W} 100'>"
           f"{g}<path{rule} d='{d}'/></g></svg>")
    return 'url("data:image/svg+xml,' + svg.replace("<", "%3C").replace(">", "%3E").replace("#", "%23") + '")'


print(f"  --f5-carve-start: {uri(body, False)};")
print(f"  --f5-carve-end: {uri(body, True)};")
print(f"  --f5-carve-line-start: {uri(body + inner, False, True)};")
print(f"  --f5-carve-line-end: {uri(body + inner, True, True)};")
print(f"  --f5-carve-solid: {(W - 2) / H:.2f};   /* from here on (x h) the pill body is solid */")
print(f"  --f5-carve-tile: {W / H:.2f};   /* width of the carve mask tile (x h) */")
print(f"  --f5-carve-gap: {G / H:.3f};    /* ring width as a fraction of h */")
print(f"  --f5-carve-line-w: {T / H:.3f};   /* hairline width as a fraction of h */")

# Geometry for the vector outline (clip-path: shape()), all as fractions of h.
# The browser draws these arcs itself, so edges are exact at any size or zoom.
FX = N[0] + math.sqrt((RN + F) ** 2 - (N[1] - F) ** 2)        # fillet centre x
D = RN + F                                                      # |fillet centre - circle centre|
TX = N[0] + (FX - N[0]) * RN / D                                # notch/fillet tangent point
TY = N[1] + (F - N[1]) * RN / D
print("  /* vector outline (fractions of h); the hairline's inner edge moves the")
print("     tangent point by w * kx / w * ky, see components.css */")
print(f"  --f5-carve-fx: {FX / H:.4f};")
print(f"  --f5-carve-tx: {TX / H:.4f};")
print(f"  --f5-carve-ty: {TY / H:.4f};")
print(f"  --f5-carve-rn: {RN / H:.4f};")
print(f"  --f5-carve-f: {F / H:.4f};")
print(f"  --f5-carve-kx: {(FX - N[0]) / D:.4f};")
print(f"  --f5-carve-ky: {(N[1] - F) / D:.4f};")
