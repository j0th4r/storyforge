import type { ComponentProps, ReactNode } from "react";

type CardProps = {
  /** Lifts and deepens its shadow on hover. Only for cards you can click. */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<"div">, "className" | "children">;

/**
 * Paper-0 fill, 8px radius, no border — the shadow does the separating.
 * Padding defaults to 20px and is overridden with a `p-*` class.
 */
export default function Card({
  interactive = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        "rounded-md bg-paper-0 p-5 shadow-card",
        "transition-[transform,box-shadow] duration-200 ease-out-soft",
        interactive ? "hover:-translate-y-0.5 hover:shadow-photo" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}
