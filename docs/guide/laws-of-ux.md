# Laws of UX, studied for Framework5

Source: **[Laws of UX](https://lawsofux.com/) by Jon Yablonski** (content licensed
CC BY-NC-ND 4.0). Every law below was read on its own page at
`https://lawsofux.com/<slug>/` on 2026-12-11. Takeaways are close paraphrases
of the site's wording. "Framework5 decision" lines are ours, not the site's.

The short, actionable version of this document is `docs/guide/principles.md`.
If the two ever disagree, `principles.md` wins for numbers, this file wins for
background.

## How to use this file

The client's instruction: "Just because an aspect is there does not mean you
have to implement it, however it means that if it comes to a choice present in
the website, it should be used like that." So each law ends with a decision.
When a design choice touches one of these laws, follow the decision line.

## The site itself (also noted, because the brief says "every aspect")

- 30 laws, shown as a single list of linked headings with a one-line summary
  each, alphabetical. The site does not group them into categories (the
  grouping below is ours).
- Dark-first: theme color `#14151a`, a near-black, with a dark/light toggle.
  This matches our dark-only v1 choice.
- Top menu: Articles, Book, Cards, Info, Store. Language switcher (English,
  Español, Français, Arabic, Persian). "Skip to main content" and "Back to top"
  links. Footer: Contact, Privacy, License.
- Each law page has the same structure: a one-sentence definition, a
  "Takeaways" list (2 to 5 bullets), "Origins", sometimes examples, "Further
  reading", and links to related laws. Consistent structure is itself an
  application of Jakob's Law and Similarity.
- **Framework5 decision:** ship a skip link pattern and keep page structure
  consistent across pages (same heading order, same widget anatomy). Dark-first
  is confirmed by the reference site. Accessible extras like "Back to top" are
  optional.

---

## 1. Gestalt and perception

### Law of Common Region
- **Definition:** Elements tend to be seen as a group when they share an area
  with a clearly defined boundary.
- **Takeaways:**
  1. Common region creates clear structure and helps users quickly understand
     how elements and sections relate.
  2. Adding a border around an element or group is an easy way to create a
     common region.
  3. Defining a background behind an element or group also creates one.
- **Origin:** Gestalt psychologists (early 20th century) and their principles
  of grouping: Proximity, Similarity, Continuity, Closure, Connectedness.
- **Notable:** Backgrounds and borders are the two tools named. Both are cheap.
- **Further reading:** The Principle of Common Region: Containers Create
  Groupings (Aurora Harley, NN/g); Design Principles: Visual Perception and the
  Principles of Gestalt (Steven Bradley, Smashing); Gestalt principles
  (Scholarpedia).
- **Framework5 decision:** The widget is our common region. Related content
  goes in one `.f5-widget`; unrelated content goes in separate widgets. Groups
  are made with background tone (shell vs. darker inset), not with heavy
  borders. Do not put two unrelated tasks in one widget.

### Law of Proximity
- **Definition:** Objects that are near each other tend to be grouped together.
- **Takeaways:**
  1. Proximity establishes a relationship with nearby objects.
  2. Elements close together are seen as sharing similar function or traits.
  3. Proximity helps users understand and organize information faster.
- **Origin:** Gestalt psychologists (same grouping principles).
- **Example:** Google search results: spacing groups each result's title, URL
  and snippet into one cluster and separates results from each other.
- **Further reading:** Gestalt Principles of Design: Proximity (Chris Butler);
  Proximity Principle in Visual Design (Aurora Harley, NN/g); Laws of
  Proximity, Uniform Connectedness, and Continuation (Mads Soegaard, IxDF); The
  Psychology Principles Every UI/UX Designer Needs to Know (Thanasis
  Rigopoulos); Design Principles: Visual Perception and the Principles of
  Gestalt (Steven Bradley).
- **Framework5 decision:** Space inside a group must be clearly smaller than
  space between groups: at most half. Label to input 8px, field to field 16px,
  widget to widget 24 to 32px. A label sits closer to its own field than to the
  previous one. Icons sit next to the text they describe.

### Law of Prägnanz
- **Definition:** People perceive and interpret ambiguous or complex images as
  the simplest form possible, because it takes the least effort.
- **Takeaways:**
  1. The eye looks for simplicity and order in complex shapes to avoid being
     overwhelmed.
  2. Simple figures are easier to process and remember than complex ones.
  3. The eye simplifies complex shapes into one unified shape.
- **Origin:** Max Wertheimer, 1910, watching flashing lights at a railroad
  crossing that looked like moving marquee lights.
