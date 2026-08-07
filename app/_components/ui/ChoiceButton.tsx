import type { ComponentProps, ReactNode } from "react";

type ChoiceButtonProps = {
  /** The position marker in its capsule. Omit for a choice with no number. */
  index?: number;
  hint?: ReactNode;
  selected?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<"button">, "className" | "children">;

/**
 * The child's choice at the end of every scene — the core interaction, and
 * the one control that gets the bounce easing, because it is their own action.
 * 64px minimum height: this is a tap target on a shared tablet.
 */
export default function ChoiceButton({
  index,
  hint,
  selected = false,
  className = "",
  children,
  ...rest
}: ChoiceButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={[
        "flex w-full min-h-16 items-center gap-4 rounded-lg border-2 px-5 py-4 text-left",
        "transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-bounce",
        "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] active:shadow-hairline",
        "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:active:scale-100",
        selected
          ? "border-terracotta-3 bg-terracotta-3 text-ink-on-dark shadow-card"
          : "border-paper-4 bg-paper-0 text-ink-1 shadow-raised hover:border-terracotta-2 hover:shadow-card",
        className,
      ].join(" ")}
      {...rest}
    >
      {index != null ? (
        <span
          aria-hidden="true"
          className={[
            "grid size-[34px] shrink-0 place-items-center rounded-pill font-display text-md leading-none font-bold",
            selected
              ? "bg-paper-0/20 text-ink-on-dark"
              : "bg-paper-2 text-terracotta-3",
          ].join(" ")}
        >
          {index}
        </span>
      ) : null}
      <span className="flex-1">
        <span className="block font-display text-md leading-snug font-semibold tracking-display">
          {children}
        </span>
        {hint ? (
          <span
            className={[
              "mt-[3px] block font-body text-xs leading-snug",
              selected ? "text-paper-0/80" : "text-ink-3",
            ].join(" ")}
          >
            {hint}
          </span>
        ) : null}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={[
          "shrink-0",
          selected ? "text-ink-on-dark" : "text-terracotta-3",
        ].join(" ")}
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
