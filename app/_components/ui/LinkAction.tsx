import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type LinkActionProps = {
  /** All-caps with wide tracking, as the comp's small utility links are set. */
  caps?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<typeof Link>, "className" | "children">;

/**
 * The small utility link: bold, 12px, terracotta, underlining on hover.
 * Anything larger or more emphatic is a Button.
 */
export default function LinkAction({
  caps = true,
  className = "",
  children,
  ...rest
}: LinkActionProps) {
  return (
    <Link
      className={[
        "inline-block font-body text-xs font-bold leading-snug text-terracotta-3 no-underline",
        "transition-colors duration-200 ease-out-soft",
        "hover:text-terracotta-4 hover:underline hover:underline-offset-[3px]",
        caps ? "tracking-label uppercase" : "tracking-normal",
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </Link>
  );
}
