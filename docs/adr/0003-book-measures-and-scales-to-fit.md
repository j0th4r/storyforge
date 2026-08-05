# 3. The book measures its container and scales to fit, reversing two prior decisions

## Status

Accepted

## Context

Your Story So Far (the read-only tracker implemented by `StoryPaths`) sits beside
the book in a CSS grid
(`StoryGame.tsx`, `grid-cols-[minmax(0,1fr)_20rem]`). The page-flip engine
(`plans/page-flip-book.md`) hard-pins its inner node to a static 1120px
spread width regardless of the grid column's actual available space, and
with `overflow: visible` on `.sf-book-wrap`, that node bled under the
sidebar's opaque background at any viewport where the column was narrower
than 1120px — in practice, most desktop and tablet widths once the sidebar
is beside the book rather than above it.

Fixing this requires the book to know how much room it actually has and fit
itself into it. Doing that touches two decisions this repo already made and
recorded, both of which this ADR reverses.

## Decision

**The book measures its grid column with a `ResizeObserver` and scales its
rendered size to fit, via CSS `transform: scale()`, down to a floor.**
(`use-book-layout.ts`, `resolveBookLayout`, `StoryBook.tsx`.) Below a 760px
floor (twice `single` mode's native leaf width) it falls back fully to
`single`-page pagination rather than shrinking a spread further.

### Reversing "scaling the whole book with a transform is rejected"

`plans/page-flip-book.md`, "Page geometry", rejected this outright: *"it
preserves capacity but shrinks read-aloud prose on the devices where it most
needs to stay large."* That rejection was written when the book's only
competition for horizontal space was the viewport edge — nothing sat beside
it forcing a squeeze at desktop-class widths. With the tracker now a fixed 20rem
column beside the book, the choice is no longer "full-size prose vs.
transform-shrunk prose" in isolation; it is "transform-shrunk prose vs. a
page bleeding, unreadably, under an opaque sidebar." The latter is strictly
worse than a bounded shrink.

The shrink is also bounded in a way the original rejection didn't
anticipate needing: `scale` only ever ranges from 1.0 down to `760/1120 ≈
0.68` before the book gives up on `spread` and switches to a full-size
`single` page instead of shrinking further. The prose never goes below
roughly two-thirds size, and only does so in the narrow band of widths where
the alternative is unreadable overlap, not indefinite shrinking toward
illegibility.

### Reversing "StoryGame and StoryBook each independently derive layout"

`docs/adr/0002-fixed-leaf-pairing-and-mobile-divergence.md` decided the two
components should each derive `layout` from the same `matchMedia` query
independently, specifically so they could never disagree. That worked
because the source of truth was a single global media query both components
could read identically.

A live container measurement has no such shared global source — only the
DOM node being measured (`.sf-book-wrap`'s ancestor, inside `StoryBook`) can
take it. `StoryGame` cannot independently re-derive it without either
measuring the same box a second time (redundant, and two `ResizeObserver`s
racing to agree is a worse version of the disagreement ADR 0002 ruled out)
or falling back to the old breakpoint (which is the bug being fixed).
`StoryBook` now owns the measurement and reports it up via `onLayoutChange`,
applied through `useLayoutEffect` rather than `useEffect` so `StoryGame`'s
copy updates in the same commit rather than one committed, painted frame
behind it — the closest a callback can come to the "never disagree"
property ADR 0002 relied on a shared query for.

## Consequences

- A future change to how the book decides `single` vs. `spread` has one
  place to change it (`resolveBookLayout`), but now also one place a
  consumer can be out of sync with it if it reads `layout` from anywhere
  other than `StoryBook`'s callback (e.g. a future component reading
  `window.matchMedia` directly, the way `StoryGame` used to, would disagree
  with the measured value).
- The `760/1120 ≈ 0.68` floor is a considered bound, not an arbitrary one —
  changing `SPREAD_MIN_WIDTH` in `use-book-layout.ts` changes how far prose
  is allowed to shrink before the book falls back to `single` mode, and
  should be treated as re-opening this tradeoff, not a routine tuning knob.
- `resolveBookLayout` and `use-book-layout.test.ts` are a second seam for
  book-shape logic outside `story-book.ts`, which `plans/page-flip-book.md`
  named as the one seam for book arithmetic. It is narrow — a width-to-
  layout/scale mapping, not leaf or spread arithmetic — but a future reader
  looking for "all book arithmetic" in `story-book.ts` alone will miss it.
