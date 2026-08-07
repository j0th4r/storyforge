"use client";

import { useState } from "react";
import { getActivePath, type BranchingStory } from "../_lib/branching-story";
import Button from "./ui/Button";
import Eyebrow from "./ui/Eyebrow";
import SectionHeading from "./ui/SectionHeading";

/**
 * The map: a compact reference panel beside the book. It never competes with
 * the story for weight — small type, 5px radii, no fill except on the row
 * being read.
 */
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
      <div className="rounded-md bg-paper-0 p-5 shadow-card sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Eyebrow>Your map</Eyebrow>
            <SectionHeading size="md" className="mt-2">
              Your Story So Far
            </SectionHeading>
          </div>
          {path && (
            <span className="shrink-0 rounded-pill bg-paper-2 px-3 py-1 font-body text-xs leading-none font-bold tracking-label whitespace-nowrap uppercase text-ink-3">
              {readingScenePosition === null ? 0 : readingScenePosition + 1} of{" "}
              {path.length}
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          fullWidth
          onClick={() => setIsOpen((current) => !current)}
          aria-expanded={isOpen}
          aria-controls="story-so-far-list"
          className="mt-4 lg:hidden"
        >
          {isOpen ? "Hide your story so far" : "Show your story so far"}
        </Button>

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
          <p className="mt-4 text-base leading-body text-ink-2">
            Turn the pages of the book to read this path again.
          </p>
          {path ? (
            <ol className="mt-5 space-y-1" aria-label="Your story so far">
              {path.map((scene, index) => {
                const isCurrent = index === readingScenePosition;
                return (
                  <li
                    key={scene.id}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`min-w-0 rounded-sm border-2 p-3 ${
                      isCurrent
                        ? "border-terracotta-3 bg-paper-2"
                        : "border-transparent"
                    }`}
                  >
                    <span className="mb-1 flex items-baseline justify-between gap-1.5">
                      <Eyebrow
                        aria-hidden="true"
                        tone={isCurrent ? "heading" : "olive"}
                      >
                        {scene.isEnding
                          ? "End"
                          : index === 0
                            ? "Start"
                            : "Path"}
                      </Eyebrow>
                      {isCurrent && (
                        <Eyebrow tone="heading" className="shrink-0">
                          Here
                        </Eyebrow>
                      )}
                    </span>
                    <span
                      className={`block font-display text-base leading-snug font-semibold tracking-display [hyphens:auto] [overflow-wrap:break-word] text-pretty ${
                        isCurrent ? "text-ink-1" : "text-terracotta-3"
                      }`}
                    >
                      {scene.mapLabel}
                    </span>
                    {scene.incomingDecision && (
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-ink-3 [hyphens:auto] [overflow-wrap:break-word]">
                        {scene.incomingDecision}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-5 text-base leading-body text-ink-3">
              Your story so far is unavailable.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
