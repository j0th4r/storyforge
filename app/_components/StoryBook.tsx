"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type BranchingStory } from "../_lib/branching-story";
import { highlightAnswers } from "../_lib/highlight";
import {
  findPageIndex,
  getBookPages,
  pagesWereRewritten,
  resolveSpread,
  turnPage,
  type BookLayout,
  type BookPage,
  type PageTurn,
} from "../_lib/story-book";

/** How long the "book is rewriting itself" notice stays up before it clears. */
const REWRITE_NOTICE_DURATION_MS = 6000;

// Matches the `lg` breakpoint the rest of the reading surface already turns
// on (Story Paths collapses to a disclosure below it, the two-column layout
// becomes one column below it). Below it, a spread is too narrow to stay
// comfortably readable, so the book shows one page at a time instead.
const SPREAD_MEDIA_QUERY = "(min-width: 1024px)";

/**
 * Which layout the book is rendering in. There is no way to know the
 * viewport during server rendering, so the first client render also assumes
 * `spread`; the effect below corrects it before the child can interact with
 * the page turn buttons.
 */
function useBookLayout(): BookLayout {
  const [layout, setLayout] = useState<BookLayout>("spread");

  useEffect(() => {
    const query = window.matchMedia(SPREAD_MEDIA_QUERY);
    const update = () => setLayout(query.matches ? "spread" : "single");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return layout;
}

/**
 * Story prose as it sits on the page: warm serif, storybook size, with the
 * child's own answers still marked in it — the highlight is the app's single
 * most important piece of feedback and survives the move onto paper.
 *
 * The opening scene takes a decorated first letter. It is split out of the
 * first segment rather than left to `::first-letter`, because that letter is
 * very often the child's own name and so sits inside a highlight: the letter
 * has to grow while staying inline, and so under the amber wash.
 */
function StoryText({
  text,
  answers,
  raisedInitial,
}: {
  text: string;
  answers: Readonly<Record<string, string>>;
  raisedInitial: boolean;
}) {
  const segments = highlightAnswers(text, answers);
  // Only an actual letter is worth enlarging: a scene that happens to open on
  // punctuation or whitespace keeps its plain first line.
  const firstCharacter = segments[0]?.text.slice(0, 1) ?? "";
  const openingLetter =
    raisedInitial && /\p{L}/u.test(firstCharacter) ? firstCharacter : "";

  return (
    <p className="font-story whitespace-pre-line text-lg leading-9 text-story-ink sm:text-xl sm:leading-10">
      {segments.map((segment, index) => {
        const carriesInitial = index === 0 && openingLetter !== "";
        const remainder = carriesInitial
          ? segment.text.slice(1)
          : segment.text;
        const initial = carriesInitial ? (
          <span className="sf-dropcap">{openingLetter}</span>
        ) : null;

        return segment.highlight ? (
          <mark
            key={index}
            className="rounded-md bg-amber-200/80 px-1 font-semibold text-amber-900"
          >
            {initial}
            {remainder}
          </mark>
        ) : (
          <span key={index}>
            {initial}
            {remainder}
          </span>
        );
      })}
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
      className="h-full scroll-mt-24 rounded-lg p-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:p-9"
    >
      {scene.incomingDecision && (
        <p className="mb-3 [overflow-wrap:anywhere] text-center font-story text-sm italic text-story-sepia">
          <span aria-hidden="true">❧ </span>
          You chose: {scene.incomingDecision}
        </p>
      )}
      <div className="mb-5 flex items-center gap-3">
        <span aria-hidden="true" className="h-px flex-1 bg-story-rule" />
        <h2
          id={headingId}
          className="font-display text-sm font-bold uppercase tracking-[0.18em] text-story-sepia"
        >
          {scene.mapLabel}
        </h2>
        <span aria-hidden="true" className="h-px flex-1 bg-story-rule" />
      </div>
      <StoryText
        text={scene.text}
        answers={answers}
        raisedInitial={page.index === 0}
      />
      {scene.isEnding && (
        <p className="mt-7 text-center font-story text-xl italic text-story-sepia">
          <span aria-hidden="true" className="block text-base">
            ❦
          </span>
          The End
        </p>
      )}
    </article>
  );
}

function PageTurnButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-full border-2 border-story-rule px-5 py-2 font-bold text-story-sepia transition enabled:hover:border-story-sepia enabled:hover:bg-paper disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
    >
      {label}
    </button>
  );
}

