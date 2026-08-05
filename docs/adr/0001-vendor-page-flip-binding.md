# 1. Vendor the page-flip React binding; pin the engine exactly

## Status

Accepted

## Context

The reading surface's page turn (#15, `plans/page-flip-book.md`) is driven by
`page-flip`, a small MIT-licensed engine that flips HTML pages in 3D. It has
exactly one published React binding, `react-pageflip`. That binding:

- has had no release since 2022 and no commits addressing open issues since;
- declares no `peerDependencies` range on React at all, so npm cannot warn us
  when it stops working with a React version;
- depends on `page-flip` at a floating `"latest"` in its own `package.json`.

The third point is the one that matters most. A floating dependency on
`"latest"` means a future publish of `react-pageflip` — even a patch release,
even one that changes nothing in its own source — can pull down a newer
`page-flip` on a clean `npm install`, with no line in this repo's lockfile
that names the change. The book's page-turn behaviour could shift on a
routine dependency update with nothing to `git diff` against.

Separately, `react-pageflip`'s binding rebuilds its entire ref collection and
calls `page-flip`'s `updateFromHtml` on every `children` change — and because
`children` is a fresh array on every React render, in practice this means
"on every render", not just on renders that changed which leaves exist. The
leaf list changes whenever the book grows or its structure changes, while page
turns and other state updates render the same leaves repeatedly. This makes the
binding's update path central to the reading experience rather than an obscure
edge case.

## Decision

- Depend on `page-flip` directly, pinned to an exact version
  (`"page-flip": "2.0.7"`, no `^`), with a package `overrides` entry of the
  same so the pin holds transitively even if some other dependency ever asks
  for a different range.
- Do **not** take a runtime dependency on `react-pageflip`. Instead, vendor
  its `HTMLFlipBook` binding (MIT, ~85 lines) into
  `app/_lib/vendor/react-pageflip/`, with the original license retained
  alongside it, as the starting point for our own binding
  (`PageFlipBook.tsx`).
- Adapt the vendored binding rather than copy it verbatim:
  - Drop the settings and event props this book doesn't use (click
    forwarding, orientation/drag callbacks) — direct manipulation is out of
    scope for #15; the book turns pages by button only.
  - Key the ref-rebuild effect off a `leaves` prop the caller controls,
    instead of off `children` itself. `StoryBook` passes the same `leaves`
    array reference whenever the leaf structure hasn't actually changed, so
    a render that only moves the displayed position no longer triggers a
    reload of the engine's page list. This directly fixes the
    render-triggers-reload behaviour above, which was only possible to fix
    because the binding is ours.
- `@types/page-flip` (DefinitelyTyped) is a pinned `devDependency`, since
  `page-flip` itself ships no type declarations.

## Consequences

- A `page-flip` version bump is now a deliberate, reviewable change to
  `package.json` — never a side effect of `npm install`.
- The binding is ours to fix if the "known risk" named in
  `plans/page-flip-book.md` (destroying and rebuilding every leaf on each
  leaf-list change) proves janky in practice; gating `updateFromHtml`
  further is possible precisely because we are not waiting on an upstream
  maintainer.
- We carry the maintenance cost `react-pageflip` used to carry: keeping the
  vendored binding working against whatever version of `page-flip` we
  eventually move to is now this repo's job, not an npm package's.
