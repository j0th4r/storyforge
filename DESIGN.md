---
name: StoryForge
description: A bedtime storybook that a child writes as they read it.
colors:
  sparkle-gold: "#fbbf24"
  sparkle-gold-light: "#fcd34d"
  midnight-ink: "#1e1b4b"
  daydream-blue: "#eef4ff"
  storybook-indigo: "#4338ca"
  indigo-deep: "#312e81"
  indigo-edge: "#c7d2fe"
  indigo-wash: "#eef2ff"
  indigo-tint: "#e0e7ff"
  page-white: "#ffffff"
  paper: "#fdf6e7"
  paper-deep: "#f4e8cf"
  paper-edge: "#ecdec2"
  story-ink: "#3f3527"
  story-sepia: "#8a6d45"
  story-rule: "#e2d3b4"
  reading-ink: "#1e293b"
  quiet-slate: "#475569"
  meta-slate: "#64748b"
  sky-mat: "#f0f9ff"
  sky-badge: "#e0f2fe"
  sky-badge-ink: "#0369a1"
  ending-mint: "#d1fae5"
  ending-mint-ink: "#047857"
  highlight-amber: "#fef3c7"
  highlight-amber-ink: "#b45309"
  caution-amber: "#fffbeb"
  caution-amber-ink: "#78350f"
  undo-rose: "#e11d48"
  undo-rose-wash: "#fff1f2"
  undo-rose-edge: "#fecdd3"
typography:
  display:
    fontFamily: "Baloo 2, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "normal"
  headline:
    fontFamily: "Baloo 2, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
  title:
    fontFamily: "Baloo 2, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "normal"
  body:
    fontFamily: "Nunito, Arial, Helvetica, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 2.25rem
    letterSpacing: "normal"
  story:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 2.25rem
    letterSpacing: "normal"
  story-title:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "normal"
  raised-initial:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 0.78
    letterSpacing: "normal"
  label:
    fontFamily: "Baloo 2, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.25rem
    letterSpacing: "normal"
rounded:
  md: "6px"
  lg: "8px"
  xl3: "24px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  xl2: "24px"
  xl3: "36px"
components:
  button-primary:
    backgroundColor: "{colors.sparkle-gold}"
    textColor: "{colors.midnight-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.sparkle-gold-light}"
    textColor: "{colors.midnight-ink}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.storybook-indigo}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "12px 24px"
  button-secondary-hover:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.storybook-indigo}"
  button-recover:
    backgroundColor: "{colors.storybook-indigo}"
    textColor: "{colors.page-white}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "12px 24px"
  button-undo:
    backgroundColor: "{colors.undo-rose}"
    textColor: "{colors.page-white}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
  choice-card:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.indigo-deep}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  choice-card-hover:
    backgroundColor: "{colors.page-white}"
    textColor: "{colors.indigo-deep}"
  input-answer:
    backgroundColor: "{colors.indigo-wash}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  book:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.lg}"
  book-page:
    backgroundColor: "transparent"
    textColor: "{colors.story-ink}"
    typography: "{typography.story}"
    padding: "24px"
  badge-ending:
    backgroundColor: "{colors.ending-mint}"
    textColor: "{colors.ending-mint-ink}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  badge-in-progress:
    backgroundColor: "{colors.sky-badge}"
    textColor: "{colors.sky-badge-ink}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
---

# Design System: StoryForge

## Overview

**Creative North Star: "The Bedtime Storybook"**

StoryForge looks like a picture book that happens to be running in a browser. The app around the story is indigo on a pale blue canvas; the story itself is an open book — one sheet of cream paper folded down the middle, the scene read before on the left page and the scene being read on the right, set in a warm serif at read-aloud size. The book sits on the same pale blue canvas as the rest of the app; its own page shadows and edges are what keep it from reading as pasted on. The child is reading a book, and the interface's job is to hand them the next page.

The personality is warm, round, and slightly toy-like without tipping into chaos. Baloo 2 gives every heading a soft bounce; Nunito keeps app copy calm and legible for a five-year-old; Lora speaks the story itself on paper. Gold is the only voice that says "act": buttons, the progress bar, the highlight on the child's own words. Everything structural is indigo, so gold never has to compete. Motion is playful on purpose, including an overshoot easing curve, but it is always short, always in service of "something just arrived", and it fully collapses under `prefers-reduced-motion`.

