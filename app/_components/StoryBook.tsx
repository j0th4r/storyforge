"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type BranchingStory } from "../_lib/branching-story";
import { highlightAnswers } from "../_lib/highlight";
import {
  findPageIndex,
  getBookPages,
  resolveSpread,
  turnPage,
  type BookPage,
  type PageTurn,
} from "../_lib/story-book";

function StoryText({
  text,
  answers,
}: {
  text: string;
  answers: Readonly<Record<string, string>>;
}) {
  const segments = highlightAnswers(text, answers);
  return (
    <p className="whitespace-pre-line text-lg leading-9 text-slate-800 sm:text-xl">
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark
            key={index}
            className="rounded-md bg-amber-100 px-1 font-bold text-amber-700"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </p>
  );
}

function SpreadPage({
  page,
  answers,
  pageRef,
}: {
  page: BookPage;
  answers: Readonly<Record<string, string>>;
  pageRef: React.Ref<HTMLElement>;
}) {
  const { scene } = page;
  const headingId = `scene-heading-${scene.id}`;

  return (
    // No `overflow-hidden`: a page holds one whole scene, and clipping story
    // text is the one thing this surface must never do.
    <article
      ref={pageRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      className="h-full scroll-mt-24 rounded-lg bg-white p-6 shadow-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700 sm:p-9"
    >
      {scene.incomingDecision && (
        <div className="mb-4 flex items-center gap-3">
          <span aria-hidden="true" className="h-px flex-1 bg-indigo-200" />
          <p className="max-w-[80%] [overflow-wrap:anywhere] text-center text-sm font-bold text-indigo-700">
            You chose: {scene.incomingDecision}
          </p>
          <span aria-hidden="true" className="h-px flex-1 bg-indigo-200" />
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2
          id={headingId}
          className="font-display text-sm font-bold uppercase text-indigo-600"
        >
          {scene.mapLabel}
        </h2>
        {scene.isEnding && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-700">
            The End
          </span>
        )}
      </div>
      <StoryText text={scene.text} answers={answers} />
    </article>
  );
}

/**
 * The reading surface: a two-page spread the child turns through. Turning
 * pages is reading only — it never moves the adventure and never writes to
 * storage, so this component owns nothing but which page is on display.
 *
 * The book keeps up with the adventure on its own: it turns to whichever scene
 * the adventure is on whenever that changes, and otherwise leaves the pages
 * where the child left them. The story game commands it declaratively — the
 * scene it has just written and the scene the child jumped to — and those
 * names decide whether focus travels to the page as well.
 */
export default function StoryBook({
  story,
  newSceneId,
  navigatedSceneId,
}: {
  story: BranchingStory;
  /** A scene Sparkle has just finished writing, or null. */
  newSceneId: string | null;
  /** A scene the child has just jumped to from Story Paths, or null. */
  navigatedSceneId: string | null;
}) {
  // A path that cannot be resolved falls back to the opening scene, so the
  // child is never left holding an empty book.
  const pages = useMemo(
    () => getBookPages(story) ?? getBookPages(story, story.rootNodeId) ?? [],
    [story]
  );
  // The book opens on the scene the adventure is on, which is always the last
  // page of the path it was mounted with.
  const [displayedPageIndex, setDisplayedPageIndex] = useState(
    () => Math.max(pages.length - 1, 0)
  );
  // Raised whenever the displayed spread changes, so focus can be moved after
  // the newly revealed page has rendered rather than during the same commit.
  // The nonce keeps two turns in the same direction distinct.
  const [focusRequest, setFocusRequest] = useState<{
    side: "left" | "right";
    scroll: "smooth" | "instant";
    nonce: number;
  } | null>(null);
  const leftPageRef = useRef<HTMLElement>(null);
  const rightPageRef = useRef<HTMLElement>(null);

  function requestFocus(
    scroll: "smooth" | "instant",
    side: "left" | "right" = "right"
  ) {
    setFocusRequest((current) => ({
      side,
      scroll,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }

  const [appliedSceneId, setAppliedSceneId] = useState(
    () => story.currentNodeId
  );

  // Adjusting state during render rather than in an effect: the page the
  // adventure moved to is known here, so turning to it in a follow-up pass
  // would render one frame of the page it left behind.
  //
  // Position follows the adventure itself, not the commands below, because
  // every way the adventure can move — a new scene, a Story Paths jump, a path
  // removed or brought back — moves the scene it is on. The commands say
  // whether the child was the one who asked, and so whether focus should
  // travel to the page as well.
  if (story.currentNodeId !== appliedSceneId) {
    setAppliedSceneId(story.currentNodeId);
    const index = findPageIndex(pages, story.currentNodeId);
    if (index !== null) {
      setDisplayedPageIndex(index);
      if (
        story.currentNodeId === newSceneId ||
        story.currentNodeId === navigatedSceneId
      ) {
        // A newly written scene is scrolled to gently; a jump the child made
        // from Story Paths arrives at once, as it did before the book.
        requestFocus(story.currentNodeId === newSceneId ? "smooth" : "instant");
      }
    }
  }

  useEffect(() => {
    if (!focusRequest) return;

    const id = window.requestAnimationFrame(() => {
      const target =
        focusRequest.side === "left"
          ? leftPageRef.current
          : rightPageRef.current;
      if (!target) return;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior:
          focusRequest.scroll === "smooth" && !reducedMotion ? "smooth" : "auto",
        block: "start",
      });
      target.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [focusRequest]);

  const spread = resolveSpread(pages, displayedPageIndex);
  if (!spread) return null;

  function turn(direction: PageTurn) {
    const next = turnPage(pages, displayedPageIndex, direction);
    setDisplayedPageIndex(next);
    // Turning forward reveals a new page on the right; turning back reveals
    // one on the left, since the page that was on the left slides across.
    // Reaching the opening page reveals nothing on the left, so the right
    // page — the whole of that first spread — takes focus instead.
    requestFocus("instant", direction === "next" || next === 0 ? "right" : "left");
  }

  return (
    <section aria-label={`${story.title}, storybook`}>
      {/* Only the displayed spread is rendered, so pages that are not on
          display are out of reach of assistive technology as well as the eye.
          Two pages side by side at every width for now; the single-page
          reading mode for phones is a follow-up ticket. */}
      <div className="grid grid-cols-2 items-stretch gap-4 sm:gap-6">
        {spread.left ? (
          <SpreadPage
            key={spread.left.scene.id}
            page={spread.left}
            answers={story.answers}
            pageRef={leftPageRef}
          />
        ) : (
          <div aria-hidden="true" />
        )}
        <SpreadPage
          key={spread.right.scene.id}
          page={spread.right}
          answers={story.answers}
          pageRef={rightPageRef}
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => turn("previous")}
          disabled={!spread.canTurnBack}
          className="rounded-full border-2 border-indigo-300 px-5 py-2 font-bold text-indigo-800 transition enabled:hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          Previous page
        </button>
        <p className="text-sm font-bold text-slate-600">
          Page {spread.right.index + 1} of {spread.pageCount}
        </p>
        <button
          type="button"
          onClick={() => turn("next")}
          disabled={!spread.canTurnForward}
          className="rounded-full border-2 border-indigo-300 px-5 py-2 font-bold text-indigo-800 transition enabled:hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          Next page
        </button>
      </div>
    </section>
  );
}