- **Further reading:** Design Principles: Visual Perception and the Principles
  of Gestalt (Steven Bradley); The Laws of Figure/Ground, Prägnanz, Closure,
  and Common Fate (Mads Soegaard, IxDF).
- **Framework5 decision:** Our shape language is a small set of simple forms:
  pill, circle, rounded rectangle. No custom blobs, notches or mixed corner
  styles. Concentric corners make nested shapes read as one form. Icons are
  simple rounded filled glyphs.

### Law of Similarity
- **Definition:** The eye tends to see similar elements as a complete picture,
  shape or group, even when they are separated.
- **Takeaways:**
  1. Visually similar elements are seen as related.
  2. Color, shape, size, orientation and movement can signal that elements
     belong together and share meaning or function.
  3. Links and navigation must be visually different from normal text.
- **Origin:** Gestalt psychologists.
- **Further reading:** Gestalt Principles of Design: Similarity (Chris Butler);
  Similarity Principle in Visual Design (Aurora Harley, NN/g); The Law of
  Similarity (Mads Soegaard, IxDF); Design Principles: Visual Perception and
  the Principles of Gestalt (Steven Bradley).
- **Framework5 decision:** Same function, same look, everywhere: every button
  is a pill with an icon circle, every input has the same surface and radius.
  Inline links are underlined or accent-colored, never plain text color.
  Non-interactive things (chips used as labels, stats) must not look like
  buttons.

### Law of Uniform Connectedness
- **Definition:** Elements that are visually connected are seen as more related
  than elements with no connection.
- **Takeaways:**
  1. Group functions of a similar nature with shared colors, lines, frames or
     other shapes.
  2. Use a tangible connecting reference (line, arrow) to link elements.
  3. Use connection to show context or emphasize that similar items relate.
- **Origin:** Gestalt psychologists.
- **Example:** Google search results put borders around video carousels and
  featured snippets, tying their parts together and setting them apart.
- **Further reading:** Gestalt Principles of Perception (Andy Rutledge); Laws
  of Proximity, Uniform Connectedness, and Continuation (Mads Soegaard, IxDF);
  Design Principles: Visual Perception and the Principles of Gestalt (Steven
  Bradley).
- **Framework5 decision:** Segmented controls, tabs and steppers sit on one
  shared track so the options read as one control. Progress bars use one track
  with the fill inside it (concentric). Steps in a stepper are joined by a line.

### Aesthetic-Usability Effect
- **Definition:** Users often see attractive design as more usable.
- **Takeaways:**
  1. Attractive design creates a positive response and makes people believe
     the design works better.
  2. People tolerate minor usability issues when a design looks good.
  3. Visually pleasing design can mask usability problems and keep them from
     being found in usability testing.
- **Origin:** Masaaki Kurosu and Kaori Kashimura, Hitachi Design Center, 1995.
  26 ATM interface variants, 252 participants. Aesthetic ratings correlated
  more with perceived ease of use than actual ease of use did.
- **Further reading:** The Aesthetic-Usability Effect (Kate Moran, NN/g); The
  Aesthetic Usability Effect and Prioritizing Appearance vs. Functionality
  (Kathryn Whitenton, NN/g); Aesthetic Usability Effect (Wikipedia); The
  Aesthetic-Usability Effect (Abhishek Chakraborty); A Neuropsychological
  Theory of Positive Affect and Its Influence on Cognition (F. Gregory Ashby).
- **Framework5 decision:** Polish is a feature: concentric corners, consistent
  spacing, big type and careful contrast are worth the effort. But beauty does
  not excuse problems, so every mockup is still checked against the functional
  checklist in `principles.md` (targets, contrast, focus, labels). Polish never
  overrides legibility (glass must keep text contrast at 4.5:1).

### Von Restorff Effect (Isolation Effect)
- **Definition:** When several similar objects are present, the one that
  differs from the rest is most likely to be remembered.
- **Takeaways:**
  1. Make important information or key actions visually distinct.
  2. Use restraint when emphasizing, so elements don't compete with each other
     and important items aren't mistaken for ads.
  3. Don't rely only on color to show contrast; people with color vision
     deficiency or low vision may miss it.
  4. Be careful with motion as contrast; some users are sensitive to motion.
- **Origin:** Hedwig von Restorff (1906 to 1962), German psychiatrist and
  pediatrician, 1933 study: an isolated, distinctive item in a list was
  remembered better.
- **Further reading:** Psychology in Design, Part 1 (Andri Budzinskiy); The
  Psychology Principles Every UI/UX Designer Needs to Know (Thanasis
  Rigopoulos); Von Restorff Effect (Wikipedia); Superior pattern processing is
  the essence of the evolved human brain (Mark P. Mattson); Working Memory and
  Attention: A Conceptual Analysis and Review (Klaus Oberauer).
