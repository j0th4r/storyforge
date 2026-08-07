import type { ElementType, ReactNode } from "react";

const SIZES = {
  md: "text-xl",
  lg: "text-2xl",
  xl: "text-3xl",
} as const;

type SectionHeadingProps = {
  size?: keyof typeof SIZES;
  as?: ElementType;
  className?: string;
  children: ReactNode;
  id?: string;
};

/**
 * Section headings are Title Case, set in the display face, in terracotta.
 * Never in the body sans — that is the one direction the type rule runs both
 * ways (and body copy never goes in the display face either).
 */
export default function SectionHeading({
  size = "lg",
  as: Tag = "h2",
  className = "",
  children,
  ...rest
}: SectionHeadingProps) {
  return (
    <Tag
      className={[
        "m-0 font-display font-semibold leading-snug tracking-display text-terracotta-3 text-pretty",
        SIZES[size],
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </Tag>
  );
}
