/**
 * The geometry of Standing Type: a heading built as a stack of identical
 * copies of its own letters, each one nearer the reader than the last, so the
 * word reads as a shape cut out of the paper several sheets thick rather than
 * as ink printed on it.
 *
 * Two numbers describe the whole stack. `z` is how far toward the reader a
 * sheet sits, and `face` is how much of the heading's terracotta that sheet
 * carries, as a percentage against paper. The frontmost sheet is the word
 * itself and is always undiluted terracotta; the sheets behind it are the cut
 * edge, fading into paper as they recede. Nothing here knows what a color is —
 * `face` is fed to `color-mix` against the design tokens, so the ramp follows
 * the palette rather than duplicating it.
 *
 * Layer count is a legibility budget, not a taste knob. The sheets have to sit
 * closer together than the eye can separate them or the edge reads as stripes;
 * `standing-type.test.ts` pins that threshold at 1.5px, which is what ties the
 * default count to the default depth. Deepen the slab and the count has to
 * rise with it.
 */

/** Sheets in the stack. Ten over the default depth keeps gaps at ~1.3px. */
export const STANDING_TYPE_LAYER_COUNT = 10;

/** How far the frontmost sheet stands off the paper, in pixels. */
export const STANDING_TYPE_DEPTH = 12;

export type StandingTypeLayer = {
  /** Pixels toward the reader. 0 sits flat on the paper. */
  z: number;
  /**
   * Percentage of the heading's terracotta in this sheet, the remainder being
   * paper. 100 is the face the child reads; 0 is the deepest cut edge.
   */
  face: number;
};

type StandingTypeOptions = {
  count?: number;
  depth?: number;
};

export function standingTypeLayers({
  count = STANDING_TYPE_LAYER_COUNT,
  depth = STANDING_TYPE_DEPTH,
}: StandingTypeOptions = {}): StandingTypeLayer[] {
  if (count < 1) return [];

  // A stack of one is just the face, and has no edge to ramp across — which
  // is also what keeps the divisor below off zero.
  if (count === 1) return [{ z: depth, face: 100 }];

  const lastIndex = count - 1;

  return Array.from({ length: count }, (_, i) => ({
    z: (depth * i) / lastIndex,
    face: (100 * i) / lastIndex,
  }));
}
