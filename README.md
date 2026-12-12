# Framework5

A dark-mode-first CSS design framework for building websites fast. Plain CSS, no build step.

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@300..900&family=Questrial&family=Numans&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..700,0..1,0&display=swap">
<link rel="stylesheet" href="framework5/framework5.css">
<html data-f5-accent="orange">  <!-- orange · lime · blue · pink · yellow -->
```

## What's in it

- **Very dark gray background, near-white text, one accent** that marks the single thing each view wants you to see.
- **Concentric corners everywhere**: a nested shape's radius is the outer radius minus the gap, so both corners share a center.
- **Widgets**: a big rounded shell with a darker inset inside; a titled widget leaves room up top in the shell for the title.
- **Pill buttons** with a slightly lighter circle on the left or right that holds the icon.
- **Floating glass bottom navbar**: icons only; hovering an item grows the bar upward and shows that page's name.
- **Background presets**: subtle abstract backdrops (`data-f5-bg="halftone"` and five more), neutral or accent.
- **Big type** in Urbanist, with Questrial for small UI text and Numans for eyebrows. Rounded, filled Material Symbols icons.
- Every rule is grounded in the [Laws of UX](docs/guide/laws-of-ux.md); the short rulebook is [principles.md](docs/guide/principles.md).

## Look around

| Page | What |
| --- | --- |
| `docs/foundations.html` | colors, accents, type scale, spacing, radii, concentric demo |
| `docs/components.html` | every component and variant |
| `docs/charts.html` | charts: line/area, columns, donut, rings, sparklines, bar lists, meters (`framework5/charts.js`) |
| `docs/navigation.html` | breadcrumbs (top-right carved pill) and pagination (`framework5/navigation.js`) |
| `docs/behaviour.html` | toasts from code (`F5.toast`) and the shared `f5:` event API (`events.js`, `toast.js`) |
| `docs/content.html` | prose, code blocks with copy, quotes, pull quotes, figures, video |
| `docs/backgrounds.html` | background presets: halftone, concentric, waves, orbits, dots, aurora |
| `mockups/landing.html` · `blog.html` · `dashboard.html` · `settings.html` | example pages |
| `screenshots/` | renders of the mockups |

`docs/SPEC.md` is the build contract and `docs/coordination.md` is the decision log from building it.