Density is deliberately low. Whitespace does the calming, generous tap targets do the accommodating for small hands, and the branching machinery (paths, endings, deletions) is compressed into a single quiet sidebar so it never crowds the story. When something goes wrong, the system stays in character: soft rose panels with a gentle retry, never a red technical error.

**Key Characteristics:**
- The story is a cream-paper spread with a gutter, never a stack of white cards
- Gold is the only accent that means "act"; indigo carries all structure
- Rounded everything: 8px pages, fully-rounded pill buttons
- Read-aloud typographic scale, sized for an emerging reader
- Playful overshoot motion, tightly rationed, always reduced-motion safe
- Errors and limits stay warm; no red, no technical language

## Colors

A cool indigo-blue world lit by a single warm gold, with a small set of semantic tints for status.

### Primary
- **Sparkle Gold** (`#fbbf24`): the only "do this" color. Primary buttons, the questionnaire progress fill, the active dot, the current-scene marker in Story Paths, and the input focus ring. It lightens to **Sparkle Gold Light** (`#fcd34d`) on hover.
- **Highlight Amber** (`#fef3c7` on `#b45309` ink): the wash behind the child's own words where they appear verbatim in generated prose. This is the app's single most important piece of feedback, and it deliberately shares the gold family so authorship reads as reward.

### Secondary
- **Storybook Indigo** (`#4338ca`): interactive structure. Link text, secondary button labels, sidebar controls, and the focus outline on every focusable element. **Indigo Deep** (`#312e81`) carries choice-card labels where the type sits on white.
- **Midnight Ink** (`#1e1b4b`): all display headings, and the text that sits on gold. Never used for long-form prose.

### Tertiary
- **Sky Mat** (`#f0f9ff`): the tinted mat behind every scene illustration, separating artwork from prose inside one card.
- **Sky Badge** (`#e0f2fe` on `#0369a1`) marks a story still in progress; **Ending Mint** (`#d1fae5` on `#047857`) marks a path that reached an ending. Together they are the library's and the map's only status vocabulary.
- **Caution Amber** (`#fffbeb` on `#78350f`) carries limit and save-warning notices; **Undo Rose** (`#e11d48`, wash `#fff1f2`, edge `#fecdd3`) carries deletion, confirmation, and retry panels.

### Neutral
- **Daydream Blue** (`#eef4ff`): the page canvas the whole app sits on. Never a card background.
- **Page White** (`#ffffff`): every card, form, and panel outside the book. White means "content lives here".
- **Paper** (`#fdf6e7`): the book's paper, and the book's alone. **Paper Deep** (`#f4e8cf`) and **Paper Edge** (`#ecdec2`) are the two stacked page edges beneath it. The story reader sits on Daydream Blue like every other page; the book's own edges and shadows keep it from reading as pasted on.
- **Story Ink** (`#3f3527`): story prose on paper, at 18-20px on a 36-40px line, and the raised initial. **Story Sepia** (`#8a6d45`) carries everything on the reading page that is not the story — the scene label, the decision that led here, "The End", the page count, and "A story starring {name}" above the book. **Story Rule** (`#e2d3b4`) is the hairline that separates them, and the offset shadow behind the raised initial.
- **Reading Ink** (`#1e293b`): long-form prose outside the book.
- **Quiet Slate** (`#475569`) for supporting body copy; **Meta Slate** (`#64748b`) for timestamps, counts, and question position.
- **Indigo Edge** (`#c7d2fe`) for the 2px borders that outline choices and inputs; **Indigo Wash** (`#eef2ff`) for input fills; **Indigo Tint** (`#e0e7ff`) for Sparkle's speech bubble and inline pending states.

### Named Rules
**The One Gold Rule.** Gold appears on at most one primary action per view, plus the child's highlighted words. If two gold buttons are on screen at once, one of them is wrong. The one sanctioned exception is the moment a path can no longer continue: "Finish this adventure" *becomes* the gold button because it is then the only forward action.

