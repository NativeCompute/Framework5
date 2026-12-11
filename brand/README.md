# Framework5 logo concepts

Three directions, each in three variants and three accent themes. Open
`preview.html` in a browser, or see `preview.png`.

| Concept | Idea |
| --- | --- |
| **A · Carve** | An F built from pills. The middle arm is carved around an accent circle, the same notch as the framework's buttons. |
| **B · Monogram** | A 5 whose top half is an F: white F, accent bowl, split by a small gap. |
| **C · Concentric** | Ring, gap, tile, each radius the outer one minus the gap. The 5 is cut out of the accent tile. |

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
