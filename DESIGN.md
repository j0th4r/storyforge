---
name: StoryForge
description: A storybook that changes with every child who reads it.
source: Imported from the "StoryForge" Claude Design system (paper-and-crayon).
colors:
  paper-0: "#FDFAF1"
  paper-1: "#F8F1DE"
  paper-2: "#F1E7CF"
  paper-3: "#E7DABB"
  paper-4: "#D8C7A1"
  ink-1: "#3E2F21"
  ink-2: "#54422F"
  ink-3: "#7A6851"
  ink-4: "#A2907A"
  ink-on-dark: "#FBF6E8"
  terracotta-1: "#F0C9AF"
  terracotta-2: "#DE7C3C"
  terracotta-3: "#C6541F"
  terracotta-4: "#9E3F14"
  olive-1: "#CBD39A"
  olive-2: "#96A448"
  olive-3: "#6E7B35"
  olive-4: "#525C25"
  teal-1: "#D3E7E4"
  teal-2: "#8CCAC4"
  teal-3: "#5AA8A2"
  gold-1: "#F3DDA9"
  gold-2: "#E0A038"
  gold-3: "#B87A1E"
typography:
  display:
    fontFamily: "Grandstander, Comic Sans MS, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.02em"
  h1:
    fontFamily: "Grandstander, Comic Sans MS, system-ui, sans-serif"
    fontSize: "38px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.02em"
  h2:
    fontFamily: "Grandstander, Comic Sans MS, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.02em"
  h3:
    fontFamily: "Grandstander, Comic Sans MS, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.02em"
  body:
    fontFamily: "PT Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  body-lg:
    fontFamily: "PT Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "normal"
  caption:
    fontFamily: "PT Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "normal"
  label:
    fontFamily: "PT Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.12em"
  story:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.9
    letterSpacing: "normal"
  dropcap:
    fontFamily: "Grandstander, Comic Sans MS, system-ui, sans-serif"
    fontSize: "62px"
    fontWeight: 700
    lineHeight: 0.86
    letterSpacing: "normal"
  dropcap-preview:
    fontFamily: "Grandstander, Comic Sans MS, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 0.86
    letterSpacing: "normal"
rounded:
  xs: "3px"
  sm: "5px"
  md: "8px"
  lg: "14px"
  xl: "22px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
  "20": "80px"
  "24": "96px"
  "32": "128px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta-3}"
    textColor: "{colors.ink-on-dark}"
    rounded: "{rounded.sm}"
    padding: "12px 22px"
  button-primary-hover:
    backgroundColor: "{colors.terracotta-2}"
  button-primary-active:
    backgroundColor: "{colors.terracotta-4}"
  button-secondary:
    backgroundColor: "{colors.olive-3}"
    textColor: "{colors.ink-on-dark}"
    rounded: "{rounded.sm}"
    padding: "12px 22px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.terracotta-3}"
    border: "1px solid {colors.paper-4}"
    rounded: "{rounded.sm}"
    padding: "12px 22px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.terracotta-3}"
    rounded: "{rounded.sm}"
  card:
    backgroundColor: "{colors.paper-0}"
    rounded: "{rounded.md}"
    padding: "20px"
  choice-button:
    backgroundColor: "{colors.paper-0}"
    textColor: "{colors.ink-1}"
    border: "2px solid {colors.paper-4}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  choice-button-selected:
    backgroundColor: "{colors.terracotta-3}"
    textColor: "{colors.ink-on-dark}"
    border: "2px solid {colors.terracotta-3}"
  text-input:
    backgroundColor: "{colors.paper-0}"
    textColor: "{colors.ink-2}"
    border: "1px solid {colors.paper-4}"
    rounded: "{rounded.pill}"
    padding: "11px 16px"
  photo-frame:
    backgroundColor: "{colors.paper-0}"
    border: "1px solid {colors.paper-3}"
    padding: "9px"
    rounded: "0"
  book-cover-mat:
    backgroundColor: "{colors.olive-3}"
    padding: "7px"
    rounded: "0"
  book-page:
    backgroundColor: "{colors.paper-0}"
    textColor: "{colors.ink-2}"
    typography: "{typography.story}"
    padding: "24px"
  highlight:
    backgroundColor: "{colors.gold-1}"
    textColor: "{colors.ink-1}"
    rounded: "{rounded.xs}"