**The White Page Rule.** Content sits on white; the canvas stays Daydream Blue. A card that adopts a tinted background is signalling status (mint, sky, rose, amber), never decoration. The book is the one sanctioned exception and takes the cream paper family instead — because it is not a card, it is paper.

**The No Red Rule.** Failure never uses a true red. Rose is the strongest register available, and it is paired with a friendly retry, because a child is the reader.

## Typography

**Display Font:** Baloo 2 (`--font-baloo`, fallback system sans)
**Body Font:** Nunito (`--font-nunito`, fallback Arial, Helvetica, sans-serif)
**Story Font:** Lora (`--font-lora`, fallback Georgia, serif)

**Character:** Baloo 2 is round, heavy, and slightly bouncy, which is what makes headings feel like a children's book cover rather than a dashboard. Nunito is its calm sibling: humanist, open-countered, and comfortable at the long line lengths app copy needs. Lora is the third voice and is confined to the book: a warm brushed-curve serif with a large x-height, which is what makes the pages read as printed rather than rendered. All three are warm at every size and never sharp.

### Hierarchy
- **Display** (Baloo 2, 700, 2.25rem rising to 3.75rem at `sm`, tight leading): the home hero and the generated story title. One per page.
- **Headline** (Baloo 2, 700, 1.875rem): recovery, error, and limit screen headings, always centered with Sparkle above them.
- **Title** (Baloo 2, 700, 1.5rem): "What happens next?", "Story Paths", the questionnaire category name, and the loading message. This is the workhorse heading.
- **Body** (Nunito, 400, 1.125rem rising to 1.25rem at `sm`, 2.25rem line height): supporting copy outside the book.
- **Story** (Lora, 400, 1.125rem rising to 1.25rem at `sm`, 2.25rem rising to 2.5rem line height): story prose on the page. The 36px line height is the single most important typographic value in the system; it is what makes a paragraph approachable to a new reader.
- **Story Title** (Lora, 600, 1.5rem rising to 1.875rem at `sm`): the adventure's title on the book's title page. Set in the story's own voice, because it is printed on the paper rather than said by the app.
- **Raised Initial** (Lora, 600, 3.75rem on a 0.78 line, Story Ink, inline-block on the baseline over a 2px Story Rule offset shadow): the first letter of the opening scene, and nowhere else in the app. It stays in the paper palette because gold means "act" and an initial is not a control, and it is raised rather than floated so that it stays inside the amber highlight when the story opens on the child's own name.
- **Label** (Baloo 2 or Nunito, 700, 0.875rem, uppercase where used as an eyebrow): scene map labels, category eyebrows, status badges, "Your map". Bold is the default weight for anything interactive.

### Named Rules
**The Read-Aloud Rule.** Story prose never drops below 1.125rem or tightens below a 2.25rem line height, at any breakpoint. Reading comfort outranks fitting more on screen.

**The Bold-By-Default Rule.** Every interactive label is `font-bold` or heavier. Regular weight signals "this is prose or metadata, not a control".

**The Three Voices Rule.** Baloo 2 speaks for the app, Nunito speaks its supporting copy, and Lora speaks the story on the page. Never set story prose in Baloo 2 or Nunito, and never let Lora out of the book.

## Layout

A single centered column, widened only where the branching map needs a shelf.

- **Containers**: `max-w-xl` (36rem) for the questionnaire, `max-w-5xl` (64rem) for the home page, `max-w-6xl` (72rem) for the story reader, `max-w-lg` (32rem) for recovery and error screens. Horizontal padding is 16px, rising to 24px at `sm`.
- **Story reader grid**: one column on mobile and tablet; at `lg` it becomes `minmax(0,1fr) 20rem` with the reading column first and the Story Paths shelf on the right. The shelf is `order-first` in source so a mobile reader meets the map before the story, and it becomes `sticky top-6` once it has its own column.
- **Rhythm**: the two pages of a spread are flush against each other — they are one sheet, and the gutter shading does the separating — and the page turn controls sit 20px below the book. Within a page, the prose block is 24-36px of padding. Section spacing on the home page and choice block moves in 16/20/32/36px steps.
- **Breakpoints**: `sm` 640px (typography step-up, two-column grids, Sparkle appears beside the questionnaire) and `lg` 1024px (map gains its own sticky column and stops being a disclosure toggle).
- **Density**: low, and intentionally so. Choice cards go two-up at `sm` and never denser. Tap targets stay at 44px or larger.

