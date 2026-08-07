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
   * `view` drives the drift from the element's own pass through the viewport,
   * and is right for anything below the fold. `hero` drives it from the page
   * scroll instead, so a layer that is already on screen at load starts at
   * exactly its rest position rather than mid-animation.
   */
  anchor?: "view" | "hero";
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
 */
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
      className={[
        anchor === "hero" ? "sf-parallax-hero" : "sf-parallax",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--sf-depth": `${depth}px` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
