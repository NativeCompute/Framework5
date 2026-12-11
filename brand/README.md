# Framework5 logo

**Chosen logo:** the square Urbanist F5 with the F's middle arm raised to the
5's bowl (Andrew, Dec 2026). Production files are in `final/`:

- `framework5-mark-{cut|overlap}-{orange|lime|blue|white}.svg`
- `framework5-lockup-{cut|overlap}-{orange|lime|blue|white}.svg`
- `framework5-wordmark-{orange|lime|blue|white}.svg`
- `png/`: the same as transparent PNGs (marks 1024 px tall, others 256 px)

`cut` cuts the F back around the 5 by the carve gap; `overlap` puts the 5
straight on the F. All-white exists only for `cut`, because without the gap
the white F and white 5 merge into one blob. Overview: `preview-final.png`.

# Logo exploration

Six directions, each in three variants and three accent themes. Round 1 (A to C) is in
`preview.html` / `preview.png`; the geometric round (D to F) is in
`preview-geometric.html` / `preview-geometric.png`.

| Concept | Idea |
| --- | --- |
| **A · Carve** | An F built from pills. The middle arm is carved around an accent circle, the same notch as the framework's buttons. |
| **B · Monogram** | A 5 whose top half is an F: white F, accent bowl, split by a small gap. |
| **C · Concentric** | Ring, gap, tile, each radius the outer one minus the gap. The 5 is cut out of the accent tile. |
| **D · Grid** | A 5 on a 3 × 5 grid of squares and quarter discs; the cells that also spell an F are white, the bowl is the accent. |
| **E · Facet** | The grid 5 cut with 45° facets instead of curves. |
| **F · Ligature** | F and 5 as one block sharing the top bar; white F, accent 5. |

Files: `logos/<concept>/<concept>-<variant>-<theme>.svg`

- variant: `mark`, `lockup` (mark + wordmark), `wordmark`
- theme: `orange`, `lime`, `blue`

Colours are `--f5-text` (#f4f4f5) and `--f5-accent`. Text is outlined, so the
SVGs need no font. Cut-outs are masks, so the page background shows through.

Rebuild after changing the geometry:

```sh
pip install fonttools uharfbuzz
curl -LO "https://raw.githubusercontent.com/google/fonts/main/ofl/urbanist/Urbanist%5Bwght%5D.ttf"
python3 tools/build-logos.py "Urbanist[wght].ttf"
```

## F5 type studies

`preview-type.html` / `preview-type.png`: "F5" set in the framework's own fonts
(Urbanist, Questrial, Numans) and six geometric families (Jost, Outfit, Sora,
Lexend, Unbounded, Michroma), white F and accent 5, each with a lockup in the
same family. SVGs are in `logos/type/`; rebuild with
`python3 tools/build-logo-type.py <folder of Google Fonts TTFs>`.

## Square F5 (Lexend)

`preview-square.html` / `preview-square.png`: Lexend F and 5 overlapped so the
mark is exactly 1:1. `lexend-square` puts the 5 on the F; `lexend-square-cut`
also cuts the F back around the 5 by the carve gap. Built by the same script.
The Urbanist version (`urbanist-square*`, `preview-square-urbanist.*`) overlaps
less, and the F's middle arm lines up with the 5's middle stroke.
`urbanist-square-lifted` / `urbanist-square-cut-lifted` raise the F's middle
arm (same thickness) so its top edge sits where the 5's bowl starts curving;
see `preview-square-urbanist-lifted.*`.