- **Framework5 decision:** This is the reason for our single accent. One accent
  color per page, and at most one accent-filled element per view (one
  `--primary` button or one `--accent` widget). The accent element must also
  differ by something other than color: an icon, size, position or weight.
  Status colors (success/danger) stay muted. No pulsing or attention-grabbing
  animation; under `prefers-reduced-motion` there is no motion at all.

### Selective Attention
- **Definition:** The process of focusing on a subset of stimuli in the
  environment, usually the ones tied to our goals.
- **Takeaways:**
  1. People filter out what seems irrelevant to stay on task. Guide attention,
     don't overwhelm or distract, and make relevant information and actions
     easy to find.
  2. Banner blindness: users ignore anything that looks like an ad, sits near
     ads, or sits where ads usually go. Don't style content like ads and don't
     mix content and ads in one section.
  3. Change blindness: big interface changes can go unnoticed when attention
     is elsewhere and cues are weak. Check for simultaneous changes that
     compete for attention.
- **Origins:** Mackworth (1950, vigilance of WWII radar operators); Cherry
  (1953, the "cocktail party" effect, dichotic listening); Broadbent (1958,
  Filter Theory, early-selection bottleneck); Treisman (1960, attenuation
  model); Deutsch and Deutsch (1963, late selection theory); Kahneman (1973,
  attention as a limited resource).
- **Further reading:** Change Blindness in UX: Definition (Raluca Budiu, NN/g);
  Banner Blindness Revisited (Kara Pernice, NN/g); How We Use Selective
  Attention to Filter Information and Focus (Kendra Cherry); Tunnel Vision and
  Selective Attention (Jakob Nielsen, NN/g).
- **Framework5 decision:** One focal point per view. Do not build promo-style
  banners (full-width colored strips, flashy cards) for important content;
  users skip them. When something changes state (saved, error, new item),
  announce it at the place the user is looking, change only one thing at a
  time, and use `aria-live` for screen readers. Toasts appear near the navbar
  where attention already is.

---

## 2. Cognition and memory

### Cognitive Load
- **Definition:** The amount of mental resources needed to understand and
  interact with an interface.
- **Takeaways:**
  1. When information exceeds the space we have to handle it, tasks get harder,
     details get missed, and we feel overwhelmed.
  2. Intrinsic load: the effort to carry goal-relevant information, absorb new
     information and keep track of goals.
  3. Extraneous load: mental work that uses resources without helping
     understanding, such as distracting or unnecessary design elements.
- **Origin:** John Sweller, late 1980s, cognitive load theory, building on
  George Miller. Key paper: "Cognitive Load Theory, Learning Difficulty, and
  Instructional Design" (1988).
- **Further reading:** What Is Cognitive Load? (Maddie Brown, NN/g); Ease
  Cognitive Overload in UX Design (Mailchimp); Minimize Cognitive Load to
  Maximize Usability (Kathryn Whitenton, NN/g); Design Principles for Reducing
  Cognitive Load (Jon Yablonski); Reducing Cognitive Overload for a Better User
  Experience (Danny Halarewich, Smashing).
- **Framework5 decision:** Cut extraneous load: no decorative gradients,
  textures, illustrations or ornaments inside working views. Glass is only for
  floating elements (navbar, header, modal), not for content cards. Every
  element in a view must serve that view's task.

### Chunking
- **Definition:** Breaking individual pieces of an information set down and
  grouping them into a meaningful whole.
- **Takeaways:**
  1. Chunking helps users scan, find content that matches their goals, and
     reach those goals faster.
  2. Visually distinct groups with clear hierarchy match how people evaluate
     and process digital content.
  3. Chunking shows relationships through distinct modules, separators and
     hierarchy.
- **Origin:** George A. Miller, 1956, "The Magical Number Seven, Plus or Minus
  Two".
- **Further reading:** How Chunking Helps Content Processing (Kate Moran,
  NN/g); Chunking (IxDF); Why Chunking Content is Important (Kate Moran, NN/g).
- **Framework5 decision:** Widgets are chunks: one idea per widget. Long
  numbers and codes are displayed in groups (card numbers in 4s, phone numbers
  3-3-4, large numbers with thousands separators, `.f5-num` tabular). Long
  forms are split into sections with headings.

### Miller's Law
- **Definition:** The average person can keep only 7 (plus or minus 2) items in
  working memory.
- **Takeaways:**
  1. Don't use the "magical number seven" to justify unnecessary design limits.
  2. Organize content into smaller chunks to help users process, understand and
     memorize it.
  3. Short-term memory capacity varies by person, prior knowledge and context.
