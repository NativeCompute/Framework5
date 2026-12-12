#!/usr/bin/env python3
"""Generate framework5/backgrounds.css.

Every background preset is a mask (an SVG or CSS gradient) painted with one
colour, so presets follow the theme: neutral presets use --f5-text, the
accent tone uses --f5-accent. SVGs are inlined as data URIs because browsers
refuse cross-origin (and file://) mask images.

Run:  python3 tools/build-backgrounds.py
"""
import math
from pathlib import Path

W, H = 1600, 1000          # design canvas; masks use `cover`, so this is the aspect we design for
PAD = 60                   # draw past the edges so blurs never fade at the border


def svg(body, defs=""):
    return (f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' "
            f"viewBox='0 0 {W} {H}' preserveAspectRatio='xMidYMid slice'>"
            f"<defs>{defs}</defs>{body}</svg>")


def data_uri(s):
    s = " ".join(s.split())
    for a, b in (("%", "%25"), ("#", "%23"), ("<", "%3C"), (">", "%3E"), ('"', "'")):
        s = s.replace(a, b)
    return f'url("data:image/svg+xml,{s}")'


# 1. Halftone ---------------------------------------------------------------
# A grid of dots is blurred into a smooth "metaball" field (red channel), a
# diagonal ramp is added (green channel), and one colour matrix thresholds
# the sum into alpha. Where the ramp is low nothing passes; as it rises the
# dots grow, then their necks join and they melt into each other toward the
# bottom-right corner. The ramp's stops are eased so the growth is even.
def halftone():
    x0, y0, w, h = -PAD, -PAD, W + 2 * PAD, H + 2 * PAD
    defs = (
        "<pattern id='p' width='28' height='28' patternUnits='userSpaceOnUse'>"
        "<rect width='28' height='28' fill='#000'/><circle cx='14' cy='14' r='8' fill='#f00'/></pattern>"
        f"<linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='{W}' y2='{H}'>"
        "<stop offset='0.12' stop-color='#000'/><stop offset='0.4' stop-color='#001400'/>"
        "<stop offset='0.65' stop-color='#004000'/><stop offset='0.85' stop-color='#00a400'/>"
        "<stop offset='1' stop-color='#00ff00'/></linearGradient>"
        f"<filter id='f' x='{x0}' y='{y0}' width='{w}' height='{h}' filterUnits='userSpaceOnUse' "
        "color-interpolation-filters='sRGB'><feGaussianBlur stdDeviation='7'/>"
        "<feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 60 23 0 0 -31'/></filter>"
    )
    body = (f"<g filter='url(#f)'><rect x='{x0}' y='{y0}' width='{w}' height='{h}' fill='url(#p)'/>"
            f"<rect x='{x0}' y='{y0}' width='{w}' height='{h}' fill='url(#g)' style='mix-blend-mode:screen'/></g>")
    return svg(body, defs)


# 2. Concentric -------------------------------------------------------------
# Framework5's own rule as a background: rounded rectangles that all share
# one centre (off the bottom-right corner) and whose radius grows by exactly
# the gap between them. Lines fade out as they move away.
def concentric():
    cx, cy = W * 0.74, H + 60
    out = []
    for i in range(14):
        g = 58
        hw, hh, r = 300 + i * g, 120 + i * g, 48 + i * g
        op = max(0.0, 1 - i / 13) ** 1.3
        out.append(f"<rect x='{cx-hw}' y='{cy-hh}' width='{2*hw}' height='{2*hh}' rx='{r}' "
                   f"fill='none' stroke='#fff' stroke-width='1.5' stroke-opacity='{op:.3f}'/>")
    return svg("".join(out))


# 3. Waves ------------------------------------------------------------------
# Long, slow lines that drift from the bottom-left, like contour lines on a
# hill seen from far away. Each line is a sum of two sines.
def waves():
    out = []
    n = 22
    for i in range(n):
        t = i / (n - 1)
        base = H * 0.38 + i * 30
        pts = []
        for x in range(-40, W + 41, 20):
            y = (base + 70 * math.sin(x / 260 + t * 2.2) + 34 * math.sin(x / 113 - t * 3.1)
                 - x * 0.18)
            pts.append(f"{x},{y:.1f}")
        op = (1 - abs(t - 0.55) / 0.55) ** 1.2
        out.append(f"<polyline points='{' '.join(pts)}' fill='none' stroke='#fff' "
                   f"stroke-width='1.4' stroke-opacity='{max(op, 0):.3f}' stroke-linecap='round'/>")
    return svg("".join(out))


# 4. Orbits -----------------------------------------------------------------
# Circles around a point beyond the top-right corner, some dashed with round
# caps, with a few small bodies on them. Quiet, technical, spacious.
def orbits():
    cx, cy = W + 140, -180
    out = []
    for i in range(13):
        r = 260 + i * 92
        op = max(0.0, 1 - i / 13) ** 1.2
        dash = " stroke-dasharray='1 10' stroke-linecap='round'" if i % 3 == 1 else ""
        out.append(f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='none' stroke='#fff' "
                   f"stroke-width='{2.2 if dash else 1.4}' stroke-opacity='{op:.3f}'{dash}/>")
    for i, ang in ((1, 128), (3, 150), (5, 117), (8, 141)):
        r = 260 + i * 92
        a = math.radians(ang)
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        out.append(f"<circle cx='{x:.1f}' cy='{y:.1f}' r='{7 - i * 0.5:.1f}' fill='#fff' "
                   f"fill-opacity='{max(0.25, 1 - i / 10):.2f}'/>")
    return svg("".join(out))