---

# Design System: StoryForge

## Overview

**Creative North Star: "Everything sits on aged paper, and everything on it looks placed by hand."**

StoryForge is a story game for children: a child answers a few questions, a story
is written for them one scene at a time as they choose what happens next, and the
finished book goes on their shelf. The interface is the paper that story is
printed on. Photos are taped-in prints with white borders, book covers are matted
in olive, headings are drawn rather than typeset. Nothing is flat, nothing is
neon, nothing is crisply digital.

The canvas is cream and never white. Text is brown ink and never black.
Terracotta is the brand and the only "do this" color; olive is its quieter
second. Teal and gold appear only inside or beside illustration. Motion is a
fade-and-drift at 200ms, with a single bounce reserved for the child's own
actions. There is no spinner anywhere in the app.

**Key Characteristics:**
- Cream paper with a soft mottled grain, never a white card on a white page
- Terracotta says "act"; olive is secondary; nothing else is UI chrome
- Radii are small and inconsistent by design; pill only on true capsules
- Two frame treatments and no more: the taped photo print and the olive book mat
- Read-aloud serif for story prose, and Lora never leaves the book
- Warm brown-tinted shadows; never neutral grey, never a hard offset

### Provenance and substitutions

This system was imported from a Claude Design project derived from a single
marketing comp. Four things in it are stand-ins, and are flagged where they
appear:

- **Fonts.** No binaries were supplied. Grandstander, PT Sans and Lora are the
  closest Google Fonts matches and are loaded through `next/font`. Replace them
  if StoryForge licenses real faces.
- **No logo.** The wordmark is set in plain display type in terracotta. Do not
  draw a mark; ask the brand owner for the real one.
- **No mascot.** The source design has no character in it, so Sparkle the dragon
  is not part of this system. The waiting state, the questionnaire and the
  header all speak in the product's own voice instead. `mascot.svg`,
  `scene-dragon.svg` and `cloud-castle.svg` remain in `public/illustrations`
  but are unused. (`cloud-castle.svg` is still cited in
  `app/_lib/server/image-generator.ts` as provenance for `STYLE_PROMPT`, so it
  is retained deliberately rather than deleted.)
- **The hero artwork.** `hero-image.webp` is a supplied painted raster, not
  house art: it is dark, cool and photographic where the rest of the system is
  cream and drawn. It is the system's one licensed exception, and it is
  licensed only by its frame — it appears solely inside a `PhotoFrame`, whose
  white border, warm shadow and tilt read it as *a print on the paper* rather
  than as a dark surface. Do not lift this image out of a frame, do not add a
  second dark image, and do not treat it as permission for a dark surface
  anywhere in the UI. Replace it with house-style artwork when there is any.

## Colors

A cream-and-brown world with one terracotta voice.

### Primary
- **Terracotta 3** (`#C6541F`): the brand. Every heading, every link, every
  primary button, the selected choice, the current row in the map. It lightens
  to **Terracotta 2** (`#DE7C3C`) on hover and darkens to **Terracotta 4**
  (`#9E3F14`) on press. It is used a lot and never diluted.

### Secondary
- **Olive 3** (`#6E7B35`): book-cover mats, eyebrow labels, and the second-rank
  solid button (retry, confirm, "use this idea"). **Olive 2** (`#96A448`) marks
  completed steps in a progress trail.

### Tertiary
- **Gold 1** (`#F3DDA9`): the wash behind the child's own words where they
  appear verbatim in generated prose — the app's single most important piece of
  feedback. **Gold 2** (`#E0A038`) is the focus ring, and nothing else.
- **Teal** and the rest of the **gold** ramp appear only inside or beside
  illustration: confetti, artwork accents. Never as UI chrome.

