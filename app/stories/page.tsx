import Link from "next/link";
import StoriesLibrary from "../_components/StoriesLibrary";

export const metadata = {
  title: "My Stories - StoryForge",
};

export default function StoriesPage() {
  return (
    <div className="flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <main className="mx-auto w-full max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-bold text-indigo-500">StoryForge</p>
            <h1 className="font-display text-4xl font-bold text-indigo-950">
              My Stories
            </h1>
          </div>
          <Link
            href="/play/magical-kingdom"
            className="rounded-full bg-amber-400 px-6 py-3 font-bold text-indigo-950 shadow-md transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            New story
          </Link>
        </div>
        <p className="mt-3 max-w-2xl text-slate-600">
          Stories and questionnaire answers are saved only in this browser.
        </p>
        <StoriesLibrary />
      </main>
    </div>
  );
}