- **Origin:** George Miller, 1956. The page also explains bits (information
  needed to choose between two equally likely options) and channel capacity.
- **Example:** Chunking, illustrated with the Apple TV remote.
- **Further reading:** Miller's Law, Chunking, and the Capacity of Working
  Memory (Khan Academy); Design Principles for Reducing Cognitive Load (Jon
  Yablonski); The Magical Mystery Four (Nelson Cowan); Miller's Law
  (Wikipedia).
- **Framework5 decision:** Use 7 as a warning sign, not a magic limit (the site
  is explicit about that). The navbar is capped at 5 to 7 items because users
  must remember icon meanings there (see Hick). Lists longer than about 7 get
  grouped or sectioned rather than cut.

### Working Memory
- **Definition:** A cognitive system that temporarily holds and manipulates the
  information needed to complete tasks.
- **Takeaways:**
  1. Working memory holds about 4 to 7 chunks, which fade after 20 to 30
     seconds. Show only necessary, relevant information.
  2. Recognition is easier than recall. Mark what has been seen already
     (visited links, breadcrumbs).
  3. Put the memory burden on the system: carry critical information across
     screens (for example comparison tables).
- **Origin:** Miller, Galanter and Pribram coined "working memory" in the
  1960s; Atkinson and Shiffrin (1968) used it for the "short-term store".
  Earlier: Hitzig and Ferrier (prefrontal ablation, 100+ years ago); Jacobsen
  and colleagues (1935 to 36, delayed response).
- **Further reading:** Working Memory and External Memory (Raluca Budiu,
  NN/g); Reducing Cognitive Overload for a Better User Experience (Danny
  Halarewich).
- **Framework5 decision:** Recognition over recall. This is the strongest
  argument for the navbar showing labels (on hover, focus, and for the current
  page): icon-only navigation forces recall. Always mark the current page
  (`aria-current`). Keep the page title visible (glass header). Summaries
  repeat what the user chose on earlier steps; never make users remember a
  value from another screen.

### Serial Position Effect
- **Definition:** Users best remember the first and last items in a series.
- **Takeaways:**
  1. Put the least important items in the middle of lists; middle items are
     remembered worst.
  2. Put key actions at the far left and right of elements like navigation.
- **Origin:** Hermann Ebbinghaus coined the term. Made of the primacy effect
  (early items) and the recency effect (late items).
- **Notable:** The page says Apple, Electronic Arts and Nike use it.
- **Further reading:** Serial Position Effect: How to Create Better User
  Interfaces (Euphemia Wong, IxDF); The Serial Position Effect: Why ABC and XYZ
  Stand Out (Abhishek Chakraborty); Psychology in Design, Part 1 (Andri
  Budzinskiy); Serial Position Effect (Wikipedia).
- **Framework5 decision:** In the navbar, Home goes first (left) and the most
  important other destination (or a create/account action) goes last (right).
  Less-used destinations go in the middle. In widgets, the key number goes
  first and the action goes last.

### Mental Model
- **Definition:** A compressed model based on what we think we know about a
  system and how it works.
- **Takeaways:**
  1. We form a working model of a system and apply it to similar new systems.
  2. Matching users' mental models lets them transfer knowledge without
     learning from scratch.
  3. Good experiences come from aligning the design with the user's model.
  4. Shrinking the gap between designer and user models is hard; use
     interviews, personas, journey maps and empathy maps.
- **Origin:** Kenneth Craik, *The Nature of Explanation*, 1943.
- **Example:** E-commerce conventions: product cards, carts, checkout flows.
- **Further reading:** Mental Models: An Interdisciplinary Synthesis of Theory
  and Methods; Mental Models in User Experience Design (NN/g); Familiar vs
  Novel (Laws of UX); Mental Models (The Decision Lab).
- **Framework5 decision:** Controls behave like their real-world and platform
  counterparts: switches look and move like switches, checkboxes are square
  with a check, radios are round, a modal has a close button in the top
  right and closes on Escape. Icons use their common meaning (home = house,
  settings = gear, search = magnifier).

### Cognitive Bias
- **Definition:** A systematic error of thinking or rationality in judgment
  that influences how we perceive the world and make decisions.
- **Takeaways:**
  1. We use mental shortcuts (heuristics) learned from experience to save
     effort. They speed up decisions but can bias us without our noticing.
  2. Knowing our biases does not remove them, but helps us notice them, which
     helps avoid flawed reasoning, unintended discrimination and costly
     mistakes.
  3. Confirmation bias makes us seek, interpret and remember information that
     confirms what we already believe.
