"use client";

import { useEffect, useState, type RefObject } from "react";
import { LEAF_DIMENSIONS } from "./leaf-geometry";
import type { LeafLayout } from "./leaf-book";

/**
 * Below this available width, a `spread` shrunk to fit would show a page
 * smaller than `single` mode's own native page — at that point `single`
 * mode (one page, not two shrunk ones) is the more readable layout. Set to
 * twice `LEAF_DIMENSIONS.single.width`, so switching to `spread` can never
 * show a smaller page than `single` would.
 */
export const SPREAD_MIN_WIDTH = LEAF_DIMENSIONS.single.width * 2;

function naturalWidth(layout: LeafLayout): number {
  return layout === "spread"
    ? LEAF_DIMENSIONS.spread.width * 2
    : LEAF_DIMENSIONS.single.width;
}

/**
 * Picks the layout and render scale for an available width, kept separate
 * from `useMeasuredBookLayout` so this decision — the one a wrong call would
 * actually be about — can be tested without a DOM or a `ResizeObserver`.
 *
 * `LEAF_DIMENSIONS`'s pixel boxes are sized to fit exactly
 * `SCENE_LEAF_WORD_CAPACITY` at a specific font size (`leaf-geometry.ts`),
 * and that font size is set by viewport-width Tailwind breakpoints, not by
 * `width` here — so fitting a narrow container is a uniform visual `scale`
 * applied on top of the engine's untouched natural-size layout, never a
 * change to the box width/height the engine and word-capacity math agree
 * on. Below `SPREAD_MIN_WIDTH` the fit is bad enough that `single` mode (a
 * bigger single page, rather than two shrunk ones) reads better instead.
 */
export function resolveBookLayout(width: number): {
  layout: LeafLayout;
  scale: number;
} {
  const layout: LeafLayout = width >= SPREAD_MIN_WIDTH ? "spread" : "single";
  const natural = naturalWidth(layout);
  const scale = natural > 0 ? Math.min(1, width / natural) : 1;
  return { layout, scale };
}

/**
 * The book's layout and the scale it must render at to fit the space its
 * container actually has (CONTEXT.md, `LeafLayout`). Shared between
 * `StoryBook` (which needs it to derive the book's leaves and size the page-
 * flip engine's rendering) and `StoryGame` (which needs it to know whether
 * choices belong on the facing Leaf or below the book) via `onLayoutChange`,
 * rather than each independently deriving it — a real measurement, unlike
 * the breakpoint check it replaces, can only be taken from one DOM node.
 *
 * `containerRef` must point at an ancestor whose size is set by its own
 * layout (a grid track, a flex basis), not sized to its content — the space
 * available to the book, not the book's own box — or the measurement would
 * just chase whatever the book last rendered at.
 */
export function useMeasuredBookLayout(
  containerRef: RefObject<HTMLElement | null>
): { layout: LeafLayout; scale: number } {
  const [state, setState] = useState<{ layout: LeafLayout; scale: number }>(
    () => resolveBookLayout(Infinity)
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function measure(width: number) {
      setState(resolveBookLayout(width));
    }

    measure(container.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) measure(entry.contentRect.width);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  return state;
}
