# Framework5 for agents

Framework5 is a dark-mode-first CSS framework with optional vanilla JS.

- **Building a page with it?** Read [docs/guide/quick-reference.md](docs/guide/quick-reference.md)
  first: the ten rules, the page skeleton, every component's markup, the
  tokens and the JS API on one page. Then the component pages in
  [docs/guide/](docs/guide/README.md) for detail. Copy markup from the guide;
  don't invent classes. Every `.f5-*` class and `--f5-*` token in the guide exists.
- **Changing the framework itself?** Read [docs/guide/principles.md](docs/guide/principles.md),
  [docs/guide/design-language.md](docs/guide/design-language.md) and
  [docs/guide/build-and-test.md](docs/guide/build-and-test.md). Sources are in
  `framework5/`; after any change run `npm run build` (commit `dist/`) and
  `npm test`. Media queries only at 420 / 480 / 640 / 1024 / 1280px. New
  scripts emit events with `F5.emit` and go into `SCRIPTS` in `tools/build.mjs`.
  Generated CSS (carve tokens, loader, error outlines, backgrounds) is edited
  through the scripts in `tools/`, not by hand.
- **Checking your work visually:** serve the repo (`npm run serve`) and compare
  with `docs/*.html` and `screenshots/`. Outlines and circles must be exact at
  1x and 1.5x zoom.
