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
 * - No click-forwarding settings, no drag/orientation-related event props —
 *   this repo does not yet turn pages by anything but the two buttons below
 *   the book, so none of that surface is wired up.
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
  "width" | "height" | "showCover" | "usePortrait" | "startPage"
>;

export type PageFlipBookHandle = {
  getPageFlip: () => PageFlip | null;
};

type Props = {
  /** Identifies the leaf structure this book should show. A new reference
   *  here means the leaf list itself changed — a scene written, a jump, a
   *  Rewrite — and the engine is reloaded. Anything else (the app moving the
   *  displayed position) leaves this the same reference and does not touch
   *  the engine's page list. */
  leaves: readonly unknown[];
  settings: PageFlipEngineSettings;
  /** Fired whenever the engine settles on a page — whether that settling was
   *  commanded by this app (`turnToPage` / `flip`) or, in principle, started
   *  some other way. `StoryBook` never uses this to move its own position:
   *  the app's displayed position is the only source of truth for what is on
   *  screen, so a re-seat's own flip event has nothing to feed back into.
   *  It exists purely so `StoryBook` can tell when a commanded turn has
   *  actually landed, to move focus at the right moment. */
  onSettle: (pageIndex: number) => void;
  className?: string;
  children: React.ReactNode;
};

const PageFlipBook = forwardRef<PageFlipBookHandle, Props>(
  function PageFlipBook({ leaves, settings, onSettle, className, children }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const leafElements = useRef<HTMLElement[]>([]);
    const pageFlip = useRef<PageFlip | null>(null);
    const onSettleRef = useRef(onSettle);
    onSettleRef.current = onSettle;
    const [renderedLeaves, setRenderedLeaves] = useState<React.ReactNode>(null);

    useImperativeHandle(ref, () => ({
      getPageFlip: () => pageFlip.current,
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
          // Buttons only: no direct manipulation is wired up yet.
          useMouseEvents: false,
          showPageCorners: false,
          disableFlipByClick: true,
          clickEventForward: false,
          mobileScrollSupport: false,
          swipeDistance: 0,
        });
        pageFlip.current.on("flip", (e) => onSettleRef.current(e.data as number));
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