/**
 * The left page of the opening spread. There is no scene before the first one,
 * so rather than leave the page blank the book opens the way a book does:
 * with its title and who it stars.
 */
function TitlePage({ title, starring }: { title: string; starring?: string }) {
  return (
    <article
      aria-label="Title page"
      className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center sm:p-9"
    >
      <p className="font-display text-xs font-bold uppercase tracking-[0.3em] text-story-sepia">
        A Storybook
      </p>
      <span aria-hidden="true" className="h-px w-16 bg-story-rule" />
      <h2 className="[overflow-wrap:anywhere] font-story text-2xl font-semibold text-story-ink sm:text-3xl">
        {title}
      </h2>
      {starring && (
        <p className="[overflow-wrap:anywhere] font-story text-base italic text-story-sepia">
          starring {starring}
        </p>
      )}
      <span aria-hidden="true" className="text-lg text-story-rule">
        ❦
      </span>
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
  const layout = useBookLayout();

  // Resizing across the breakpoint unmounts the left page in single layout.
  // If the child's focus was on it, the browser would otherwise drop focus
  // to the body; moving it to the right page keeps focus inside the book.
  useEffect(() => {
    if (layout === "single" && document.activeElement === leftPageRef.current) {
      rightPageRef.current?.focus({ preventScroll: true });
    }
  }, [layout]);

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
  // The page sequence as of the last settle, so the next one can tell whether
  // it merely grew or trimmed the book versus substituted different pages in
  // for ones that were there before — see `pagesWereRewritten`. State, not a
  // ref, because it is read and written during the render-time adjustment
  // below, alongside `appliedSceneId`.
  const [previousPages, setPreviousPages] = useState<BookPage[]>(pages);
  // A one-shot notice that the pages ahead were just replaced, cleared after
  // it has had time to be read. Announced like `storageWarning` in
  // StoryGame — visible and `role="status"`, not a decoupled live region —
  // because, like that card, it holds no interactive control.
  const [rewriteNotice, setRewriteNotice] = useState<{
    text: string;
    key: number;
  } | null>(null);

  useEffect(() => {
    if (!rewriteNotice) return;
    const id = window.setTimeout(
      () => setRewriteNotice(null),
      REWRITE_NOTICE_DURATION_MS
    );
    return () => window.clearTimeout(id);
  }, [rewriteNotice]);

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
      // A jump onto a branch that was not on the path before substitutes the
      // pages ahead for different ones, rather than merely growing or
      // trimming the book: that is the one case worth naming to the child.
      if (pagesWereRewritten(previousPages, pages)) {
        setRewriteNotice((current) => ({
          text: `Sparkle whispers: this is a magic book, and it's rewriting itself — the pages ahead are new. You're reading ${pages[index].scene.mapLabel} now.`,
          key: (current?.key ?? 0) + 1,
        }));
      }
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
    setPreviousPages(pages);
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

  const spread = resolveSpread(pages, displayedPageIndex, layout);
  if (!spread) return null;

  function turn(direction: PageTurn) {
    const next = turnPage(pages, displayedPageIndex, direction);
    setDisplayedPageIndex(next);
    // Turning forward reveals a new page on the right; turning back reveals
    // one on the left, since the page that was on the left slides across.
    // Reaching the opening page reveals nothing on the left, so the right
    // page — the whole of that first spread — takes focus instead. In single
    // layout there is no left page at all, so every turn lands on the right.
    const revealsLeft =
      layout === "spread" && direction === "previous" && next !== 0;
    requestFocus("instant", revealsLeft ? "left" : "right");
  }

  // The displayed page and the adventure's position can diverge only by
  // turning back through already-read pages: nothing else moves the book off
  // the current scene. Comparing scene ids, rather than tracking a separate
  // "browsing" flag, means this can never drift out of sync with the pages
  // actually on screen.
  const isBrowsingBack = spread.right.scene.id !== story.currentNodeId;
  const currentSceneLabel = story.nodes[story.currentNodeId]?.mapLabel ?? "";

  function returnToCurrentPage() {
    const index = findPageIndex(pages, story.currentNodeId);
    if (index === null) return;
    setDisplayedPageIndex(index);
    requestFocus("instant", "right");
  }

  return (
    <section aria-label={`${story.title}, storybook`}>
      {/* Only the displayed page(s) are rendered, so pages that are not on
          display are out of reach of assistive technology as well as the eye.
          In spread layout the two pages share one sheet of paper with no gap
          between them: the gutter is a shading of that sheet, not a space.
          Below the tablet breakpoint the book is too narrow for two pages
          side by side, so single layout shows the current page alone. */}
      <div
        className={`sf-book grid items-stretch rounded-lg ${
          layout === "spread" ? "grid-cols-2" : "grid-cols-1"
        }`}
      >
        {layout === "spread" &&
          (spread.left ? (
            <SpreadPage
              key={spread.left.scene.id}
              page={spread.left}
              answers={story.answers}
              pageRef={leftPageRef}
            />
          ) : (
            <TitlePage title={story.title} starring={story.answers.name} />
          ))}
        <SpreadPage
          key={spread.right.scene.id}
          page={spread.right}
          answers={story.answers}
          pageRef={rightPageRef}
        />
      </div>

      {rewriteNotice && (
        // Visible and `role="status"`, like `storageWarning` in StoryGame:
        // this card holds no interactive control, so it can be the live
        // region itself rather than needing a decoupled one.
        <div
          role="status"
          className="mt-5 rounded-lg border-2 border-sky-200 bg-sky-50 px-5 py-3"
        >
          <p className="font-story italic text-story-ink">
            <span aria-hidden="true">✨ </span>
            <span key={rewriteNotice.key}>{rewriteNotice.text}</span>
          </p>
        </div>
      )}

      {isBrowsingBack && (
        // A tinted status card, not a second sheet of paper — Paper stays
        // the book's alone (DESIGN.md, The White Page Rule). Plain sky
        // tokens rather than `role="status"`: the container holds an
        // interactive control, and this codebase's other announcements
        // (`storyStatus` in StoryGame) use a decoupled live region instead
        // of marking visible, focusable content as a status live region.
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-sky-200 bg-sky-50 px-5 py-3">
          <p className="font-story italic text-story-ink">
            <span aria-hidden="true">❧ </span>
            Sparkle whispers: you&rsquo;re looking back through pages already
            read. Your adventure is waiting at{" "}
            <strong className="not-italic">{currentSceneLabel}</strong>.
          </p>
          <button
            type="button"
            onClick={returnToCurrentPage}
            className="shrink-0 rounded-full border-2 border-indigo-300 px-5 py-2 font-bold text-indigo-800 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Return to your page
          </button>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <PageTurnButton
          label="Previous page"
          disabled={!spread.canTurnBack}
          onClick={() => turn("previous")}
        />
        {/* The controls are not the book, so they keep the app's own voice. */}
        <p className="text-sm font-bold tracking-wide text-story-sepia">
          Page {spread.right.index + 1} of {spread.pageCount}
        </p>
        <PageTurnButton
          label="Next page"
          disabled={!spread.canTurnForward}
          onClick={() => turn("next")}
        />
      </div>
    </section>
  );
}
