type ProgressTrailProps = {
  total: number;
  /** 1-based position. */
  current: number;
  label?: string;
  className?: string;
};

/**
 * Position, never score. The label is written in book terms ("Question three",
 * "Scene 3") and the dots are the only quantity shown — no percentages, no
 * streaks, nothing to win.
 */
export default function ProgressTrail({
  total,
  current,
  label,
  className = "",
}: ProgressTrailProps) {
  return (
    <div className={["flex items-center gap-3", className].join(" ")}>
      <span className="font-body text-2xs leading-none font-bold tracking-label uppercase text-ink-3">
        {label ?? `Scene ${current}`}
      </span>
      <span aria-hidden="true" className="flex items-center gap-2">
        {Array.from({ length: total }).map((_, i) => {
          const done = i < current - 1;
          const now = i === current - 1;
          return (
            <span
              key={i}
              className={[
                "rounded-pill transition-all duration-200 ease-out-soft",
                now ? "size-3 bg-terracotta-3" : "size-2",
                done ? "bg-olive-2" : now ? "" : "bg-paper-4",
              ].join(" ")}
            />
          );
        })}
      </span>
    </div>
  );
}
