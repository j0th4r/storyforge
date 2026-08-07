import type { ReactNode } from "react";

type BookCoverCardProps = {
  /** Optional caption printed on the mat itself, in reversed caps. */
  title?: ReactNode;
  className?: string;
  children: ReactNode;
};

/**
 * A cover matted in olive: a 7px frame directly around the artwork, square
 * corners, no radius. This is the one frame in the system that never rounds —
 * a book mat is cut, not moulded.
 */
export default function BookCoverCard({
  title,
  className = "",
  children,
}: BookCoverCardProps) {
  return (
    <div
      className={[
        "w-[150px] shrink-0 bg-olive-3 p-[var(--frame-book)] shadow-card",
        "transition-[transform,box-shadow] duration-200 ease-out-soft",
        "group-hover:-translate-y-0.5 group-hover:shadow-photo",
        className,
      ].join(" ")}
    >
      <div className="bg-paper-0 leading-none">{children}</div>
      {title ? (
        <div className="pt-2 pb-0.5 text-center font-body text-2xs leading-snug font-bold tracking-label uppercase text-ink-on-dark">
          {title}
        </div>
      ) : null}
    </div>
  );
}
