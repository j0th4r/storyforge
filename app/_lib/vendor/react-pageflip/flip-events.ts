/**
 * Deciding what one of the engine's `flip` events actually means.
 *
 * The engine fires the same `flip` event whatever moved it: a turn this
 * binding commanded, a drag or swipe the child made, and — the awkward one —
 * its own housekeeping. Loading a page list emits a `flip` for page 0 before
 * the engine honours `startPage`, and reloading one emits a `flip` for
 * whichever page it re-seats on. Neither is a turn anybody made.
 *
 * Getting this wrong is not cosmetic. Reporting setup noise as direct
 * manipulation tells the app the child turned the page, and the app —
 * correctly trusting the only channel direct manipulation has — moves its
 * position to match. That is how a book asked to open on the newest scene
 * opened on the cover instead, and how a scene written while reading landed
 * the child several pages behind it (docs/adr/0001-vendor-page-flip-binding.md;
 * plans/page-flip-book.md, "Ownership of position").
 *
 * Kept separate from the binding so this decision can be tested without a
 * DOM, the way `resolveBookLayout` is (`use-book-layout.ts`).
 */

export type FlipEventMeaning =
  /** A turn this binding asked for has landed. Move focus, not position. */
  | "settle"
  /** The child turned the page themselves. The app's position must follow. */
  | "user-turn"
  /** The engine talking about its own setup. Nothing happened. */
  | "ignore";

export function classifyFlipEvent({
  pageIndex,
  expectedPage,
  engineReady,
}: {
  /** The page the engine says it is now on. */
  pageIndex: number;
  /** The page this binding last commanded, or null if nothing is outstanding. */
  expectedPage: number | null;
  /** Whether this engine has taken its first seat since being built. */
  engineReady: boolean;
}): FlipEventMeaning {
  if (expectedPage === pageIndex) return "settle";
  // Before the engine has taken its first seat, anything it says is setup.
  // Claiming it as a turn would hand the app a position it never chose.
  if (!engineReady) return "ignore";
  return "user-turn";
}
