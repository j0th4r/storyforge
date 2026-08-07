import Image from "next/image";

type SparkleProps = {
  className?: string;
  priority?: boolean;
  /**
   * Sparkle is scenery on most surfaces. Where he is only there to keep a
   * child company, he is hidden from screen readers rather than narrated.
   */
  decorative?: boolean;
};

/**
 * Sparkle, the dragon who writes the stories.
 *
 * The product's mascot and the voice of every generation state ("Sparkle is
 * writing your story…"). Drawn artwork, so he belongs to illustration rather
 * than to UI chrome — he is never a button, never a status, and never carries
 * information the copy does not already say.
 *
 * He breathes on the system's 16s decorative loop. That loop is on the image
 * itself so a Parallax wrapper can still own the element's transform.
 */
export default function Sparkle({
  className = "",
  priority = false,
  decorative = false,
}: SparkleProps) {
  return (
    <Image
      src="/illustrations/mascot.svg"
      alt={decorative ? "" : "Sparkle, the dragon who writes the stories"}
      aria-hidden={decorative || undefined}
      width={578}
      height={1011}
      priority={priority}
      className={`sf-drift-loop block h-auto w-full ${className}`}
    />
  );
}