### Named Rules
**The One Sequence Story Rule.** The reading surface is a book: a two-page spread holding two consecutive scenes of one path, the scene read before on the left and the scene being read on the right. Branching is expressed in the map, never by putting two branches in front of the child at once.

**The Map Is A Shelf Rule.** Story Paths is a compact reference panel with 6px radii and small type. It never competes with the story for visual weight, and it collapses behind a "Show paths" toggle below `lg`.

## Elevation & Depth

Hybrid. Cards carry a resting shadow because they are meant to read as pages of paper laid on the canvas, and shadow additionally *grows* to signal interactivity. Depth is soft and diffuse throughout; there are no hard edges or high-contrast drops.

Alongside shadow, two other depth devices are in play: 2px indigo borders outline anything the child can act on, and tinted fills (sky, mint, rose, amber) recess status regions into the page rather than lifting them.

### Shadow Vocabulary
- **Resting page** (`shadow-md`): choice cards, library rows, the Story Paths panel. The default for anything that is a "card". The book itself is the exception and carries its own layered paper shadow (see The Book).
- **Focused form** (`shadow-lg`): the questionnaire card and the primary CTA. The one surface the child is actively working in sits higher than the rest.
- **Lifted hover** (`shadow-xl` plus `-translate-y-1` to `-translate-y-1.5`): category cards and primary buttons on hover. The lift is the affordance.
- **Tinted glow** (`shadow-lg` with a gold or indigo alpha, e.g. `hover:shadow-amber-400/50`): reserved for the two home-page hero CTAs. Not used elsewhere.
- **Recessed track** (`shadow-inner`): the questionnaire progress track only, so the gold fill reads as sitting inside a channel.
- **Focus ring** (`0 0 0 4px rgba(251,191,36,0.2)` plus a gold border): the input focus treatment across the questionnaire, custom choice, and rename field.

### Named Rules
**The Paper Rule.** Shadows are always soft, always downward, always low-contrast. A shadow's job is to say "this is a sheet of paper", never "this is dramatic". The book's stacked page edges are the one place a shadow is allowed to be a nearly-solid band rather than a diffuse blur — it is drawing paper, not depth — and even there it stays soft-edged and within the paper palette.

**The Lift-On-Hover Rule.** Interactive surfaces gain both translation and shadow on hover, and return to exactly their resting state on `active`. A hover that only changes color is under-built for this audience.

## Shapes

Round, uniformly, at three scales. **8px** (`rounded-lg`) is the page radius: the book, forms, choice cards, inputs, status panels. **6px** (`rounded-md`) is the compact radius, used only inside the Story Paths shelf and on small inline controls. **24px** (`rounded-3xl`) is the showcase radius, used for the home-page hero image and category cards. Everything that is a button, badge, or pill is fully rounded.

Borders are `2px` and indigo (`#c7d2fe`) on anything actionable, `1px` for internal dividers and hairlines, and `border-transparent` on Story Paths rows so a border can appear on hover without shifting layout. There is no border on the book; a 1px inset warm hairline and its layered shadow separate it from the canvas.

The one non-rectilinear form in the system is the four-point sparkle star (`clip-path` polygon), which twinkles around the home-page CTAs on hover, plus the CSS triangle tail on Sparkle's speech bubble.

### Named Rules
**The No Sharp Corners Rule.** Nothing in this app has a 0px corner. If a new surface needs a radius, it takes 8px unless it lives inside the map (6px) or is a button (full).

**The 2px Border Rule.** Actionable outlines are 2px, not 1px. At a child's viewing distance and on a shared tablet, 1px disappears.

## Components

