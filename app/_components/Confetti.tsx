"use client";

import { useMemo } from "react";

const COLORS = [
  "#fbbf24", // amber-400
  "#818cf8", // indigo-400
  "#c084fc", // purple-400
  "#34d399", // emerald-400
  "#38bdf8", // sky-400
  "#f472b6", // pink-400
];

/**
 * A one-shot celebratory confetti burst. Purely decorative, so it is hidden
 * from assistive tech and disabled by the reduced-motion rules in globals.css.
 */
export default function Confetti({ count = 80 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const left = Math.random() * 100;
        const drift = (Math.random() - 0.5) * 240;
        return {
          id: i,
          left,
          drift,
          delay: Math.random() * 0.6,
          duration: 2.6 + Math.random() * 1.8,
          size: 8 + Math.random() * 8,
          color: COLORS[i % COLORS.length],
          round: Math.random() > 0.5,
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
              animation: `sf-confetti-fall ${p.duration}s var(--ease-out-quint) ${p.delay}s forwards`,
              "--sf-x": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
