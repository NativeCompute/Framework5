# Navigation

Besides the [navbar](navbar.md), Framework5 has three navigation pieces, all
carved pills from the same family as buttons, and none pinned to the top
(headless): the announcement, breadcrumbs and pagination. Styles in
`components.css` (announcement) and `navigation.css`; `navigation.js` builds
pagers.

## The corner row

The first line of a page: the announcement on the left, breadcrumbs on the
right. It sits in the flow and scrolls away with the page.

```html
<div class="f5-corners">
  <a class="f5-announce" href="/changelog">…</a>
  <nav class="f5-crumbs" aria-label="Breadcrumb">…</nav>
</div>
```

Either piece can stand alone; breadcrumbs alone still sit on the right.

## Announcement

A "what's new" line at the top left of the page. An accent icon circle sits in
a round notch carved into the info pill, like a button.

```html
<a class="f5-announce" href="/changelog">
  <span class="f5-announce__icon" aria-hidden="true"><span class="f5-icon">bolt</span></span>
  <span class="f5-announce__body"><strong>New</strong> Weekly digests that write themselves<span class="f5-icon" aria-hidden="true">arrow_forward</span></span>
</a>
```

The accent circle counts toward the view's one accent; don't use it on a page
whose primary button already uses the accent unless the announcement is the
point.

## Breadcrumbs

The announcement mirrored, but neutral: a carved pill in the top-right
corner, a neutral page-icon circle at the end, crumbs as inset pills with
concentric hover.

```html
<nav class="f5-crumbs" aria-label="Breadcrumb">
  <ol class="f5-crumbs__list">
    <li><a href="/">Home</a></li>
    <li><a href="/reports">Reports</a></li>
    <li><span aria-current="page">Q4 revenue</span></li>
  </ol>
  <span class="f5-crumbs__icon" aria-hidden="true"><span class="f5-icon">description</span></span>
</nav>
```

At md (640px) and below, three or more crumbs fold to Home › … › Current.

## Pagination

Carved at both ends: the previous and next steps are the icon circles. The
current page is a solid accent circle; a disabled step is flat.

Let `navigation.js` build it:

```html
<nav class="f5-pager" aria-label="Pagination" data-f5-pager
     data-page="6" data-pages="12" data-href="?page={n}"></nav>
```

It shows the first and last page, the current page and one either side; a gap
of a single page shows that page instead of "…". Without `data-href` it uses
buttons, fires `f5:page` `{ page }` and re-renders itself.

```js
F5.on('#results-pager', 'page', e => load(e.detail.page));
F5Pager.render(nav, { page: 3, pages: 12 });   // drive it from your code
F5Pager.pagesFor(6, 12);                        // the page window it would show
```

Or write it by hand:

```html
<nav class="f5-pager" aria-label="Pagination">
  <a class="f5-pager__step" href="?page=5" rel="prev" aria-label="Previous page"><span class="f5-icon" aria-hidden="true">chevron_left</span></a>
  <ol class="f5-pager__pages">
    <li><a class="f5-pager__page" href="?page=1">1</a></li>
    <li><span class="f5-pager__gap" aria-hidden="true">…</span></li>
    <li><a class="f5-pager__page" href="?page=6" aria-current="page">6</a></li>
    <li><a class="f5-pager__page" href="?page=12">12</a></li>
  </ol>
  <span class="f5-pager__status">Page <strong>6</strong> of 12</span>
  <a class="f5-pager__step" href="?page=7" rel="next" aria-label="Next page"><span class="f5-icon" aria-hidden="true">chevron_right</span></a>
</nav>
```

| Class | Effect |
| --- | --- |
| `.f5-pager--sm` | smaller pager |
| `.f5-pager--compact` | always "Page N of M" instead of numbers (automatic at sm, 480px) |