- **Origin:** Amos Tversky and Daniel Kahneman, 1972.
- **Further reading:** Thinking, Fast and Slow (Kahneman); Design for Cognitive
  Bias (David Dylan Thomas); Cognitive Bias Index (Jon Yablonski); Decision
  Frames (Kathryn Whitenton, NN/g); Daniel Kahneman Explains the Machinery of
  Thought (Farnam Street); Cognitive Biases (IxDF); How Cognitive Biases
  Influence the Way You Think and Act (Kendra Cherry).
- **Framework5 decision:** Noted, mostly a process rule. Designers test with
  real content and real users rather than trusting their own taste
  (confirmation bias). We do not use biases against users: no dark patterns,
  no fake urgency, no pre-checked opt-ins, no destructive action styled to
  look safer than the safe one.

---

## 3. Decision-making

### Hick's Law
- **Definition:** The time to make a decision grows with the number and
  complexity of choices.
- **Takeaways:**
  1. Minimize choices when response time is critical.
  2. Break complex tasks into smaller steps to reduce cognitive load.
  3. Avoid overwhelming users by highlighting recommended options.
  4. Use progressive onboarding to reduce load for new users.
  5. Don't simplify to the point of abstraction.
- **Origin:** William Edmund Hick and Ray Hyman, 1952, number of stimuli vs.
  reaction time.
- **Examples:** Google home page (only one decision: what to type); Apple TV
  remote (complexity moved to the on-screen menus); Slack onboarding (features
  hidden at first, a bot teaches messaging).
- **Further reading:** UX Psychology: Google Search (Jon Yablonski); The Choice
  Overload Effect (Jennifer Clinehens); Hick's Law: Making the Choice Easier
  for Users (Mads Soegaard); Hick's Law: Quick Decision Making (Anton Nikolov);
  The Psychology Principles Every UI/UX Designer Needs to Know (Thanasis
  Rigopoulos); Hick's Law (Wikipedia).
- **Framework5 decision:** Navbar 3 to 5 items ideal, 7 maximum. Segmented
  controls and tabs 2 to 5 options. One recommended option is highlighted
  (the single accent). Takeaway 5 matters for our icon-only navbar: don't
  simplify to abstraction, so labels must appear on hover/focus and for the
  current page.

### Choice Overload (paradox of choice)
- **Definition:** People get overwhelmed when presented with a large number of
  options.
- **Takeaways:**
  1. Too many options hurt decision-making and how users feel about the whole
     experience.
  2. When comparison is needed (pricing tiers), let users compare side by side.
  3. Prioritize what is shown at any moment (featured product) and offer
     search and filtering.
- **Origin:** Alvin Toffler, *Future Shock*, 1970.
- **Further reading:** The Paradox of Choice (The Decision Lab); Choice
  Overload Impedes User Decision-Making (NN/g); Simplicity Wins over Abundance
  of Choice (NN/g).
- **Framework5 decision:** Pricing or plan pickers show at most 3 to 4
  options side by side with aligned rows, one marked recommended. Selects with
  more than about 10 options get search. Large collections get filters (chips)
  above the list.

---

## 4. Motor and interaction

### Fitts's Law
- **Definition:** The time to acquire a target is a function of the distance
  to and size of the target.
- **Takeaways:**
  1. Touch targets should be large enough for users to select them accurately.
  2. Touch targets should have ample spacing between them.
  3. Touch targets should be placed where they can be easily acquired.
- **Origin:** Paul Fitts, 1954, studying the human motor system. Fast moves to
  small targets cause more errors.
- **Notable:** Keep the distance between the user's task area and its related
  button short.
- **Further reading:** Fitts's Law and Its Applications in UX (NN/g); Fitts'
  Law in the Touch Era (Smashing); Fitts's Law: The Importance of Size and
  Distance in UI Design (IxDF); Fitts's Law (Wikipedia); Design for Fingers,
  Touch, and People (UX Matters); The information capacity of the human motor
  system in controlling the amplitude of movement (Fitts, 1954).
- **Framework5 decision:** Minimum hit area 44x44px for every interactive
  element (navbar items 48px). At least 8px between adjacent targets. Primary
  actions sit where the hand already is: the bottom of forms, sheets and
  modals, and the end of a widget. The bottom floating navbar suits touch (thumb
  zone). On desktop, the navbar is far from top-of-page content, which is a
  cost, so page-specific actions stay inside the content, near what they act
  on, not in the navbar.

### Doherty Threshold
- **Definition:** Productivity soars when a computer and its users interact at
  a pace (under 400ms) that ensures neither has to wait on the other.
