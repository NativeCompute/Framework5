# Content

Long-form content: articles, changelogs, docs pages. Every piece reuses a
shape the framework already has. Styles in `content.css`; `content.js` adds
code-block line numbers, marks, diffs, copy buttons and video players.

## Prose

Wrap reading content in `.f5-prose` for reading type, links, lists, inline
code, keys, highlights, footnotes, rules, heading anchors and tables.

```html
<article class="f5-prose">
  <p class="f5-lead">The fastest step in a pipeline is the one you delete.</p>
  <h2 id="cache">Cache by lockfile <a class="f5-anchor" href="#cache" aria-label="Link to this section"><span class="f5-icon" aria-hidden="true">link</span></a></h2>
  <p>Run <code>npm ci</code>, press <kbd>⌘</kbd><kbd>K</kbd>, and <mark>read the timings</mark>.<sup><a class="f5-fnref" href="#fn1" id="fnref1">1</a></sup></p>
  <ul class="f5-checklist"><li>Delete dead steps</li><li class="is-open">Split by timings</li></ul>
  <hr>
  <ol class="f5-footnotes"><li id="fn1">Measured over 1,200 runs. <a class="f5-fnback" href="#fnref1" aria-label="Back to text">↩</a></li></ol>
</article>
```

| Piece | Notes |
| --- | --- |
| Links | accent coloured, so they read as links |
| `.f5-anchor` | a heading's link-to-section button, shown on hover and focus (always on touch) |
| `<code>` / `.f5-inline-code` | inline code |
| `<kbd>` / `.f5-kbd` | key caps |
| `<mark>` / `.f5-mark` | opaque accent-tinted highlight |
| `.f5-checklist` | list with checks; `li.is-open` for unchecked items |
| `.f5-fnref`, `.f5-footnotes`, `.f5-fnback` | footnotes |
| `<hr>` | three quiet dots, not a line across the reading column |
| `<table>` / `.f5-data` | tables in prose; put one in a `.f5-figure` for the widget frame |

The reading width is `--f5-measure` (68ch).

## Code block

A widget: the file name in the shell's top gap, the code in the darker inset,
the copy button in the actions slot (48px at gap 8: radius 24 = 32 − 8).

```html
<figure class="f5-widget f5-code" data-f5-lines data-f5-mark="3-4">
  <figcaption class="f5-widget__head">
    <span class="f5-widget__title"><span class="f5-icon" aria-hidden="true">description</span>.ci/deploy.yml</span>
    <div class="f5-widget__actions">
      <span class="f5-code__lang">YAML</span>
      <button class="f5-btn f5-btn--icon f5-btn--ghost f5-code__copy" type="button" data-f5-copy aria-label="Copy code">
        <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">content_copy</span></span>
      </button>
    </div>
  </figcaption>
  <div class="f5-widget__body"><pre><code>…</code></pre></div>
</figure>
```

| Option | Effect (with `content.js`) |
| --- | --- |
| `data-f5-lines` | line numbers |
| `data-f5-mark="3,5-6"` | highlight lines; consecutive lines melt into one band |
| `data-f5-diff` | lines starting with `+` / `−` get success / danger bands |
| `data-f5-copy` | on a button: copies the block's text (without line numbers or prompts), turns solid green and says "Copied". `data-f5-copy="#id"` copies another element |
| `.f5-code--bare` | just the inset, with a 40px copy button at gap 4 |
| `.f5-code--line` | a one-line command (with a `.pr` prompt span) |
| `.f5-code--wide` | wider than the reading column |

Highlighting: Framework5 doesn't tokenise code itself. Use classes `.k`
keyword, `.s` string, `.n` number, `.f` function, `.t` type/tag, `.a`
attribute, `.c` comment, `.p` punctuation, or highlight.js / Prism, whose
classes map onto the same colours.

## Quote

Carved like an alert: the quote circle sits in the box's top-left corner and
the box is cut around it.

```html
<blockquote class="f5-quote">
  <span class="f5-quote__icon" aria-hidden="true"><span class="f5-icon">format_quote</span></span>
  <div class="f5-quote__body">
    <p>I wrote two of those steps in 2021 to work around a bug in a tool we stopped using in 2022.</p>
    <footer class="f5-quote__cite">Marcus Feld, <cite>in the deletion pull request</cite></footer>
  </div>
</blockquote>
```

## Pull quote and citation

Big type, with the citation as a neutral carved pill (avatar circle + name,
the same carve as buttons).

```html
<figure class="f5-pullquote">
  <blockquote><p>The fastest step in a pipeline is the one you delete.</p></blockquote>
  <figcaption class="f5-cite">
    <span class="f5-cite__avatar" aria-hidden="true">PN</span>
    <span class="f5-cite__body"><strong>Priya Natarajan</strong>Platform engineer</span>
  </figcaption>
</figure>
```

`.f5-pullquote--center` centres it.

## Figure

A widget shell with the image as its inset (radius 32 − 8 = 24) and the
caption in the shell like a widget title.

```html
<figure class="f5-figure">
  <img src="chart.webp" alt="Cache hit rate rose from 14% to 93%." width="900" height="675" loading="lazy">
  <figcaption class="f5-figure__caption">
    <span><span class="f5-figure__label">Figure 3</span>Cache hit rate over 1,200 runs.</span>
    <span class="f5-figure__credit">Data: CI logs</span>
  </figcaption>
</figure>
```

| Class | Effect |
| --- | --- |
| `.f5-figure__grid` | several images side by side |
| `.f5-figure__body` | wrap non-image content (a table, a chart) |
| `--wide` | wider than the reading column |
| `--contain` | the image fits instead of filling |
| `--bare` | no shell |

## Video

A figure whose media is a poster with a carved play button. `content.js`
swaps in the player on click: an iframe from `data-f5-embed`, or the
`<video>` inside.

```html
<figure class="f5-figure">
  <div class="f5-video" data-f5-embed="https://www.youtube-nocookie.com/embed/VIDEO_ID?autoplay=1">
    <img class="f5-video__poster" src="poster.webp" alt="" width="1600" height="900" loading="lazy">
    <a class="f5-btn f5-video__play" href="https://youtu.be/VIDEO_ID">
      <span class="f5-btn__icon"><span class="f5-icon" aria-hidden="true">play_arrow</span></span>
      <span class="f5-btn__label">Play the talk</span><span class="f5-video__time">18:42</span>
    </a>
  </div>
  <figcaption class="f5-figure__caption"><span><span class="f5-figure__label">Deleting your way to fast deploys</span>Platform meetup, November 2026.</span></figcaption>
</figure>
```

The play button is a real link, so it still works without JavaScript. Only
links and the play button touch the accent in long-form content.
