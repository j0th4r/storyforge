import type { ReactNode } from "react";

type PhotoFrameProps = {
  /** Resting rotation in degrees. Straightens to 0 on hover. */
  tilt?: number;
  caption?: ReactNode;
  className?: string;
  children: ReactNode;
};

/**
 * A taped-in print: a 9px paper border, a faint hairline, a warm drop shadow
 * and a degree or two of rotation. Straightening on hover is the small
 * "picked up" delight the system allows itself.
 */
export default function PhotoFrame({
  tilt = -1,
  caption,
  className = "",
  children,
}: PhotoFrameProps) {
  return (
    <figure
      className={[
        "group m-0 inline-block max-w-full border border-paper-3 bg-paper-0 p-[var(--frame-photo)] shadow-photo",
        caption ? "pb-5" : "",
        // Driven through a custom property rather than an inline `rotate`, so
        // the hover rule can still win the cascade and straighten the print.
        "rotate-(--sf-tilt) hover:rotate-none",
        "transition-[rotate,box-shadow] duration-400 ease-out-soft hover:shadow-float",
        className,
      ].join(" ")}
      style={{ "--sf-tilt": `${tilt}deg` } as React.CSSProperties}
    >
      <div className="relative overflow-hidden leading-none">{children}</div>
      {caption ? (
        <figcaption className="mt-3 text-center text-xs leading-snug text-ink-3">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
