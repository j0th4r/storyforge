import type { ComponentProps, ElementType, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

// Solid fills lighten one step on hover and darken to the -active step on
// press. Outline and ghost never take a colored border — a hairline on paper
// does the work, and the label carries the brand color instead.
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-terracotta-3 text-ink-on-dark shadow-raised hover:bg-terracotta-2 hover:shadow-card active:bg-terracotta-4 active:shadow-hairline disabled:bg-paper-4 disabled:text-ink-4",
  secondary:
    "border-transparent bg-olive-3 text-ink-on-dark shadow-raised hover:bg-olive-2 hover:shadow-card active:bg-olive-4 active:shadow-hairline disabled:bg-paper-4 disabled:text-ink-4",
  outline:
    "border-paper-4 bg-transparent text-terracotta-3 hover:border-terracotta-2 hover:bg-paper-0 hover:text-terracotta-4 hover:shadow-raised disabled:border-paper-3 disabled:text-ink-4",
  ghost:
    "border-transparent bg-transparent text-terracotta-3 hover:text-terracotta-4 disabled:text-ink-4",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-xs",
  md: "px-[22px] py-3 text-sm",
  lg: "px-[30px] py-4 text-md",
};

type ButtonOwnProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** All-caps with wide tracking. Outline buttons take it by default. */
  caps?: boolean;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
};

type ButtonProps<T extends ElementType> = ButtonOwnProps & {
  as?: T;
} & Omit<ComponentProps<T>, keyof ButtonOwnProps | "as">;

export default function Button<T extends ElementType = "button">({
  as,
  variant = "primary",
  size = "md",
  caps = variant === "outline",
  fullWidth = false,
  className = "",
  children,
  ...rest
}: ButtonProps<T>) {
  const Tag = (as ?? "button") as ElementType;
  return (
    <Tag
      className={[
        "inline-flex items-center justify-center gap-2 rounded-sm border font-display font-bold leading-none no-underline",
        "transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out-soft",
        // The lift is the affordance; the press returns it and shrinks a
        // fraction, so no state is signalled by color alone.
        "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]",
        "disabled:cursor-not-allowed disabled:shadow-none disabled:hover:translate-y-0 disabled:active:scale-100",
        caps ? "tracking-label uppercase" : "tracking-display",
        fullWidth ? "w-full" : "w-auto",
        SIZES[size],
        VARIANTS[variant],
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </Tag>
  );
}
