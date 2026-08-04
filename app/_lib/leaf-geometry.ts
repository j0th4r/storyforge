/**
 * Fixed pixel dimensions for a Leaf, one box per `LeafLayout`
 * (plans/page-flip-book.md, "Page geometry"). The flip engine takes a fixed
 * `width`/`height` per page and does not scale its content — sizing must
 * already fit the worst case a Scene can be, or the page-fit guard in
 * `leaf-book.ts` (`SCENE_LEAF_WORD_CAPACITY`) is lying about what actually
 * fits on screen.
 *
 * Both boxes are sized the same way that constant was: characters per line
 * from the box's content width and the storybook type scale's average glyph
 * advance, words per line from ~5.7 characters per English word including
 * its trailing space, lines from content height over line-height, then a
 * margin added for the parts of a Leaf that are not the prose paragraph —
 * the rule-and-label heading, the optional "You chose:" line, and the
 * optional "The End" mark.
 *
 * `spread` (desktop, >=1024px, `sm:` Tailwind step applies): content box
 * 480x820 at `font-story` 20px/40px (`sm:text-xl`/`sm:leading-10`), ~9.5px
 * average glyph advance -> ~50 characters, ~8.7 words per line, 20 lines.
 * 170 words (`SCENE_LEAF_WORD_CAPACITY`) needs ~20 lines, matching the
 * content height exactly by construction. `sm:p-9` padding (36px) and a
 * generous ~200px for the heading/decision/ending furniture are added on
 * top for the outer box.
 *
 * `single` (below 1024px, still using the `sm:` type step down to 640px and
 * the base step below it — sized for the larger `sm:` step, the worse case
 * for wrapping): a narrower 300px content width for phones -> ~32
 * characters, ~5.5 words per line, needing ~31 lines for 170 words, at the
 * same 40px line-height. `sm:p-9` padding plus the same ~200px furniture
 * margin.
 *
 * Both are estimates, not measurements — the same caveat
 * `SCENE_LEAF_WORD_CAPACITY` carries, for the same reason: there is no real
 * Leaf box to measure against until this file exists. Verify in a browser
 * against a 170-word scene before trusting these numbers at the edges.
 */
export const LEAF_DIMENSIONS = {
  spread: { width: 560, height: 1100 },
  single: { width: 380, height: 1500 },
} as const;
