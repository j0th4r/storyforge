"use client";

/**
 * Adapted from react-pageflip's `HTMLFlipBook` binding (MIT — see LICENSE in
 * this directory), the only React wrapper published for the `page-flip`
 * engine. That package is unmaintained since 2022, declares no React peer
 * range, and depends on `page-flip` at a floating "latest" — so it is
 * vendored rather than installed (docs/adr/0001-vendor-page-flip-binding.md).
 *
 * Kept from the original: the core idea of collecting each child's real DOM
 * node via a cloned ref and handing that list to `loadFromHTML` /
 * `updateFromHtml`.
 *
 * Changed for this book:
 * - `useMouseEvents`, `showPageCorners`, `swipeDistance` and
 *   `mobileScrollSupport` are caller-configurable (StoryBook turns them off
 *   under reduced motion). `disableFlipByClick` and `clickEventForward` are
 *   not: click-to-flip stays off everywhere in this repo
 *   (plans/page-flip-book.md, "Interaction") — a fixed decision, not a
 *   per-instance one. `disableFlipByClick` still lets a click *directly on a
 *   corner* flip the page (the engine has no setting to disable that while
 *   keeping the corner draggable); a click anywhere else, including on a
 *   highlighted word in the story body, does nothing.
 * - The engine's own `flip` event fires identically whether the app
 *   commanded the turn (`turnToPage` / `flip`, exposed below) or the child
 *   caused it directly (drag, swipe, corner click) — there is nothing in the
 *   event itself to tell the two apart. `expectedPageRef` holds the page
 *   index this binding's own `turnToPage`/`flip` last asked the engine to
 *   land on; a `flip` event reporting that exact page is the matching
 *   commanded settle and is consumed (routed to `onSettle`), so a commanded
 *   turn issued while an unrelated user turn is already mid-flight can never
 *   steal the other's credit by arriving first — everything else is routed
 *   to `onUserTurn`. This is what lets `StoryBook` keep owning the displayed
 *   position (plans/page-flip-book.md, "Ownership of position") even once
 *   the engine can move on its own: a drag or swipe still has to report back
 *   rather than silently leaving the app's position stale.
 * - The engine is constructed once and never reconfigured — StoryBook
 *   remounts this component (via `key`) when layout or motion preference
 *   changes, so there is no settings-update path to carry.
 * - The ref-rebuild effect below depends on a caller-supplied `leaves` array
 *   instead of on `children` itself. Upstream reruns on every `children`
 *   change, which is a new value on every render since JSX always produces a
 *   fresh array — so it rebuilds and reloads the engine's whole page list on
 *   renders that only moved the displayed position, not just on renders that
 *   changed which leaves exist. That path is exactly the one Rewrite
 *   exercises hardest (plans/page-flip-book.md, "The known risk"), and it is
 *   the reason this binding is ours to own rather than depend on.
 */

import React, { useEffect, useRef, useState } from "react";
import { PageFlip, type FlipSetting } from "page-flip";
import { classifyFlipEvent } from "./flip-events";

export type PageFlipEngineSettings = Pick<
  FlipSetting,
  | "width"
  | "height"
  | "showCover"
  | "usePortrait"
  | "startPage"
  | "useMouseEvents"
  | "showPageCorners"
  | "swipeDistance"
  | "mobileScrollSupport"
>;

