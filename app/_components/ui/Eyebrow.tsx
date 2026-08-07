import type { ElementType, ReactNode } from "react";

const TONES = {
  olive: "text-olive-3",
  muted: "text-ink-3",
  heading: "text-terracotta-3",
  hint: "text-ink-4",
} as const;

type EyebrowProps = {
  tone?: keyof typeof TONES;
  as?: ElementType;
  className?: string;
  children: ReactNode;
  "aria-hidden"?: boolean | "true" | "false";
  id?: string;
};

/**
 * The wide-tracked all-caps utility label: category names above a heading,
 * "Coming soon", the scene label on a book page. Olive by default, because
 * an eyebrow is structure rather than a heading and terracotta is reserved.
 */
export default function Eyebrow({
  tone = "olive",
  as: Tag = "span",
  className = "",
  children,
  ...rest
}: EyebrowProps) {
  return (
    <Tag
      className={[
        "font-body text-2xs leading-none font-bold tracking-label uppercase",
        TONES[tone],
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </Tag>
  );
}