### Neutral
- **Paper 1** (`#F8F1DE`) is the canvas and **Paper 2** (`#F1E7CF`) the recessed
  band the app body actually sits on. **Paper 0** (`#FDFAF1`) is every card and
  every book page — cards go *lighter* than the canvas, bands go *darker*.
  **Paper 3** (`#E7DABB`) is the hairline, **Paper 4** (`#D8C7A1`) the strong
  divider, the outline-button border, and the disabled fill.
- **Ink 1** (`#3E2F21`) titles, **Ink 2** (`#54422F`) body and story prose,
  **Ink 3** (`#7A6851`) captions and everything on a page that is not the story,
  **Ink 4** (`#A2907A`) placeholders and disabled text.

### Named Rules
**The Cream Canvas Rule.** The background is paper, never white. A card is
lighter than what it sits on; a band is darker. Two background colors per
composition at most.

**The One Terracotta Rule.** Terracotta appears on at most one primary action per
view, plus the child's highlighted words. The one sanctioned exception is the
moment a path can no longer continue: "Finish this adventure" *becomes* the
terracotta button because it is then the only way forward.

**The No Status Palette Rule.** The source defines no semantic red or green, and
this system does not invent one. Limits, failures and confirmations all take the
same recessed paper band and are told apart by their words. Retry is olive.

## Typography

**Display:** Grandstander (`--font-display`) — headings, the wordmark, every
button. Always with `0.02em` tracking; the comp's lettering breathes.
**Body:** PT Sans (`--font-body`) — all UI and supporting copy, 15px / 1.65.
**Story:** Lora (`--font-story`) — story prose and book pages only, 20px / 1.9.

### Hierarchy
- **Display / H1** (48 / 38px): the home hero, the questionnaire's question, the
  story's title. One per page.
- **H2 / H3** (32 / 26px, semibold): section headings, in Title Case as the comp
  sets them — *Choose Your Adventure*, *How A Story Gets Written*.
- **Body** (15px) and **Body large** (17px): supporting copy, capped at
  `--measure-prose` (44ch).
- **Story** (20px / 1.9): scene prose, at `--measure-story` (34ch) so a beginning
  reader is never facing a wall. On the shelf card it steps down to 15px while
  keeping the story leading.
- **Label / eyebrow** (11px bold, `0.12em`, uppercase): category names, scene
  labels on a book page, "Coming soon", the map's role words.
- **Drop cap** (62px display, terracotta; 44px in the home page's reader
  preview): the opening scene's first letter, and nowhere else. Deliberately off
  the text ramp — it is lettering, not type. Floated into the margin, except
  inside a `<mark>`, where it stays inline so the highlight can hold it: that
  letter is very often the child's own name.

### Named Rules
**The Three Voices Rule.** Grandstander speaks for the app, PT Sans speaks its
supporting copy, Lora speaks the story on the page. Never set body copy in the
display face, never set a heading in PT Sans, and never let Lora out of the book
— the shelf's last-page card is the one sanctioned exception, because it *is* a
book page.

**The Read-Aloud Rule.** Story prose keeps `--leading-story` (1.9) at every size
and every breakpoint. Reading comfort outranks fitting more on screen.

**The No Emoji Rule.** The source uses none. Decorative marks are drawn elements
(`❧`, `❦`, hairlines) or nothing.

## Layout

- **Container**: `--content-width` 1140px, centred, 24-32px of horizontal
  padding. The questionnaire narrows to 720px; the shelf's last-page card to
  `max-w-xl`.
- **Section rhythm**: `--space-24` (96px) between bands, `--space-32` (128px)
  between full sections. The comp is generous and airy.
- **Story reader grid**: one column below `lg`, then
  `minmax(0,1fr) 20rem` with the book first and the map on the right. The map is
  `order-first` in source so a mobile reader meets it before the story, and it
  becomes `sticky top-6` once it has its own column.
- **Density**: low. Tap targets stay at 44px or larger; a choice button is 64px
  minimum.

### Named Rules
**No Fixed Chrome.** The header scrolls away with the page. The reader's
page-turn bar is the only thing that may pin itself.

**The One Sequence Story Rule.** The reading surface is a book: a two-page spread
holding consecutive scenes of one path. Branching lives in the map, never in
front of the child as two live branches at once.

