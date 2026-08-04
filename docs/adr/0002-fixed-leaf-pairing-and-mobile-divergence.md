# 2. Fix the Cover/Scene/Choices Page leaf pairing; diverge the mobile leaf model

## Status

Accepted

## Context

With real pagination in place (#15, `plans/page-flip-book.md`), a child's
choices move onto the Leaf facing the Scene they follow (#19,
`CONTEXT.md`, "Choices Page"). Above the tablet breakpoint, a spread shows
two Leaves, so this is the first point at which a Scene's facing Leaf is
available to put anything on at all.

Before this, the spread layout's leaf list was Cover, Scene, Scene, Scene...
— an odd count after the Cover whenever the path length was even, which left
the final spread showing a single, unpartnered Scene alone
(`leaf-book.ts`, `groupIntoSpreads`, prior revision). That was accepted at
the time as a known, temporary artefact, on the understanding that Choices
Pages would resolve it.

Two designs were available for the Choices Page:

1. Give every Scene a Choices Page, unconditionally, including the Scene at
   the end of the path (whether that's an ending or the live decision
   point).
2. Give a Scene a Choices Page only when it has choices to show — i.e.
   never for an ending, and only once the next scene exists for anything
   still being decided.

Design 2 looks more literal, but it reintroduces exactly the parity problem
this ticket exists to close: a path ending on an ending, or sitting at its
live decision point, would once again leave its final Scene without a
facing Leaf, and the spread pairing would once again depend on the parity of
the path length. Design 1 makes every Scene, without exception, occupy
exactly two leaf slots — itself and its Choices Page — so the leaf count
after the Cover is always `2n` for `n` scenes, which pairs perfectly no
matter how the path ends. The Choices Page itself already had to handle
three states regardless (live choices, "Sparkle is writing", and "this path
is finished") — so Design 1 costs nothing beyond what the Choices Page's own
content already had to account for.

Separately, on a phone a spread holds only one Leaf. Putting choices on a
second Leaf there would mean a child has to turn the page away from the
scene they just read to reach the buttons that act on it — burying their
controls behind a page turn, which was ruled out in `plans/page-flip-book.md`
("Only above the tablet breakpoint"). The alternative to accepting that cost
is to not build a Choices Page at all in the single-leaf layout.

## Decision

- **Leaf pairing is fixed by construction.** `getLeaves` (`leaf-book.ts`), in
  `spread` layout, pushes a Scene leaf immediately followed by its Choices
  Page leaf for every scene on the path — including the last scene, whether
  it is an ending or the still-live decision point. The leaf count after the
  Cover is therefore always even, so `groupIntoSpreads`'s pairing produces
  no unpartnered leaf in any state. This property is asserted directly in
  `leaf-book.test.ts` across a range of path lengths and across an ending,
  not left to be true by construction alone.
- A Choices Page leaf carries `takenChoiceId: string | null`: the id of the
  choice that led to the next scene on the path, or `null` when this scene
  has no successor yet. Since the active path never extends past the
  current scene (CONTEXT.md, "Active Path"), `takenChoiceId === null`
  identifies exactly one Choices Page in the book: the live one. Every other
  Choices Page is a record of a decision already made, and is rendered with
  no live controls — only the options as taken/not-taken, per
  `plans/page-flip-book.md`, "Accessibility".
- **The `single` layout diverges structurally, not just in size.**
  `getLeaves` in `single` layout produces no Choices Page leaves at all:
  Cover and Scenes only, one per spread. Choices render below the book
  instead, as `StoryChoices` already did before this ticket. `StoryGame` and
  `StoryBook` each independently derive the layout from the same media query
  (`use-book-layout.ts`) rather than one passing it to the other as a prop,
  so the "does a Choices Page leaf exist here" question and the "render
  choices below the book" question can never disagree about which layout is
  in effect.
- This means the tablet/desktop book and the phone book are, after this
  ticket, different books rather than different sizes of one book: the
  phone book has no Choices Page concept whatsoever, and a scene's number of
  leaf-neighbours differs by layout. This is deliberate, not an oversight to
  reconcile later.

## Consequences

- The "no dangling leaf" property that `plans/page-flip-book.md` names as
  the reason the Choices Page model is safe now holds unconditionally, and
  is a regression a test catches rather than a child.
- A Scene's Leaf and its Choices Page's Leaf are two different Leaves and
  must never share a focus/inertness registry key (`leafKey` in
  `StoryBook.tsx` suffixes the Choices Page's key) — a wrinkle every future
  change to that registry has to keep in mind.
- Any future change to what a Choices Page shows (e.g. the out-of-scope
  "live branching from a Choices Page turned back to") has exactly one
  seam to change it in: the `isCurrent` check in `StoryBook.tsx`'s
  `ChoicesLeaf`, derived from `takenChoiceId`/`story.currentNodeId`, not a
  scattered set of per-state conditionals.
- The single/spread divergence means a future feature aimed at "the Choices
  Page" by name is spread-only by definition; anyone building a phone
  equivalent has to design it separately, not adapt the Choices Page leaf.