### Buttons
- **Shape:** fully rounded pills (`9999px`) at every size.
- **Primary:** Sparkle Gold fill, Midnight Ink label, bold, `shadow-md` to `shadow-lg`, 24-32px horizontal padding and 12px vertical. Hover lightens to `#fcd34d`, lifts `-translate-y-0.5`, and deepens the shadow; `active` returns to `translate-y-0` and scales to `0.95`.
- **Secondary / Ghost:** transparent fill, 2px Indigo Edge border, Storybook Indigo bold label. Hover darkens the border to `#818cf8` and fills white.
- **Recover:** solid Storybook Indigo with white label. Used exclusively for the retry action inside a rose error panel, so retry never competes with gold elsewhere on the page.
- **Undo:** solid Undo Rose with white label for destructive confirmation, paired with a rose-bordered Cancel.
- **Quiet:** no border, Meta Slate label, hover fills `slate-100`. The questionnaire "Back" control only.
- **Focus / Disabled:** every button carries `focus-visible:outline-2 outline-offset-2 outline-indigo-700`. Disabled drops to 40-50% opacity and `cursor-not-allowed`; it never hides.

### Chips
- **Style:** fully rounded, 12px horizontal padding, 0.75rem bold uppercase, tinted fill with matching darker ink.
- **State:** Ending Mint for "The End" and "Has an ending"; Sky Badge for "In progress" and the scene count. Chips are read-only status, never controls.

### Cards / Containers
- **Corner Style:** 8px (24px for home-page showcase cards).
- **Background:** Page White. Status panels swap in a tint and gain a matching 2px border.
- **Shadow Strategy:** `shadow-md` at rest; see Elevation.
- **Border:** none on scene cards; 2px `indigo-100`/`indigo-200` on the map panel, library rows, and choice cards.
- **Internal Padding:** 20px rising to 28px on illustration mats, 24px rising to 36px on prose blocks, 16-20px in the map shelf.

### Inputs / Fields
- **Style:** Indigo Wash fill (`#eef2ff`), 2px Indigo Edge border, 8px radius, 16px/12px padding, Midnight Ink text at 1.125rem.
- **Focus:** border shifts to Sparkle Gold and a 4px `rgba(251,191,36,0.2)` glow appears; the questionnaire answer field additionally scales `1.01`. This gold focus treatment is the one place gold appears on a non-button.
- **Custom choice:** a 2-row `resize-none` textarea inside a bordered white form, with a live "N characters left" counter that turns Undo Rose when negative.
- **Disabled:** 60% opacity, border unchanged.

### Navigation
- **Style:** sticky top bar, `bg-white/80` with `backdrop-blur`, 1px `indigo-100` bottom border, dropping in on load via `sf-drop-in`.
- **Brand:** Sparkle's 36px mascot beside "StoryForge" in Baloo 2 at 1.5rem; the mascot wiggles and scales `1.1` on group hover.
- **Links:** bold Storybook Indigo, hover lightens to `indigo-600`, hidden below `sm` where only the brand and the gold "Start a story" pill remain.

### The Book (signature)
The system's defining component. One 8px Paper sheet, not two cards: a two-column grid with no gap between the pages, so the gutter can be a shading of the paper itself. The gutter is a horizontal gradient darkening to `rgba(92,66,30,0.26)` at the centre line and fading out 3.5rem either side; the outer edges are softened by inset shadows and lit by a white radial sheen from above; two barely-blurred offset shadows in Paper Deep and Paper Edge are the pages not yet reached, over a soft warm drop shadow. The whole book sits on Daydream Blue, same as the rest of the app.

Each page is padded 24px rising to 36px and carries, in order: the decision that led here as centered Story Sepia serif italic behind a `❧`; the scene's map label as an uppercase Baloo 2 eyebrow with `0.18em` tracking between two Story Rule hairlines; the prose; and, on an ending, a centered `❦` above "The End" in serif italic. Prose is Story Ink Lora at 1.125-1.25rem on a 36-40px line, with the child's verbatim answers wrapped in `<mark>` elements at `amber-200/80` on `amber-900` — deepened from the Highlight Amber wash so it still reads as a highlight against cream. The opening scene's first letter is the Raised Initial; it is split out in the markup rather than left to `::first-letter`, because that letter is usually the child's own name and has to be able to grow inside the amber highlight. A page takes `tabIndex={-1}`, receives focus when the displayed spread changes, and scrolls into view with `scroll-mt-24`.

