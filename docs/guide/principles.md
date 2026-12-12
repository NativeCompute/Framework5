# Framework5 principles

The rulebook. Short on purpose. Each rule names the law it comes from (see
[laws-of-ux.md](laws-of-ux.md) for the background, taken from
[lawsofux.com](https://lawsofux.com/) by Jon Yablonski). Numbers are rules, not
suggestions. Break one only on purpose, and write down why.

## 0. Framework5 ground rules (from the brief)

- **Headless.** No top navbar, header or element pinned to the top. The
  floating bottom navbar is the only navigation; sticky page actions use the
  bottom `.f5-actionbar`; toasts appear at the bottom above the navbar.
  *(Fitts: actions stay near the thumb; Jakob: mitigated by clear icons and labels)*
- **Space to breathe.** Every element and text gets room: not so little that it
  looks squashed, not so much that it wastes space. Text sits at least 16px from
  the edge of its shape (24px in widget bodies and heads); widget titles get
  16px above and 14px below. Stay on the 4/8px scale. *(Aesthetic-Usability,
  Law of Proximity, Cognitive Load)*
- **Concentric corners.** Inner radius = outer radius minus the gap.
- **Continuity.** If an element has already been styled (a switch, a list, a
  pill selector), reuse or adapt that style everywhere it appears. Tabs,
  segmented controls and the navbar share one pill-track look; the selected
  item is always a solid accent fill. *(Jakob's Law, Law of Similarity, Mental Model)*
- **Unsaved changes take over the navbar.** While a form is dirty, the navbar
  becomes the save/discard prompt, so leaving is never a silent data loss; it
  morphs back once the user chooses. *(Peak-End, Zeigarnik, Postel)*
- **Backgrounds stay behind.** At most one background preset per page, at its
  default low strength, with shapes at the edges and corners. If it ever
  competes with content, lower `--f5-bg-strength` or remove it.
  *(Selective Attention, Aesthetic-Usability)*
- **Compact notifications.** A toast is no taller than its icon circle: a
  title and at most one short, small line.

## 1. Focus: one thing per view

1. **One accent action per view.** At most one accent-filled action (one
   `--primary` button or one `--accent` widget) on screen at a time. Selected
   states (navbar current page, selected tab, selected segment) also use solid
   accent, because they mark "you are here". Accent is never decoration. *(Von Restorff,
   Selective Attention)*
2. **Not by color alone.** The focal element also differs by icon, size,
   position or weight, so it still stands out for color-blind users. *(Von
   Restorff)*
3. **Status colors stay muted.** Success and danger never out-shout the accent.
   Destructive actions use `--danger`, are never the accent, and are never
   styled to look safer than the safe choice. *(Von Restorff, Cognitive Bias)*
4. **No banner look.** Do not put important content in full-width colored
   strips or ad-like promo cards; users skip them. *(Selective Attention)*
5. **Change one thing at a time** and show the change where the user is
   looking. Announce it to screen readers with `aria-live="polite"`.
   *(Selective Attention: change blindness)*

## 2. Grouping and layout

6. **A widget is a group.** Related content shares one `.f5-widget`.
   Unrelated content gets a separate widget. One idea per widget. *(Common
   Region, Chunking)*
7. **Inner gap at most half the outer gap.** Label to its input: 8px. Field to
   field: 16px. Widget to widget: 24 to 32px. Section to section: 48 to 64px.
   *(Proximity)*
8. **Same job, same look.** Every button is a pill with an icon circle; every
   input shares one surface and radius. Inline links are visibly different
   from text (accent color or underline). Non-interactive chips and stats must
   not look clickable. *(Similarity)*
9. **Connected controls share a track.** Segmented controls, tabs, steppers and
   progress bars sit on one shared track. *(Uniform Connectedness)*
10. **Simple shapes only:** pill, circle, rounded rectangle, with concentric
    corners. No mixed corner styles. *(Prägnanz)*
11. **Key item first, action last.** In lists and the navbar, put the most
    important items at the start and end, the least used in the middle. Home
    is first in the navbar. *(Serial Position)*

## 3. Choices and memory

12. **Navbar: 3 to 5 items, 7 maximum.** If you need more, group them in a
    page, not in the bar. *(Hick, Miller)*
13. **Tabs and segmented controls: 2 to 5 options.** Plan pickers: 3 to 4 side
    by side, one marked recommended. Selects over about 10 options get search.
    *(Hick, Choice Overload)*
14. **Use 7 as a warning, not a limit.** Long lists get sections or filters,
    not arbitrary cuts. *(Miller)*
15. **Chunk long values:** card numbers in groups of 4, phone numbers 3-3-4,
    thousands separators, `.f5-num` for tabular figures. *(Chunking)*
16. **Recognition over recall.** Always mark the current page
    (`aria-current="page"` plus visible style). Keep the page title visible.
    Repeat earlier choices in summaries; never make users remember a value from
    another screen. *(Working Memory)*
17. **No extraneous load.** No decorative gradients, textures or illustrations
    inside working views. Glass is only for floating layers (navbar, header,
    modal, toast, tooltip). *(Cognitive Load)*

## 4. Touch, pointer and speed

18. **Hit area at least 44x44px** for every interactive element; 48px for
    navbar items. The visual can be smaller if padding extends the hit area.
    *(Fitts)*
19. **At least 8px between adjacent targets.** *(Fitts)*
20. **Primary action near the hand:** bottom of forms, sheets and modals; end
    (right) of a widget or row. Page-specific actions stay in the content near
    what they affect, not in the navbar. *(Fitts)*
21. **Feedback in under 100ms** for hover/press (`--f5-dur-fast` 120ms is the
    visible transition, the state change starts at once). **All transitions at
    most 320ms; nothing over 400ms.** *(Doherty)*
22. **Waits:** under 400ms, show nothing extra. 400ms to about 2s: skeleton or
    spinner in place. Longer: progress bar with a label. *(Doherty)*
23. **Reduced motion:** with `prefers-reduced-motion: reduce`, motion becomes
    instant or opacity-only. No pulsing or looping animation for emphasis.
    *(Von Restorff, Doherty)*

## 5. Conventions (and our one big exception)

24. **Use the conventional pattern** unless the brief says otherwise. Switches,
    checkboxes, radios, selects, modals (close top-right, Escape closes,
    focus trapped and restored) behave like platform controls. Icons keep
    their common meaning. *(Jakob, Mental Model)*
25. **The bottom icon-only navbar is our deliberate exception.** It is normal
    on phones but unusual on desktop. Required mitigations:
    - standard, recognizable icons (Material Symbols defaults: `home`,
      `search`, `settings`, `person`...);
    - the label appears on hover **and** on keyboard focus;
    - the current page is visibly marked and has `aria-current="page"`; on
      touch, its label can show;
    - every item has an accessible name (the label text stays in the DOM);
    - the bar is always visible, never hidden on scroll;
    - `.f5-page` bottom padding so content is never covered.
    *(Jakob, Working Memory, Hick: "don't simplify to abstraction")*
26. **Help in place, not up front.** No onboarding tours before use. Use
    `.f5-hint` under inputs, and a tooltip plus accessible name on every
    icon-only button. *(Paradox of the Active User, Tesler)*

## 6. Inputs and data

27. **Forgiving inputs.** Trim whitespace, ignore case where it doesn't
    matter, accept spaces and dashes in numbers, accept common date formats.
    *(Postel)*
28. **Show limits before the error:** hint text for format, counter for length.
    Validate on blur, not on every keystroke. Errors say what to do, next to
    the field, never blame. *(Postel)*
29. **Help the browser help the user:** correct `type`, `inputmode` and
    `autocomplete` on every input; sensible defaults prefilled; ask only for
    needed fields. *(Parkinson, Tesler)*
30. **Survive difficult data:** long text truncates or wraps without breaking
    layout, empty values show a dash, huge numbers fit, zoom to 200% works.
    *(Postel)*

## 7. Progress and endings

31. **Flows of 3+ steps show progress:** a progress bar or "Step 2 of 4".
    Count work already done as progress. *(Goal-Gradient, Zeigarnik)*
32. **Show incomplete as incomplete:** "3 of 5 done", completion bars, draft
    labels. Content that continues past an edge shows a cue (partial card,
    "Show all"). *(Zeigarnik)*
33. **Every action gets visible feedback** (state change, inline check or
    toast). *(Flow)*
34. **Design the end.** Success: accent icon circle, clear headline, one next
    step. Errors: calm, specific, with a way to fix it; never a dead end.
    Empty states: suggest the first action. *(Peak-End)*

## 8. Discipline

35. **Remove until it hurts.** Before shipping, delete every element whose
    removal does not hurt the task. *(Occam's Razor)*
36. **Polish the 20% used most** (button, widget, input, navbar) first.
    *(Pareto)*
37. **The framework carries complexity, not the author:** computed concentric
    radii, built-in focus rings, hit areas and reduced motion. *(Tesler)*
38. **Pretty is not proof.** A beautiful mockup still has to pass this
    checklist. *(Aesthetic-Usability)*
39. **No dark patterns:** no fake urgency, no pre-checked opt-ins, no hidden
    cancel. *(Cognitive Bias)*

---

## Pre-ship checklist

Tick every line for each mockup or new component.

**Focus**
- [ ] One accent-filled element per view (plus navbar current marker), and it
      also differs by something other than color.
- [ ] Nothing styled like an ad or promo banner.
- [ ] Status colors are muted and never compete with the accent.

**Layout**
- [ ] Related content is in one widget; one idea per widget.
- [ ] Gaps inside groups are at most half the gaps between groups.
- [ ] Nested corners are concentric (`--f5-inner-r`), no eyeballed radii.
- [ ] Links look different from text; static things don't look clickable.
- [ ] Most important items first, action last.

**Choices**
- [ ] Navbar has 3 to 7 items (ideally 5 or fewer); tabs/segments 2 to 5.
- [ ] Long lists are grouped or filterable; long numbers are chunked.
- [ ] One recommended option where the user must choose.

**Navbar (our exception)**
- [ ] Recognizable standard icons.
- [ ] Label shows on hover and on keyboard focus.
- [ ] Current page marked visually and with `aria-current="page"`.
- [ ] Every item has an accessible name.
- [ ] Content is not covered (`.f5-page` padding); bar never hides.

**Touch and speed**
- [ ] Every target at least 44x44px, navbar items 48px, 8px apart.
- [ ] Primary action near the bottom/end of its form, sheet or widget.
- [ ] No transition over 320ms; nothing over 400ms.
- [ ] Waits over 400ms show a skeleton, spinner or progress bar.
- [ ] Works with `prefers-reduced-motion: reduce`.

**Keyboard and access**
- [ ] Everything reachable by Tab, with a visible `:focus-visible` ring.
- [ ] Modals trap focus, close on Escape, and return focus.
- [ ] Icon-only controls have an accessible name and a tooltip.
- [ ] Text contrast at least 4.5:1 (large text 3:1), including on glass.
- [ ] Usable at 200% zoom and at 375px width.

**Inputs**
- [ ] Every input has a visible label; placeholder is only a format hint.
- [ ] `type`, `inputmode`, `autocomplete` set; defaults prefilled.
- [ ] Input is forgiving (spaces, case, formats); limits shown up front.
- [ ] Errors appear on blur, next to the field, with a fix.

**Progress and endings**
- [ ] Flows of 3+ steps show progress.
- [ ] Incomplete items show what is left.
- [ ] Every action has visible feedback.
- [ ] Success, error and empty states are designed, with a next step.

**Framework5 ground rules**
- [ ] Nothing pinned to the top of the page; the bottom navbar is the only nav.
- [ ] Nothing looks squashed: titles, labels and text all have air around them.
- [ ] Every nested corner is concentric.
- [ ] Nothing has a one-off style when an existing component already covers it.

**Last pass**
- [ ] Removed everything that does not serve the task.
- [ ] Tested with real-length content (long names, empty values, big numbers).