- **Takeaways:**
  1. Give system feedback within 400ms to keep attention and productivity.
  2. Use perceived performance to make waits feel shorter.
  3. Animation can engage people while loading or processing happens.
  4. Progress bars make waits tolerable, even if they aren't accurate.
  5. A purposeful delay can increase perceived value and trust, even when the
     process is much faster.
- **Origin:** Walter J. Doherty and Ahrvind J. Thadani, *IBM Systems Journal*,
  1982. Replaced the earlier 2-second standard with 400ms.
- **Further reading:** The Economic Value of Rapid Response Time (Jim Elliott);
  This 70s UX gem still applies today (Michael Gugel); The Economic Value of
  Rapid Response Time (Dave Rupert); The importance of percent-done progress
  indicators (Brad A. Myers).
- **Framework5 decision:** All motion tokens are under 400ms (120 / 200 /
  320ms). Hover and press feedback uses the fast token. Waits longer than about
  400ms show a skeleton or spinner; waits longer than a few seconds show a
  progress bar. Purposeful delay (takeaway 5) is allowed only for a
  confirmation moment, never to slow down normal work.

---

## 5. Experience and motivation

### Flow
- **Definition:** The mental state of being fully immersed in an activity, with
  energized focus, full involvement and enjoyment.
- **Takeaways:**
  1. Flow happens when task difficulty matches skill: intense focus on the
     present and a sense of control.
  2. Too hard causes frustration; too easy causes boredom. Balance them.
  3. Give feedback so people know what was done and what was achieved.
  4. Remove unnecessary friction and make content and features discoverable.
- **Origin:** Mihály Csíkszentmihályi, 1975. Widely used, including in
  occupational therapy.
- **Further reading:** The 3 design principles for creating flow (Rahul Vohra,
  Superhuman); Designing for Flow (Jim Ramsey, A List Apart); 7 Steps to
  Achieving Flow in UX Design (Elaine Tran); Beyond Task Completion: Flow in
  Design (Dana Chisnell).
- **Framework5 decision:** Every action gives visible feedback (state change,
  toast, inline check). No blocking modals for things that can be inline. Full
  keyboard support so expert users keep flow.

### Goal-Gradient Effect
- **Definition:** The tendency to approach a goal increases with proximity to
  the goal.
- **Takeaways:**
  1. The closer users are to completing a task, the faster they work toward it.
  2. Artificial progress toward a goal helps keep users motivated.
  3. Give a clear indication of progress to motivate completion.
- **Origin:** Clark Hull, 1932 (hypothesis) and 1934 (rats ran faster near the
  food). Mostly studied in animals; relevant to reward programs.
- **Further reading:** How Uber uses psychology to perfect their customer
  experience (Jennifer Clinehens); Moving the Finish Line (Farnam Street);
  Designing for motivation with the goal-gradient effect (Ian Batterbee); The
  Goal-Gradient Hypothesis Resurrected (Kivetz, Urminsky, Zheng); The
  importance of percent-done progress indicators (Brad A. Myers).
- **Framework5 decision:** Flows of 3 or more steps show a progress bar or
  "Step 2 of 4". Count already-done work as progress (e.g. account created =
  step 1 done), which is the honest version of "artificial progress".

### Zeigarnik Effect
- **Definition:** People remember uncompleted or interrupted tasks better than
  completed ones.
- **Takeaways:**
  1. Use clear signs that more content is available to invite discovery.
  2. Artificial progress toward a goal helps keep users motivated.
  3. Clear progress indicators motivate completion.
- **Origin:** Bluma Zeigarnik (1900 to 1988), Soviet psychologist, 1920s.
  Member of Vygotsky's circle; Lewin Memorial Award 1983.
- **Further reading:** How to Use the Zeigarnik Effect in UX (NN/g); Endowed
  progress effect: Give your users a head start (UX Collective); Moving the
  Finish Line (Farnam Street); The Zeigarnik Effect: Why it is so hard to
  leave things incomplete; Zeigarnik Effect (Coglode, Wikipedia).
- **Framework5 decision:** Show incomplete things as incomplete: profile
  completion bars, "3 of 5 done" checklists, drafts labelled as drafts. Content
  that continues past an edge (horizontal scroller, truncated list) shows a
  visible cue (partial card, "Show all" link).

### Peak-End Rule
- **Definition:** People judge an experience mostly by how they felt at its
  peak and at its end, not by the average of every moment.
- **Takeaways:**
  1. Pay close attention to the most intense points and the final moments of
     the user journey.
  2. Find the moments when the product is most helpful, valuable or
     entertaining and design to delight there.
  3. People recall negative experiences more vividly than positive ones.
