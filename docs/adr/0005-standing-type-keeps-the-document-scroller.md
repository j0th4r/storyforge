# 5. Build Standing Type's float on scroll-driven animation rather than a viewport scroll container

## Status

Accepted

## Context

Standing Type (DESIGN.md, "Elevation & Depth") is modelled on Amit Sheen's
"Floating Headers" pen, in which a heading is stacked as many copies of itself
at increasing `translateZ` and appears to float free of the page as it scrolls.

The float in that reference is not written anywhere. It is a side effect of
where `perspective` lives. The pen puts `perspective` on a
`height: 100vh; overflow-y: scroll` element, so the perspective origin sits at
the centre of the *viewport* while the content scrolls past it. A heading
raised toward the reader is then projected further from that origin the further
it travels, and swims relative to the page. There is no animation and no
JavaScript in the pen at all.

StoryForge scrolls the document (`app/layout.tsx`). Putting `perspective` on
`body` does not reproduce the effect: the origin would sit at a fixed point
partway down a document several thousand pixels tall, and a raised heading
would take a constant offset and never move. Reproducing the reference
faithfully therefore means introducing a viewport-sized scroll container around
the app and scrolling inside it.

That container is not a local change. Browser scroll restoration, in-page
anchors (`/#adventures`), sticky and fixed positioning, the mobile URL bar's
effect on `100dvh`, and the page-flip book on `/play` — which runs its own 3D
transforms and measures its own box — would all move inside a scroller the
browser no longer owns.

The app already has a scroll-driven depth system: `ui/Parallax.tsx` runs
`animation-timeline` off the main thread, degrades to rest where the feature is
missing, and documents which anchor suits a layer at which point on the page.

## Decision

- `perspective` lives on a wrapper local to each Standing Type heading. It
  makes the stack a solid; it is not asked to produce the float.
- The float is a `Parallax` layer at negative depth, composed by
  `ui/FloatingHeading.tsx`. `Parallax` is used as-is rather than extended — a
  heading in Standing Type *is* a depth layer, so composition is the honest
  relationship.
- The document keeps its own scroller. No viewport-sized scroll container is
  introduced for this or any other visual effect.

## Consequences

- The float is an explicit translation rather than a projection artefact. It
  reads as a layer sliding slightly ahead of the page, where the reference
  reads more like a solid seen from a moving camera. This is a real difference
  in character and it was accepted deliberately.
- The effect inherits `Parallax`'s degradation for free: no
  `animation-timeline`, or reduced motion, means the slab stands still. The
  extrusion — the part that carries the effect — never depends on scroll.
- No main-thread scroll listener anywhere, which is the property `Parallax` was
  built for and would have been given up by a hand-rolled fallback.
- Anyone later wanting the reference's exact projection behaviour has to
  reopen this decision rather than discover the constraint by trying it.
