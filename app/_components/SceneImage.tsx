"use client";

import Image from "next/image";

/**
 * A single scene's illustration slot. The hand-drawn static SVG paints
 * immediately on first paint — no spinner, skeleton, or empty box — and when a
 * bespoke generated image arrives it gently crossfades in over the SVG. On
 * failure or timeout the bespoke image simply never arrives and the SVG stands,
 * so success and failure share one code path.
 */
export default function SceneImage({
  svgSrc,
  alt,
  bespoke,
}: {
  svgSrc: string;
  alt: string;
  bespoke: string | null;
}) {
  return (
    <div className="sf-paper flex justify-center overflow-hidden bg-paper-2 p-6">
      <div className="relative overflow-hidden rounded-md transition-transform duration-400 ease-out-soft group-hover:scale-[1.03]">
        <Image
          src={svgSrc}
          alt={alt}
          width={480}
          height={280}
          className="h-auto max-h-64 w-auto"
        />
        {bespoke && (
          // Plain <img>: the source is an ephemeral base64 data URI, so Next's
          // image optimizer has nothing to fetch or cache.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bespoke}
            alt={alt}
            className="sf-drift-in absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>
    </div>
  );
}