- **Origin:** Kahneman, Fredrickson, Schreiber and Redelmeier, 1993, "When More
  Pain Is Preferred to Less: Adding a Better End".
- **Examples:** Mailchimp adds illustration, light animation and humor at
  stressful moments (sending a first campaign). Uber reduced cancellations by
  managing how waiting feels.
- **Further reading:** Peak-End Rule (Jon Yablonski); How Uber uses psychology
  (Jennifer Clinehens); The Peak-End Rule: How Impressions Become Memories
  (Lexie Kane, NN/g); What is Peak-End Theory? (Positive Psychology); How do
  our memories differ from our experiences? (The Decision Lab); Peak-End Rule
  (Wikipedia); When More Pain Is Preferred to Less (Kahneman et al.);
  Evaluations of pleasurable experiences: The peak-end rule (Do, Rupert and
  Wolford).
- **Framework5 decision:** Design the ending: success states get an accent icon
  circle, a clear headline and a next step. Error states (the negative peak)
  are calm, specific and offer a fix; never a dead end. Empty states suggest
  the first action.

### Parkinson's Law
- **Definition:** Any task will inflate until all of the available time is
  spent.
- **Takeaways:**
  1. Limit the time a task takes to what users expect it to take.
  2. Finishing faster than expected improves the experience.
  3. Use autofill for critical information in forms so purchases and bookings
     finish quickly.
- **Origin:** Cyril Northcote Parkinson, essay in *The Economist*, 1955; book
  *Parkinson's Law: The Pursuit of Progress*, 1958. Based on the British Civil
  Service.
- **Further reading:** Parkinson's Law (Wikipedia).
- **Framework5 decision:** Inputs use correct `autocomplete`, `type` and
  `inputmode` attributes so browsers can autofill. Ask only for fields that are
  needed. Defaults are prefilled.

### Paradox of the Active User
- **Definition:** Users never read manuals; they start using the software
  immediately.
- **Takeaways:**
  1. Users are motivated to finish their immediate task, so they don't read
     documentation first.
  2. This persists even though learning the system would save time later.
  3. Make guidance available throughout the product, in context, so it helps
     whichever path new users take (tooltips are one example).
- **Origin:** Mary Beth Rosson and John Carroll, 1987, in *Interfacing
  Thought*.
- **Further reading:** Onboarding for Active Users (Jon Yablonski); Paradox of
  the Active User (NN/g); two ResearchGate PDFs on the topic.
- **Framework5 decision:** No onboarding walls or tours before use. Help lives
  in place: `.f5-hint` under inputs, tooltips on icon buttons, the navbar label
  on hover. Every icon-only control has a tooltip and an accessible name.

---

## 6. Principles

### Jakob's Law
- **Definition:** Users spend most of their time on other sites, so they prefer
  your site to work the same way as the sites they already know.
- **Takeaways:**
  1. Users transfer expectations from familiar products to similar ones.
  2. Using existing mental models lets users focus on their tasks, not on
     learning new models.
  3. When making changes, let users keep using the familiar version for a
     limited time to reduce friction.
- **Origin:** Jakob Nielsen, co-founder (with Don Norman) of Nielsen Norman
  Group.
- **Examples:** Form controls (toggles, radios, buttons) borrowed from physical
  controls. YouTube's 2017 Material Design redesign let desktop users preview
  it, give feedback and switch back.
- **Further reading:** Jakob's Law of Internet User Experience (NN/g video);
  The Power Law of Learning: Consistency vs. Innovation in User Interfaces
  (NN/g); Familiar vs Novel (Jon Yablonski); Top 10 Mistakes in Web Design
  (NN/g); End of Web Design (NN/g).
- **Framework5 decision:** Use conventional patterns everywhere except where the
  brief deliberately differs. The known deviation is the bottom, icon-only,
  floating navbar on desktop (common on mobile, unusual on desktop). Mitigate:
  standard recognizable icons; label appears on hover and keyboard focus; the
  current page is visibly marked and its label can show; every item has an
  accessible name; the bar is always visible (never hidden on scroll); logo or
  page title still sits top-left in the optional header, where users expect it.

### Occam's Razor
- **Definition:** Among competing hypotheses that predict equally well, the one
  with the fewest assumptions should be selected.
- **Takeaways:**
  1. The best way to reduce complexity is to avoid it in the first place.
  2. Analyze each element and remove as many as possible without hurting
     overall function.
  3. Consider it done only when nothing else can be removed.
- **Origin:** William of Ockham (c. 1287 to 1347), English Franciscan friar.
  "Lex parsimoniae", the law of parsimony.