## Elevation & Depth

Warm brown-tinted and soft, in four steps plus two insets.

- `--shadow-hairline` — a pressed button.
- `--shadow-raised` — buttons at rest, the selected choice's marker.
- `--shadow-card` — cards, book mats, the map panel. The default for "this is a
  sheet of paper".
- `--shadow-photo` — taped-in prints, and any card on hover.
- `--shadow-float` — the book, the last-page card.
- `--inset-shadow-page` — the book-page vignette.
- `--inset-shadow-field` — the text-field well.

### Named Rules
**The Paper Rule.** A shadow's job is to say "this is a sheet of paper", never
"this is dramatic". Never neutral grey, never crisp. The book's stacked page
edges are the one place a shadow may be a near-solid band, and even there it
stays inside the paper palette.

**The Lift-On-Hover Rule.** Solid surfaces rise `--lift-hover` (-2px) and deepen
one shadow step on hover, then return and scale to `--press-scale` (0.97) on
press. A hover that only changes color is under-built for this audience.

### Standing Type (signature)

The one depth in the system that is not a shadow. A heading in Standing Type is
built as a stack of ten copies of its own letters, each 1.3px nearer the reader
than the last, so the word reads as a shape *cut out of* the paper several
sheets thick rather than printed on it. The frontmost sheet is undiluted
Terracotta 3 — it is the word the child reads. The nine behind it are the cut
edge and ramp back to **Paper 4**, the same color the system already uses for a
paper edge in shadow, which is what lets one fixed ramp sit correctly on the
canvas and on a darker band without knowing which it is on. An eleventh sheet
lies flat on the paper, blurred 5px and dropped 10px, in Ink 1 at 45%, as the
cast shadow. It is heavier than the shadow scale's warm hints because it is
doing a different job: those say "this is a sheet of paper", this one says "the
word is not lying on it". The Paper Rule's bar is neutral grey and hard edges,
and a soft brown-black cast is neither.

The whole stack turns `rotateX(4deg) rotateY(7deg)` inside an 800px
perspective, and drifts 16px *ahead* of the page as it scrolls — negative depth
in the `Parallax` scale, because a word standing on paper leads it.

Geometry lives in `_lib/standing-type.ts`, the scene in the `.sf-standing`
block in `globals.css`. Layer count is a legibility budget rather than a taste
knob: the sheets must sit closer together than about 1.5px or the cut edge
reads as stripes, so deepening the slab means adding sheets. A unit test pins
that threshold.

**Where it goes.** Headings on the home page and My Shelf. It needs scroll
travel and large type to exist at all, and it must not appear near the book,
which is its own depth illusion — nothing inside `/play` takes it.

It is *lettering*, not type — deliberately off the heading ramp, at three
scales. **`hero`** (`clamp(2.5rem,5vw,4.5rem)`) is the working default, for a
heading that owns its band with nothing competing for the line: the home hero,
the two centred home sections, "My Shelf". **`panel`**
(`clamp(1.75rem,3.2vw,2.75rem)`) is for a heading that shares its row with
something else and has a line's worth of room rather than a band's — "Read It
Like A Book" beside the spread, and the shelf headings beside their story
count. **`section`** (`clamp(3rem,12vw,8rem)`) is the full-bleed showpiece
scale, for a centred heading with nothing at all beside it; it is defined and
currently unused.

**What it degrades to.** Phones halve the depth and drop `rotateY` to 0 — a
turn that size on a heading wrapped to three lines throws the last line past
the gutter. Reduced motion and browsers without `animation-timeline` keep the
slab and lose the drift. None of these is a degraded composition: the
extrusion is geometry and carries the effect; only the float is motion, and
only the float is conditional.

## Shapes

Radii are small and varied by intent: **3px** on a highlight, **5px** on buttons
and map rows, **8px** on cards and panels, **14px** on choice buttons, **22px**
on a device bezel, **pill** only on true capsules (text fields, the choice
index, status chips). The two frames — the 9px photo print and the 7px olive
book mat — are square, because a mat is cut rather than moulded.