The first spread has no scene before it, so its left page is a **title page**: a Baloo 2 "A STORYBOOK" eyebrow at `0.3em` tracking, a short Story Rule, the adventure's title in Story Title, "starring {name}" in serif italic, and a `❦`. Page turn controls sit 20px below the book as Story Rule-bordered pills with Story Sepia labels, with the page count in bold Story Sepia between them. They are not the book, so they keep the app's own voice rather than Lora.

### Story Paths (signature)
A compact recursive tree in a bordered white panel. Rows are 6px-radius buttons with a transparent border, an aria-hidden role word ("Start" / "Path" / "End"), a bold map label, and the incoming decision in 0.75rem indigo beneath. The current row switches to a gold border on `amber-50` and appends an uppercase "Here". Indentation is reserved for decisions, not for elapsed time: a scene with a single continuation keeps its child flush with itself, and only a fork steps its children in behind a 2px `indigo-100` left rule — capped at three levels, because the map column is a fixed 20rem and the limits allow eleven stacked forks. Each non-root row carries a small rose `×` affordance in a 44px target that opens an inline `alertdialog` rather than a modal. On `lg` the panel scrolls internally rather than growing past the viewport, since it is sticky.

### Pending Scene (signature)
The inline generation state, shaped exactly like a scene card so the story's rhythm is unbroken: an indigo-tinted header naming the chosen path, then floating Sparkle beside "Sparkle is writing the next scene..." over three staggered bouncing dots in gold, sky, and rose, with a Cancel pill on the right. `aria-live="polite"` and `aria-busy="true"`.

### Sparkle Coach (signature)
Sparkle's 72px mascot, gently floating, beside an Indigo Tint speech bubble with a CSS triangle tail, cycling an encouraging line per question via `sf-pop-in`. The mascot is hidden below `sm`; the bubble persists.

## Do's and Don'ts

### Do:
- **Do** put every new surface outside the book on Page White over the Daydream Blue canvas, at an 8px radius.
- **Do** reserve Sparkle Gold for the single primary action in view, plus the child's highlighted words (The One Gold Rule).
- **Do** set story prose in Lora at 1.125rem minimum on a 2.25rem line height, and headings in Baloo 2 bold (The Three Voices Rule).
- **Do** give interactive surfaces a hover that both lifts and deepens shadow, returning to rest on `active`.
- **Do** put `focus-visible:outline-2 outline-offset-2 outline-indigo-700` on every focusable element, and the gold border-plus-glow on every text field.
- **Do** phrase status, limits, and failures warmly, and always pair a failure with a retry.
- **Do** use 2px Indigo Edge borders on anything the child can act on.
- **Do** keep every animation short, purposeful, and covered by the `prefers-reduced-motion` block in `globals.css`; use `--ease-pop` when something should feel like it arrived, `--ease-out-quint` for everything else.
- **Do** express new branching or navigation affordances inside the Story Paths shelf rather than in the reading column.
- **Do** let text wrap with `[overflow-wrap:anywhere]` anywhere a child's own words can appear.

### Don't:
- **Don't** use a 0px corner anywhere, and don't use a 1px border for an actionable outline.
- **Don't** put two gold buttons on screen at once.
- **Don't** use true red, or technical error language, for any failure state.
- **Don't** tint a card background for decoration; tints are reserved for status (sky, mint, rose, amber).
- **Don't** set story prose in Baloo 2 or Nunito, or use Lora anywhere outside the book.
- **Don't** tighten story line height or drop prose below 1.125rem to fit more on screen.
- **Don't** put two branches in front of the child at once; the two pages of a spread are always consecutive scenes of one path.
- **Don't** introduce a new accent hue. The palette is one gold plus indigo structure plus four semantic tints.
- **Don't** add an infinite or attention-grabbing animation outside the sanctioned set (Sparkle's float, the progress shimmer, hover sparkles, pending dots).
- **Don't** hide a disabled control; dim it and keep it in place so the layout never jumps.