type Props = {
  /** Identifies the leaf structure this book should show. A new reference
   *  here means the leaf list itself changed — a scene written, a jump, a
   *  Rewrite — and the engine is rebuilt. Anything else (the app moving the
   *  displayed position) leaves this the same reference and does not touch
   *  the engine's page list. */
  leaves: readonly unknown[];
  /** The page index the app wants on display. This binding is declarative:
   *  it seats or turns the engine to match, and owns the ordering between
   *  building the page list and moving within it. The app never commands the
   *  engine directly — see `page` in the module doc. */
  page: number;
  /** Whether reaching `page` should animate. Ignored when the engine has to
   *  be built or rebuilt to reach it and no previous page exists. */
  animate: boolean;
  settings: PageFlipEngineSettings;
  /** Fired when a turn *this binding commanded* (`turnToPage` / `flip`,
   *  called through the handle) lands. `StoryBook` never uses this to move
   *  its own position: the app's displayed position is the only source of
   *  truth for what is on screen, so a commanded settle has nothing to feed
   *  back into. It exists purely so `StoryBook` can tell when a commanded
   *  turn has actually landed, to move focus at the right moment. */
  onSettle: (pageIndex: number) => void;
  /** Fired when the engine lands on a page *the app never asked for* — a
   *  drag, a swipe, or a corner click the child made directly. Unlike
   *  `onSettle`, this is the one path that is allowed to move the app's
   *  displayed position, since nothing else saw this turn coming. */
  onUserTurn: (pageIndex: number) => void;
  className?: string;
  children: React.ReactNode;
};

