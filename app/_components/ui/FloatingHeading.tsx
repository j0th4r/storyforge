import type { ElementType } from "react";
import Parallax from "./Parallax";
import { standingTypeLayers } from "../../_lib/standing-type";

/**
 * How far the heading leads the page as it scrolls. Negative in `Parallax`'s
 * signed scale: a word standing on the paper travels ahead of it.
 *
 * Kept above 30px deliberately. `Parallax` warns that a layer out-travelling
 * the page by under a few percent of the scroll it covers is real, measurable
 * and invisible — and at 16px this was inside that band, drifting without
 * anyone being able to see it.
 */
const FLOAT_DEPTH = 32;

/**
 * Three scales, and like the drop cap they are lettering rather than type —
 * deliberately off the heading ramp, sized to the room each one has.
 *
 * `hero` is the working default: a heading that owns its band, with nothing
 * competing for the line. `panel` is for one that shares its row — the
 * heading beside the reader preview, a shelf title beside its story count —
 * where the hero scale runs past its own measure before the second word.
 * `section` is the full-bleed showpiece, for a centred heading with nothing at
 * all beside it, and no call site takes it yet. Weights match what each
 * heading already used.
 */
const SCALES = {
  section: "text-[clamp(3rem,12vw,8rem)] font-semibold",
  hero: "text-[clamp(2.5rem,5vw,4.5rem)] font-bold",
  panel: "text-[clamp(1.75rem,3.2vw,2.75rem)] font-bold",
} as const;

type FloatingHeadingProps = {
  /**
   * Plain text only. Every sheet in the stack is a copy of this, so anything
   * with state, focus, or an event handler would exist ten times over — and a
   * heading that needs those has no business being extruded in the first
   * place.
   */
  children: string;
  scale?: keyof typeof SCALES;
  as?: ElementType;
  /** Passed through to `Parallax`, which documents the three in full. */
  anchor?: "view" | "page" | "enter";
  className?: string;
  id?: string;
};

/**
 * A heading in Standing Type: the word standing off the paper on its own cut
 * edge, drifting slightly ahead of the page as it scrolls.
 *
 * The drift is negative depth — the layer leads the page, the way something
 * standing on top of the paper does, rather than lagging it the way something
 * pressed into the sheet would.
 *
 * Where the browser has no scroll-driven animation the slab simply stands
 * still, and where the reader asked for reduced motion the same. Neither is a
 * degraded composition: the extrusion is geometry, not movement, and it is
 * the part that carries the effect. Only the float is motion, and only the
 * float is conditional.
 */
export default function FloatingHeading({
  children,
  scale = "hero",
  as: Tag = "h2",
  anchor = "view",
  className = "",
  ...rest
}: FloatingHeadingProps) {
  const layers = standingTypeLayers();
  const faceIndex = layers.length - 1;

  return (
    <Parallax depth={-FLOAT_DEPTH} anchor={anchor} className="sf-standing">
      <Tag
        className={[
          "m-0 font-display leading-[0.95] tracking-display text-terracotta-3 text-balance",
          SCALES[scale],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      >
        <span className="sf-standing-stack">
          {/* Flat on the paper, behind everything, and never read out. */}
          <span
            className="sf-standing-layer sf-standing-shadow"
            aria-hidden="true"
          >
            {children}
          </span>
          {layers.map((layer, i) => (
            <span
              key={layer.z}
              className="sf-standing-layer"
              // The face is the sheet a sighted reader sees on top, so it is
              // the one that carries the heading to everyone else too.
              aria-hidden={i === faceIndex ? undefined : "true"}
              style={{
                "--sf-z": `${layer.z}px`,
                color: `color-mix(in oklab, var(--color-terracotta-3) ${layer.face}%, var(--color-paper-4))`,
              } as React.CSSProperties}
            >
              {children}
            </span>
          ))}
        </span>
      </Tag>
    </Parallax>
  );
}