- **Further reading:** How to Use Occam's Razor Without Getting Cut (Farnam
  Street); Designing with Occam's Razor (Jon Yablonski); Occam's Razor: The
  Simplest Solution is Always the Best (IxDF); Complexity Bias (Farnam Street);
  Occam's Razor: A Great Principle for Designers (Web Designer Depot).
- **Framework5 decision:** Small framework: few variants, few tokens, no
  component that duplicates another. Mockup review ends with a removal pass:
  delete anything whose removal does not hurt the task.

### Pareto Principle
- **Definition:** For many events, roughly 80% of the effects come from 20% of
  the causes.
- **Takeaways:**
  1. Inputs and outputs are often not evenly distributed.
  2. A large group may contain only a few members who contribute most of the
     result.
  3. Focus most effort on areas that bring the largest benefit to most users.
- **Origin:** Vilfredo Pareto, economist, noted that about 80% of Italy's land
  was owned by 20% of the population.
- **Further reading:** Good UX is not just about minimizing clicks (Avi
  Siegel); Prioritize Quantitative Data with the Pareto Principle (Evan
  Sunwall, NN/g); The 80/20 Rule in User Experience (Arin Bhowmick); Applying
  the Pareto Principle to the User Experience (Jeff Sauro); The Pareto
  Principle and Your User Experience Work (IxDF); Pareto Principle
  (Wikipedia).
- **Framework5 decision:** Polish the few components used most (button,
  widget, input, navbar) first and best. In a page, the most-used 20% of
  features get the prominent positions; the rest go one level deeper.

### Postel's Law (Robustness Principle)
- **Definition:** Be liberal in what you accept, and conservative in what you
  send.
- **Takeaways:**
  1. Be empathetic, flexible and tolerant toward the actions and input users
     give.
  2. Anticipate any input, access method and capability while providing a
     reliable, accessible interface.
  3. The more we anticipate in design, the more resilient the design is.
  4. Accept variable input, translate it to what the system needs, define
     clear input boundaries and give clear feedback.
- **Origin:** Jon Postel, early Internet pioneer, robustness principle in the
  TCP specification (RFC 761, 1980).
- **Further reading:** Design Systems and Postel's Law (Mark Boulton);
  Robustness and Least Power (Adactio); Your Website has Two Faces (A List
  Apart); Design with Difficult Data (Steven Garrity); Robustness Principle
  (Wikipedia).
- **Framework5 decision:** Forgiving inputs: trim whitespace, accept any case,
  accept spaces and dashes in phone and card numbers, accept several date
  formats. Show limits up front (hint text, character counter). Components
  survive difficult data: long names truncate with ellipsis or wrap, empty
  values show a dash, huge numbers fit. Works with mouse, touch, keyboard,
  screen reader, zoom to 200% and no JavaScript.

### Tesler's Law (Law of Conservation of Complexity)
- **Definition:** For any system there is a certain amount of complexity that
  cannot be reduced.
- **Takeaways:**
  1. All processes have a core of complexity that can't be designed away; the
     system or the user must carry it.
  2. Designers and developers should take as much of that load as possible
     off users.
  3. Don't design for an idealized, rational user.
  4. Offer in-context guidance (such as tooltips) so new users are helped
     whichever path they take.
- **Origin:** Larry Tesler, Xerox PARC, mid-1980s; interview in Dan Saffer's
  *Designing for Interaction*. Bruce Tognazzini's counterpoint: when apps get
  simpler, users take on more complex tasks.
- **Notable:** An engineer spending an extra week to save millions of users a
  minute each is worth it.
- **Further reading:** Tesler's Law (Jon Yablonski); Tesler's Law: Shift
  Complexity to Simplify UX (Lola Famulegun, NN/g); Why Life Can't Be Simpler
  (Farnam Street); 8 Design Guidelines for Complex Applications (Kate Kaplan,
  NN/g); Explaining the Law of Conservation of Complexity (Michael Calleia);
  Controls are Choices (Dan Saffer); Simplicity is Overrated (Gabriel
  Colombo); Nobody Wants To Use Your Product (Goran Peuc); Law of Conservation
  of Complexity (Wikipedia).
- **Framework5 decision:** The framework absorbs complexity so page authors
  don't: concentric radii are computed by CSS (`--f5-inner-r`), not by hand;
  focus rings, reduced motion and hit areas are built in. In products, the
  system does the work (smart defaults, autofill, formatting), not the user.

---

## Page fetch log

All 30 law pages and the home page loaded on the first try via WebFetch on
2026-12-11. None failed.
