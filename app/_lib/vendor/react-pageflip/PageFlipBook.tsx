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

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { PageFlip, type FlipSetting } from "page-flip";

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

export type PageFlipBookHandle = {
  /** The engine's own current page index, or null before it has mounted. */
  getCurrentPageIndex: () => number | null;
  /** Re-seats the engine on a page instantly, with no flip animation. */
  turnToPage: (pageIndex: number) => void;
  /** Turns the engine to a page with its flip animation. */
  flip: (pageIndex: number) => void;
};

type Props = {
  /** Identifies the leaf structure this book should show. A new reference
   *  here means the leaf list itself changed — a scene written, a jump, a
   *  Rewrite — and the engine is reloaded. Anything else (the app moving the
   *  displayed position) leaves this the same reference and does not touch
   *  the engine's page list. */
  leaves: readonly unknown[];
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

const PageFlipBook = forwardRef<PageFlipBookHandle, Props>(
  function PageFlipBook(
    { leaves, settings, onSettle, onUserTurn, className, children },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const leafElements = useRef<HTMLElement[]>([]);
    const pageFlip = useRef<PageFlip | null>(null);
    const onSettleRef = useRef(onSettle);
    onSettleRef.current = onSettle;
    const onUserTurnRef = useRef(onUserTurn);
    onUserTurnRef.current = onUserTurn;
    // The page index the app last commanded, or null once that command has
    // settled. Starts at `settings.startPage`: the engine loads onto that
    // page itself, and if its setup fires a `flip` event of its own for it
    // before any real command, that event should still read as settled
    // rather than as a child-initiated turn.
    const expectedPageRef = useRef<number | null>(settings.startPage);
    const [renderedLeaves, setRenderedLeaves] = useState<React.ReactNode>(null);

    useImperativeHandle(ref, () => ({
      getCurrentPageIndex: () => pageFlip.current?.getCurrentPageIndex() ?? null,
      turnToPage: (pageIndex: number) => {
        expectedPageRef.current = pageIndex;
        pageFlip.current?.turnToPage(pageIndex);
      },
      flip: (pageIndex: number) => {
        expectedPageRef.current = pageIndex;
        pageFlip.current?.flip(pageIndex);
      },
    }));

    // Collects each leaf's real DOM node via a cloned ref, the way upstream
    // does. Runs only when the leaf structure itself changes — see the
    // `leaves` prop doc above.
    useEffect(() => {
      leafElements.current = [];
      setRenderedLeaves(
        React.Children.map(children, (child) =>
          React.cloneElement(
            child as React.ReactElement<{ ref?: React.Ref<HTMLElement> }>,
            {
              ref: (node: HTMLElement | null) => {
                if (node) leafElements.current.push(node);
              },
            }
          )
        )
      );
      // `children` deliberately excluded: it is a new array on every render,
      // and `leaves` is this effect's real dependency (see the prop doc).
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leaves]);

    useEffect(() => {
      if (leafElements.current.length === 0 || !containerRef.current) return;

      if (!pageFlip.current) {
        pageFlip.current = new PageFlip(containerRef.current, {
          ...settings,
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
          if (expectedPageRef.current === pageIndex) {
            expectedPageRef.current = null;
            onSettleRef.current(pageIndex);
          } else {
            onUserTurnRef.current(pageIndex);
          }
        });
        pageFlip.current.loadFromHTML(leafElements.current);
      } else {
        pageFlip.current.updateFromHtml(leafElements.current);
      }
      // `settings` intentionally excluded: the engine is constructed once
      // per mount (see the module doc above) — StoryBook remounts this
      // component instead of reconfiguring it in place.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [renderedLeaves]);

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
);

export default PageFlipBook;
