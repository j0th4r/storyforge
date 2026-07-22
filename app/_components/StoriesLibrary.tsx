"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BranchingStory } from "../_lib/branching-story";
import { readStoryLibrary } from "../_lib/story-library";

type LibraryState =
  | { status: "loading"; stories: [] }
  | { status: "ready"; stories: BranchingStory[] }
  | { status: "error"; stories: [] };

export default function StoriesLibrary() {
  const [state, setState] = useState<LibraryState>({
    status: "loading",
    stories: [],
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      let storage: Storage;
      try {
        storage = window.localStorage;
      } catch {
        setState({ status: "error", stories: [] });
        return;
      }

      const result = readStoryLibrary(storage);
      if (!result.ok) {
        setState({ status: "error", stories: [] });
        return;
      }

      setState({
        status: "ready",
        stories: [...result.stories].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      });
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  if (state.status === "loading") {
    return (
      <p aria-live="polite" className="mt-8 text-center text-slate-600">
        Opening My Stories...
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mt-8 rounded-lg border border-amber-300 bg-amber-50 p-5 text-center">
        <p role="alert" className="font-semibold text-amber-950">
          My Stories cannot be read in this browser right now.
        </p>
        <Link
          href="/play/magical-kingdom"
          className="mt-4 inline-flex rounded-full bg-amber-400 px-6 py-3 font-bold text-indigo-950"
        >
          Start a new story
        </Link>
      </div>
    );
  }

  if (state.stories.length === 0) {
    return (
      <div className="mt-8 text-center">
        <p className="text-lg text-slate-600">
          Your saved adventures will appear here.
        </p>
        <Link
          href="/play/magical-kingdom"
          className="mt-5 inline-flex rounded-full bg-amber-400 px-6 py-3 font-bold text-indigo-950 shadow-md"
        >
          Start a new story
        </Link>
      </div>
    );
  }

  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2">
      {state.stories.map((story) => (
        <li key={story.id}>
          <Link
            href={`/play/${story.category}?story=${encodeURIComponent(story.id)}`}
            className="block h-full rounded-lg border-2 border-indigo-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            <p className="[overflow-wrap:anywhere] font-display text-xl font-bold text-indigo-950">
              {story.title}
            </p>
            <p className="mt-2 text-sm font-semibold text-indigo-600">
              Magical Kingdom
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
