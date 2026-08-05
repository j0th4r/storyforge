"use client";

import { useState } from "react";
import { getActivePath, type BranchingStory } from "../_lib/branching-story";

export default function StoryPaths({
  story,
  readingScenePosition,
}: {
  story: BranchingStory;
  /**
   * The scene position the book has on display (`scenePositionInSpread`),
   * null while the child has flipped back to the Cover. Marks the row the
   * child is actually reading — which can trail behind `story.currentNodeId`
   * while they browse back through pages already read — rather than a
   * second, independently-derived notion of where they are.
   */
  readingScenePosition: number | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const path = getActivePath(story);

  return (
    <aside className="order-first lg:order-last lg:sticky lg:top-6 lg:self-start">
      <div className="rounded-lg border-2 border-indigo-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-500">
              Where you are
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-indigo-950 lg:text-2xl">
              Your Story So Far
            </h2>
          </div>
          {path && (
            <span className="rounded-full bg-sky-100 px-2 py-1 text-xs font-bold text-sky-700">
              {readingScenePosition === null ? 0 : readingScenePosition + 1} of{" "}
              {path.length} scenes
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          aria-expanded={isOpen}
          aria-controls="story-so-far-list"
          className="mt-3 w-full rounded-md border-2 border-indigo-200 px-3 py-2.5 text-sm font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 lg:hidden"
        >
          {isOpen ? "Hide your story so far" : "Show your story so far"}
        </button>
        {/* The aside is sticky, so a list taller than the viewport would pin
            its top and leave the last scenes permanently unreachable. Below
            lg the panel is collapsible and scrolls with the page instead.
            The height leaves room for the sticky top-6 offset and the panel
            header above this element. */}
        <div
          id="story-so-far-list"
          className={`${
            isOpen ? "block" : "hidden"
          } lg:block lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:px-1`}
        >
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Turn the pages of the book to read this path again.
          </p>
          {path ? (
            <ol className="mt-4 space-y-1" aria-label="Your story so far">
              {path.map((scene, index) => {
                const isCurrent = index === readingScenePosition;
                return (
                  <li
                    key={scene.id}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`min-w-0 rounded-md border-2 px-3 py-2.5 ${
                      isCurrent
                        ? "border-amber-400 bg-amber-50 text-indigo-950 shadow-sm"
                        : "border-transparent text-indigo-800"
                    }`}
                  >
                    <span className="mb-0.5 flex items-baseline justify-between gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`text-xs font-extrabold uppercase tracking-wide ${
                          isCurrent ? "text-amber-800" : "text-indigo-700"
                        }`}
                      >
                        {scene.isEnding
                          ? "End"
                          : index === 0
                            ? "Start"
                            : "Scene"}
                      </span>
                      {isCurrent && (
                        <span className="shrink-0 text-xs font-extrabold uppercase tracking-wide text-amber-700">
                          Here
                        </span>
                      )}
                    </span>
                    <span className="block font-bold leading-snug [hyphens:auto] [overflow-wrap:break-word] [text-wrap:pretty]">
                      {scene.mapLabel}
                    </span>
                    {scene.incomingDecision && (
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-indigo-600 [hyphens:auto] [overflow-wrap:break-word]">
                        {scene.incomingDecision}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-slate-600">
              Your story so far is unavailable.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