Borders are a **1px hairline** by default; the choice button and the map's
current row take **2px** because they are the child's own controls. Outline
buttons use a `--paper-4` hairline on paper, never a colored border.

## Components

### Buttons (`app/_components/ui/Button.tsx`)
Four variants, three sizes. **Primary** terracotta, **secondary** olive,
**outline** (a hairline, all-caps by default), **ghost** (label only). Display
face, bold, `--radius-sm`. Disabled drops to the paper fill with ink-4 text, keeps
its place, and never hides.

### Choice button (`ui/ChoiceButton.tsx`)
The core interaction, and the one control that takes `--ease-bounce`, because it
is the child's own action. A numbered capsule, the label in the display face, an
optional hint, and an arrow. 64px minimum. Selected fills terracotta.

### Cards, frames and the shelf
`ui/Card.tsx` (paper-0, 8px, `--shadow-card`, no border — the shadow does the
work), `ui/PhotoFrame.tsx` (9px paper border, a degree or two of tilt that
straightens on hover), `ui/BookCoverCard.tsx` (7px olive mat, square).

### The Book (signature)
Cream paper with the grain, a per-leaf gutter shading whichever inner edge faces
the spine, the page vignette inset, and two barely-blurred offset edges in
paper-2 and paper-3 standing for the pages not yet reached. Each page carries, in
order: the decision that led here in serif italic behind a `❧`; the scene's map
label as an eyebrow between two hairlines; the prose, with the child's answers in
`<mark>`; and on an ending, `❦` above "The End". Page-turn controls sit below the
book as hairline pills in the app's own voice, not the book's.

### The last page (signature)
A finished book lies open on the shelf as a single card: the closed cover at the
top, then "The last page" between hairlines, then the ending's prose in the story
serif with the child's words still marked, the book's actions, and the page count
in the corner. It is the only place outside the reader where story prose appears.

### Story Paths (signature)
A compact map beside the book: small type, 5px rows, transparent borders so a
border can appear without shifting layout. The row being read takes a 2px
terracotta border on `--paper-2` and appends an uppercase "Here". It never
competes with the story for weight, and it collapses behind a toggle below `lg`.

### Waiting (signature)
There are no spinners. While a scene is being written, the page shows an ellipsis
set in the story serif, fading in and out (`.sf-breathe`), beside a line in the
product's voice. Cancel is always present, so a child is never trapped waiting.

## Motion

`--duration-fast` 120ms (press), `--duration-base` 200ms (everything),
`--duration-slow` 400ms (entrances), `--duration-page-turn` 700ms.
`--ease-out-soft` is the default; `--ease-bounce` belongs to the child's own
actions and nothing else. Content entering the page drifts up 12px as it fades
(`.sf-drift-in`, `.sf-reveal`). Decorative marks drift on 16s loops. Everything
collapses under `prefers-reduced-motion` via the block at the foot of
`globals.css`.

## Do's and Don'ts

### Do:
- **Do** put every surface on paper: cards lighter than the canvas, bands darker.
- **Do** reserve terracotta for the single primary action in view, plus the
  child's highlighted words.
- **Do** set story prose in Lora at the story leading, and headings in
  Grandstander with `tracking-display`.
- **Do** give interactive surfaces a hover that lifts *and* deepens shadow, and
  return them to rest on press.
- **Do** let the global `:focus-visible` gold ring stand; never remove it.
- **Do** phrase limits and failures warmly and pair every failure with a retry.
- **Do** let text wrap with `[overflow-wrap:anywhere]` anywhere a child's own
  words can appear.

### Don't:
- **Don't** use white as a surface, or black as text.
- **Don't** put two terracotta actions on screen at once.
- **Don't** invent a red/green status pair, or use a true red for failure.
- **Don't** use teal or gold as UI chrome — they belong to illustration.
- **Don't** set body copy in the display face, or a heading in PT Sans.
- **Don't** round a book mat or a photo frame; those two are square.
- **Don't** add a spinner. The ellipsis is the system's only waiting mark.
- **Don't** use emoji.
- **Don't** draw a logo or reintroduce a mascot; the source design has neither.
