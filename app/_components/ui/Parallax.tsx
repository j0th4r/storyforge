import type { ReactNode } from "react";

type ParallaxProps = {
  /**
   * How far, in pixels, this layer drifts against the scroll.
   *
   * Positive sits the layer *deeper* — it lags the page, the way something
   * pressed into the paper would. Negative *lifts* it — it leads the page, the
   * way something standing on top of the paper would. Keep it small: this
   * system's job is to say "these are objects on a sheet", not "this is a
   * camera move".
   */
  depth?: number;
  /**
   * Which scroll the drift is measured against.
   *
   * `view` uses the element's own pass through the viewport, and is right for
   * anything below the fold. `page` uses the document scroll instead, so a
   * layer already on screen at load starts at exactly its rest position rather
   * than mid-animation; set `--sf-range` on it or an ancestor to the point
   * where the layer leaves the screen, so no range is spent out of sight.
   *
   * `enter` is `view` for layers near the end of the document. A `view` range
   * runs the element's height *plus a viewport*, so a layer with less than
   * that much page left below it stops partway and never reaches the depth it
   * was given. `enter` measures against the element alone and so always
   * completes — at the cost of running over a shorter stretch of scroll, which
   * makes it the wrong choice anywhere `view` already fits.
   */
  anchor?: "view" | "page" | "enter";
  className?: string;
  children: ReactNode;
} & Omit<React.ComponentPropsWithoutRef<"div">, "style" | "className">;

/**
 * A depth layer on the paper.
 *
 * Implemented with CSS scroll-driven animation (`animation-timeline`), so the
 * drift runs off the main thread and there is no scroll listener anywhere in
 * the page. Browsers without it — and anyone who asked for reduced motion —
 * simply get the layer at rest, which is the composition as designed.
 *
 * Narrow screens are deliberately flat. The decorative layers are positioned
 * against the margins the desktop composition has and a phone does not, so
 * they are hidden rather than drifted there. If a small screen is ever to have
 * depth it needs a composition of its own — unhiding this one puts drifting
 * marks through the text.
 *
 * A layer only reads as depth if it out-travels the page by enough to notice.
 * Under a few percent of the scroll it covers, the drift is real, measurable,
 * and invisible — so check the differential, not the pixel count.
 */
const ANCHOR_CLASS: Record<NonNullable<ParallaxProps["anchor"]>, string> = {
  view: "sf-parallax",
  page: "sf-parallax-page",
  enter: "sf-parallax-enter",
};

export default function Parallax({
  depth = 24,
  anchor = "view",
  className = "",
  children,
  ...rest
}: ParallaxProps) {
  return (
    <div
      {...rest}
      className={[ANCHOR_CLASS[anchor], className]
        .filter(Boolean)
        .join(" ")}
      style={{ "--sf-depth": `${depth}px` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
