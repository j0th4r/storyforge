"use client";

import { useMemo } from "react";

// Autumn-leaf confetti, in the palette's own accents. Teal and gold are
// allowed here because this is decoration beside illustration rather than UI
// chrome — nothing on this list is a control color.
const COLORS = [
  "#E0A038", // gold-2
  "#F3DDA9", // gold-1
  "#96A448", // olive-2
  "#CBD39A", // olive-1
  "#DE7C3C", // terracotta-2
  "#8CCAC4", // teal-2
];

function seededValue(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43_758.5453;
  return value - Math.floor(value);
}

/**
 * A one-shot celebratory confetti burst. Purely decorative, so it is hidden
 * from assistive tech and disabled by the reduced-motion rules in globals.css.
 */
export default function Confetti({ count = 80 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const left = seededValue(i * 6 + 1) * 100;
        const drift = (seededValue(i * 6 + 2) - 0.5) * 240;
        return {
          id: i,
          left,
          drift,
          delay: seededValue(i * 6 + 3) * 0.6,
          duration: 2.6 + seededValue(i * 6 + 4) * 1.8,
          size: 8 + seededValue(i * 6 + 5) * 8,
          color: COLORS[i % COLORS.length],
          round: seededValue(i * 6 + 6) > 0.5,
        };
      }),
    [count]
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size * 1.3}px`,
              backgroundColor: p.color,
              borderRadius: p.round ? "9999px" : "2px",
              animation: `sf-fall ${p.duration}s var(--ease-out-soft) ${p.delay}s forwards`,
              "--sf-x": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
