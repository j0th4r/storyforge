"use client";

import { useEffect, useState } from "react";
import type { LeafLayout } from "./leaf-book";

// Matches the `lg` breakpoint the rest of the reading surface already turns
// on (Story Paths collapses to a disclosure below it, the two-column layout
// becomes one column below it).
const SPREAD_MEDIA_QUERY = "(min-width: 1024px)";

/**
 * The book's layout, above or below the tablet breakpoint (CONTEXT.md,
 * `LeafLayout`). Shared between `StoryBook` (which needs it to derive the
 * book's leaves) and `StoryGame` (which needs it to know whether choices
 * belong on the facing Leaf or below the book) — each call independently
 * derives the same value from the same media query, rather than one
 * threading it down as a prop, so the two can never disagree about which
 * leaf model is in play.
 */
export function useBookLayout(): LeafLayout {
  const [layout, setLayout] = useState<LeafLayout>("spread");

  useEffect(() => {
    const query = window.matchMedia(SPREAD_MEDIA_QUERY);
    const update = () => setLayout(query.matches ? "spread" : "single");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return layout;
}
