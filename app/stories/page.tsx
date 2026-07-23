import StoriesLibrary from "../_components/StoriesLibrary";

export const metadata = {
  title: "My Stories - StoryForge",
};

export default function StoriesPage() {
  return (
    <div className="flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <main className="mx-auto w-full max-w-4xl">
        <div>
          <p className="font-bold text-indigo-500">StoryForge</p>
          <h1 className="font-display text-4xl font-bold text-indigo-950">
            My Stories
          </h1>
        </div>
        <p className="mt-3 max-w-2xl text-slate-600">
          Your child&rsquo;s answers and story text are saved only in this
          browser, on this device.
        </p>
        <StoriesLibrary />
      </main>
    </div>
  );
}