# 5. Grain (overlay, not a preset) --------------------------------------------
def grain():
    return ("<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'>"
            "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' "
            "stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/>"
            "</filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")


HEADER = """/* ==========================================================================
   Framework5 — background presets          (generated by tools/build-backgrounds.py)

   Abstract, low-contrast backdrops that sit under the page without competing
   with it. Every preset is a mask painted in ONE colour, so it follows the
   theme: neutral by default (text colour at low strength), or the accent.

     <body data-f5-bg="halftone">                     fixed to the viewport
     <section class="f5-widget" data-f5-bg="orbits">  fills that element only
     data-f5-bg-tone="accent"                         paint it in the accent
     data-f5-grain                                    add a fine film grain
     style="--f5-bg-strength: .12"                    tune how visible it is

   Presets: halftone · concentric · waves · orbits · dots · aurora
   Rules: keep strength low (defaults .10 to .26; accent tone x1.4); shapes live at
   the edges and corners so content areas stay calm; nothing animates.
   ========================================================================== */

[data-f5-bg] {
  --f5-bg-ink: var(--f5-text, #f4f4f5);
  --f5-bg-boost: 1;
}
[data-f5-bg][data-f5-bg-tone="accent"] {
  --f5-bg-ink: var(--f5-accent, #ff6b1a);
  --f5-bg-boost: 1.4;
}
/* Default strength per preset: filled shapes need less than hairlines. */
[data-f5-bg="halftone"]   { --f5-bg-strength: .10; }
[data-f5-bg="concentric"],
[data-f5-bg="waves"],
[data-f5-bg="orbits"]     { --f5-bg-strength: .24; }
[data-f5-bg="dots"]       { --f5-bg-strength: .26; }
[data-f5-bg="aurora"]     { --f5-bg-strength: .30; }
[data-f5-bg]:not(body) { position: relative; isolation: isolate; }

[data-f5-bg]::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  border-radius: inherit;
  background: var(--f5-bg-ink);
  opacity: calc(var(--f5-bg-strength) * var(--f5-bg-boost));
  -webkit-mask: var(--f5-bg-mask) center / cover no-repeat;
          mask: var(--f5-bg-mask) center / cover no-repeat;
}
body[data-f5-bg]::before { position: fixed; border-radius: 0; }

/* Film grain: a separate, even fainter layer that works with any preset. */
[data-f5-grain]:not(body) { position: relative; isolation: isolate; }
[data-f5-grain]::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  border-radius: inherit;
  background: var(--f5-grain) repeat;
  background-size: 240px 240px;
  opacity: var(--f5-grain-strength, .05);
  mix-blend-mode: overlay;
}
body[data-f5-grain]::after { position: fixed; border-radius: 0; }
"""


def main():
    css = [HEADER]
    css.append(":root {\n  --f5-grain: " + data_uri(grain()) + ";\n}\n")
    for name, fn, note in (
        ("halftone", halftone, "Diagonal halftone: from nothing at top left, dots grow toward the\n   bottom right and melt into each other."),
        ("concentric", concentric, "Concentric rounded rectangles rising from the bottom edge, each\n   radius = the previous radius + the gap (the framework's corner rule)."),
        ("waves", waves, "Slow contour lines drifting up from the bottom left."),
        ("orbits", orbits, "Orbit rings around a point beyond the top-right corner."),
    ):
        css.append(f"/* {note} */\n[data-f5-bg=\"{name}\"] {{ --f5-bg-mask: {data_uri(fn())}; }}\n")
    css.append("""/* Dot grid that fades out from the top centre. Pure CSS: two masks intersected. */
[data-f5-bg="dots"]::before {
  -webkit-mask:
    radial-gradient(circle, #000 1.4px, transparent 1.9px) 0 0 / 26px 26px,
    radial-gradient(120% 90% at 50% 0%, #000 0%, transparent 70%);
  -webkit-mask-composite: source-in;
  mask:
    radial-gradient(circle, #000 1.4px, transparent 1.9px) 0 0 / 26px 26px,
    radial-gradient(120% 90% at 50% 0%, #000 0%, transparent 70%);
  mask-composite: intersect;
}

/* Aurora: two soft, heavily blurred glows at opposite corners. No mask; the
   glow fades on its own. Defaults to the accent because a grey glow reads as
   dirt on a dark page. */
[data-f5-bg="aurora"] { --f5-bg-ink: var(--f5-accent, #ff6b1a); }
[data-f5-bg="aurora"]::before {
  -webkit-mask: none; mask: none;
  background:
    radial-gradient(45% 55% at 92% 105%, var(--f5-bg-ink), transparent 70%),
    radial-gradient(35% 45% at 0% -5%, color-mix(in oklab, var(--f5-bg-ink) 70%, var(--f5-text, #fff)), transparent 70%);
  filter: blur(40px);
}

@media (prefers-reduced-transparency: reduce) {
  [data-f5-bg]::before { opacity: calc(var(--f5-bg-strength) * var(--f5-bg-boost) * .6); }
}
@media print {
  [data-f5-bg]::before, [data-f5-grain]::after { display: none; }
}
""")
    out = Path(__file__).resolve().parent.parent / "framework5" / "backgrounds.css"
    out.write_text("\n".join(css))
    print(f"wrote {out} ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
