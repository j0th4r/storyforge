import StoriesLibrary from "../_components/StoriesLibrary";
import SectionHeading from "../_components/ui/SectionHeading";

export const metadata = {
  title: "My Shelf — StoryForge",
};

export default function StoriesPage() {
  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-(--content-width) px-6 pt-12 pb-24 sm:px-8">
        <div className="text-center">
          <SectionHeading size="xl" as="h1">
            My Shelf
          </SectionHeading>
          <p className="mx-auto mt-4 max-w-(--measure-prose) text-md leading-body text-ink-3">
            Open any of them to read from the start, or pick up where you
            stopped.
          </p>
        </div>
        <StoriesLibrary />
      </main>
    </div>
  );
}
