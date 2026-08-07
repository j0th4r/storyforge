import StoriesLibrary from "../_components/StoriesLibrary";
import BandMarks from "../_components/ui/BandMarks";
import FloatingHeading from "../_components/ui/FloatingHeading";

export const metadata = {
  title: "My Shelf — StoryForge",
};

export default function StoriesPage() {
  return (
    <div className="flex-1">
      <main>
        {/* The same recessed band the home page opens its shelf with, so the
            two pages read as one sheet of paper. It sits behind the heading
            rather than behind each shelf: the library renders four ways
            (loading, error, empty, populated) and a Shelf with nothing in it
            renders nothing at all, so per-shelf bands would give a first-time
            reader a structurally different page from a returning one. The
            heading is always there.

            The marks are anchored to the page and not to their own pass
            through the viewport, because this band is the first thing on the
            page — and `--sf-range` is the ~45vh at which the band's lower edge
            clears the top of the screen, so none of the drift is spent below
            it, where there is nothing left to see. */}
        <section className="sf-paper relative overflow-clip bg-paper-3 py-24 [--sf-range:45vh]">
          <BandMarks anchor="page" />

          <div className="relative mx-auto w-full max-w-(--content-width) px-6 text-center sm:px-8">
            <FloatingHeading as="h1" scale="hero" anchor="page">
              My Shelf
            </FloatingHeading>
            <p className="mx-auto mt-4 max-w-(--measure-prose) text-md leading-body text-ink-3">
              Open any of them to read from the start, or pick up where you
              stopped.
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-(--content-width) px-6 pb-24 sm:px-8">
          <StoriesLibrary />
        </div>
      </main>
    </div>
  );
}