function PageFlipBook({
  leaves,
  page,
  animate,
  settings,
  onSettle,
  onUserTurn,
  className,
  children,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Indexed by leaf position, never appended to. An append-only list drifts
  // the moment React re-attaches a ref without the clearing effect having run
  // in between (a Strict Mode double-invoke does exactly that), and a drifted
  // list is not a cosmetic problem: it is handed straight to the engine as
  // the definitive page list, and `HTMLUI` empties its own container and
  // re-appends only what it is given. A short or duplicated list therefore
  // drops React-owned nodes out of the document for good.
  const leafElements = useRef<(HTMLElement | null)[]>([]);
  const pageFlip = useRef<PageFlip | null>(null);
  // The engine's `flip` handler is registered once per engine and closes over
  // these, so they are kept current through refs rather than re-registered.
  // Synced in an effect declared before the build effect below, so a rebuild
  // in the same commit always sees the callbacks from this render.
  const onSettleRef = useRef(onSettle);
  const onUserTurnRef = useRef(onUserTurn);
  useEffect(() => {
    onSettleRef.current = onSettle;
    onUserTurnRef.current = onUserTurn;
  });
  // The page index this binding last commanded, or null once that command has
  // settled. A `flip` event reporting exactly this page is the matching
  // commanded settle; everything else is a turn the child made directly.
  const expectedPageRef = useRef<number | null>(null);
  // False until the current engine has taken its first seat. Reset on every
  // rebuild, since each new engine loads its page list the same way.
  const engineReady = useRef(false);
  // The leaf list the engine's pages were last built from. Until this matches
  // the current one, the engine's page indices mean something different from
  // the app's and must not be commanded.
  const loadedLeaves = useRef<readonly unknown[] | null>(null);
  const [renderedLeaves, setRenderedLeaves] = useState<React.ReactNode>(null);
  // Bumped once the engine has been built, so reconciliation runs in a later
  // commit — by which point `loadFromHTML` has started the renderer and a
  // `flip` will actually play.
  const [engineGeneration, setEngineGeneration] = useState(0);

  // Collects each leaf's real DOM node via a cloned ref, the way upstream
  // does, but by index rather than by appending. Runs only when the leaf
  // structure itself changes — see the `leaves` prop doc above.
  useEffect(() => {
    leafElements.current = new Array(leaves.length).fill(null);
    setRenderedLeaves(
      React.Children.map(children, (child, index) =>
        React.cloneElement(
          child as React.ReactElement<{ ref?: React.Ref<HTMLElement> }>,
          {
            ref: (node: HTMLElement | null) => {
              leafElements.current[index] = node;
            },
          }
        )
      )
    );
    // `children` deliberately excluded: it is a new array on every render,
    // and `leaves` is this effect's real dependency (see the prop doc).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaves]);

  // Builds the engine, and hands it the new page list whenever the leaves
  // change. The list it is given must be exactly the nodes React is rendering
  // now and nothing else: `HTMLUI.updateItems` empties its own container with
  // `innerHTML = ''` and re-appends only what it was handed, so a list that
  // has drifted from React's children silently drops leaves out of the
  // document while React still believes they are mounted. Keeping
  // `leafElements` indexed rather than appended is what makes that list
  // trustworthy — see its declaration above.
  useEffect(() => {
    const container = containerRef.current;
    const items = leafElements.current;
    // Every leaf must have reported its node. A partial list would be taken
    // by the engine as the whole book.
    if (!container || items.length !== leaves.length) return;
    if (items.some((item) => item === null)) return;
    const elements = items as HTMLElement[];

    if (pageFlip.current) {
      // Reloading the page list re-seats the engine on the page it was
      // already showing and emits a `flip` saying so. That describes the
      // reload, not a turn the child made, so it is claimed as a commanded
      // settle — left unclaimed it reports as direct manipulation and drags
      // the app's position back to wherever the engine happened to be,
      // which is how a newly written scene ended up several pages behind.
      expectedPageRef.current = pageFlip.current.getCurrentPageIndex();
      pageFlip.current.updateFromHtml(elements);
    } else {
        pageFlip.current = new PageFlip(container, {
          ...settings,
          startPage: page,
          // `page-flip`'s `SizeType` is a TS `const enum`: it inlines to
          // this exact string at compile time in the *engine's own*
          // package and is not re-exported as a runtime value, so it can't
          // be imported here — the plain string is what `Settings` compares
          // against regardless (page-flip/src/Settings.ts).
          size: "fixed" as FlipSetting["size"],
          minWidth: settings.width,
          maxWidth: settings.width,
          minHeight: settings.height,
          maxHeight: settings.height,
          autoSize: true,
          drawShadow: true,
          maxShadowOpacity: 0.5,
          flippingTime: 500,
          startZIndex: 0,
          // Click-to-flip stays off everywhere — see the module doc above.
          disableFlipByClick: true,
          clickEventForward: false,
        });
        pageFlip.current.on("flip", (e) => {
          const pageIndex = e.data as number;
          const meaning = classifyFlipEvent({
            pageIndex,
            expectedPage: expectedPageRef.current,
            engineReady: engineReady.current,
          });
          if (meaning === "settle") {
            expectedPageRef.current = null;
            engineReady.current = true;
            onSettleRef.current(pageIndex);
          } else if (meaning === "user-turn") {
            onUserTurnRef.current(pageIndex);
          }
        });
        expectedPageRef.current = page;
        engineReady.current = false;
        pageFlip.current.loadFromHTML(elements);
    }

    loadedLeaves.current = leaves;
    setEngineGeneration((generation) => generation + 1);
    // `settings` intentionally excluded: it is fixed for the lifetime of this
    // component — StoryBook remounts this component (via `key`) when layout
    // or motion preference changes rather than reconfiguring it in place.
    // `page`/`animate` are excluded too: wanting a different page must not
    // reload the engine's page list — that is the reconcile effect's job.
    // Only `page`'s value at build time matters here, as the seat the engine
    // opens on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderedLeaves, leaves]);

  // Moves the engine to the page the app wants. Runs after the build effect's
  // commit, so the renderer is started and a `flip` will actually play.
  useEffect(() => {
    const engine = pageFlip.current;
    if (!engine) return;
    // A scene written while the child is reading gives the app its new page
    // before the engine has been handed the leaves that page belongs to.
    // Commanding it now would name a page the engine does not have; it
    // clamps to its last one and announces that as a turn, which reads as
    // the child having flipped backwards. The build effect above bumps
    // `engineGeneration` once the lists agree, bringing this straight back.
    if (loadedLeaves.current !== leaves) return;
    if (engine.getCurrentPageIndex() === page) return;
    expectedPageRef.current = page;
    if (animate) engine.flip(page);
    else engine.turnToPage(page);
  }, [page, animate, engineGeneration, leaves]);

  useEffect(() => {
    return () => {
      pageFlip.current?.off("flip");
      pageFlip.current?.destroy();
      pageFlip.current = null;
    };
  }, []);

  return (
    <div ref={containerRef} className={className}>
      {renderedLeaves}
    </div>
  );
}

export default PageFlipBook;
