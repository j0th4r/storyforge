import Parallax from "./Parallax";

type BandMarksProps = {
  /**
   * `view` for a band below the fold, `page` for one the reader is already
   * looking at when the page loads. See Parallax's own note — a band near the
   * top on a `view` timeline is partway through its range before the reader
   * has scrolled at all, and renders visibly off its composed position.
   */
  anchor?: "view" | "page";
};

/**
 * The pair of drawn marks that sits in the margins of a recessed paper band.
 *
 * They lag the page by more than anything else in the composition, and that
 * lag is what makes the band read as pressed into the sheet rather than laid
 * on top of it. Decorative and `aria-hidden`: they carry no meaning, only
 * depth.
 *
 * The band they go in needs `overflow-clip` to keep them inside it — `clip`
 * and not `hidden`, which would make the band a scroll container and break the
 * view() timeline for everything inside it.
 *
 * One component and not two copies, because the glyphs, the depths, and the
 * margins they hang in are a single decision: a band that wants different
 * marks wants them everywhere, or it isn't the same band.
 */
export default function BandMarks({ anchor = "view" }: BandMarksProps) {
  return (
    <>
      <Parallax
        anchor={anchor}
        depth={64}
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-[4%] hidden font-display text-5xl leading-none text-paper-4 select-none md:block"
      >
        ❧
      </Parallax>
      <Parallax
        anchor={anchor}
        depth={52}
        aria-hidden="true"
        className="pointer-events-none absolute right-[5%] bottom-12 hidden font-display text-5xl leading-none text-paper-4 select-none md:block"
      >
        ❦
      </Parallax>
    </>
  );
}
