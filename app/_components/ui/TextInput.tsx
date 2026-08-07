import type { ComponentProps } from "react";

type TextInputProps = {
  invalid?: boolean;
  inputSize?: "md" | "lg";
  className?: string;
} & Omit<ComponentProps<"input">, "size" | "className">;

/**
 * A capsule field: paper fill, a hairline border that turns olive on focus,
 * and the field well inset. The gold focus ring comes from the global
 * :focus-visible rule, so it is never removed here.
 */
export default function TextInput({
  invalid = false,
  inputSize = "md",
  className = "",
  ...rest
}: TextInputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={[
        "w-full rounded-pill border bg-paper-0 font-body text-base leading-body text-ink-2 inset-shadow-field",
        "placeholder:text-ink-4",
        "transition-colors duration-200 ease-out-soft focus:border-olive-2",
        "disabled:bg-paper-2 disabled:text-ink-4",
        invalid ? "border-terracotta-3" : "border-paper-4",
        inputSize === "lg" ? "px-5 py-3.5" : "px-4 py-[11px]",
        className,
      ].join(" ")}
      {...rest}
    />
  );
}
