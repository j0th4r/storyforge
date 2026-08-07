import type { ReactNode } from "react";

type RibbonBadgeProps = {
  tone?: "terracotta" | "olive";
  className?: string;
  children: ReactNode;
};

/**
 * Stands in for the comp's hand-lettered arched banner. No mark was supplied
 * with the source design, so this is the type lockup only — do not draw a
 * logo here.
 */
export default function RibbonBadge({
  tone = "terracotta",
  className = "",
  children,
}: RibbonBadgeProps) {
  return (
    <div
      className={[
        "inline-flex items-center justify-center rounded-pill px-8 py-2.5 font-display text-lg leading-none font-bold tracking-display shadow-raised",
        tone === "olive"
          ? "border border-transparent bg-olive-3 text-ink-on-dark"
          : "border border-paper-4 bg-paper-0 text-terracotta-3",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}
