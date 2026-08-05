"use client";

import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type BranchingStory } from "../_lib/branching-story";
import { highlightAnswers } from "../_lib/highlight";
import { LEAF_DIMENSIONS } from "../_lib/leaf-geometry";
import {
  classifySpreadMove,
  findSceneSpreadIndex,
  getLeaves,
  leafPageIndex,
  leavesWereRewritten,
  resolveLeafSpread,
  scenePositionInSpread,
  spreadIndexAtLeafIndex,
  turnLeafSpread,
  type Leaf,
  type LeafLayout,
  type LeafSpread,
  type LeafTurn,
} from "../_lib/leaf-book";
import { useMeasuredBookLayout } from "../_lib/use-book-layout";
import PageFlipBook from "../_lib/vendor/react-pageflip/PageFlipBook";

/** How long the "book is rewriting itself" notice stays up before it clears. */
const REWRITE_NOTICE_DURATION_MS = 6000;

/**
 * How long the "pages ahead re-forming" overlay runs (`sf-page-reform` in
 * globals.css — keep the two in sync).
 */
const REFORM_ANIMATION_DURATION_MS = 900;

type LeafScene = Extract<Leaf, { kind: "scene" }>;
type LeafChoices = Extract<Leaf, { kind: "choices" }>;

/**
 * The key a Leaf is registered and focused under: `"cover"`, a scene id, or
 * a scene id suffixed for its Choices Page — the two leaves face each other
 * but are never the same leaf, so they must never share a key.
 */
function leafKey(leaf: Leaf): string {
  if (leaf.kind === "cover") return "cover";
  if (leaf.kind === "choices") return `${leaf.scene.id}-choices`;
  return leaf.scene.id;
}

type FocusTarget = { leafKey: string; scroll: "smooth" | "instant" };

/**
 * Combines the `ref` `PageFlipBook` clones onto a Leaf (to hand its DOM node
 * to the flip engine) with StoryBook's own `domRef` callback (its focus and
 * inertness registry) — both need the same node, independently.
 */
function mergeLeafRefs(
  forwardedRef: React.ForwardedRef<HTMLElement>,
  domRef: (el: HTMLElement | null) => void
) {
  return (node: HTMLElement | null) => {
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
    domRef(node);
  };
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

/**
 * Story prose as it sits on the page: warm serif, storybook size, with the
 * child's own answers still marked in it.
 *
 * The opening scene takes a decorated first letter, split out of the first
 * segment rather than left to `::first-letter`, because that letter is very
 * often the child's own name and so sits inside a highlight.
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

/**
 * The Cover: the book's first Leaf, shown alone, carrying the story's title
 * and who it stars (CONTEXT.md). `domRef` is a second, independent way to
 * reach this Leaf's DOM node — `PageFlipBook` attaches its own `ref` here to
 * hand the node to the flip engine; `domRef` is StoryBook's own registry for
 * focus and inertness, unrelated to that.
 */
const CoverLeaf = forwardRef<
  HTMLElement,
  { title: string; starring?: string; inert: boolean; domRef: (el: HTMLElement | null) => void }
>(function CoverLeaf({ title, starring, inert, domRef }, forwardedRef) {
  return (
    <div
      ref={mergeLeafRefs(forwardedRef, domRef)}
      inert={inert}
      data-leaf-key="cover"
      aria-label="Cover"
      className="sf-leaf flex h-full flex-col items-center justify-center gap-4 p-6 text-center sm:p-9"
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
    </div>
  );
});

/** A Scene Leaf: one whole scene, never clipped, never scrolled internally. */
const SceneLeaf = forwardRef<
  HTMLElement,
  {
    leaf: LeafScene;
    answers: Readonly<Record<string, string>>;
    inert: boolean;
    domRef: (el: HTMLElement | null) => void;
  }
>(function SceneLeaf({ leaf, answers, inert, domRef }, forwardedRef) {
  const { scene } = leaf;
  const headingId = `scene-heading-${scene.id}`;

  return (
    <article
      ref={mergeLeafRefs(forwardedRef, domRef)}
      inert={inert}
      tabIndex={-1}
      data-leaf-key={scene.id}
      aria-labelledby={headingId}
      className="sf-leaf h-full scroll-mt-24 p-6 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:p-9"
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
        raisedInitial={leaf.scenePosition === 0}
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
});

/**
 * A Choices Page turned back to: a record of the decision already made, not
 * live controls (CONTEXT.md, "Choices Page"; plans/page-flip-book.md,
 * "Accessibility") — a child looking back through their story must not be
 * able to rewrite it by touching it, so this renders no buttons at all.
 * Every choice the scene ever offered is listed (not just the suggested
 * pair), since the taken one may be the custom idea the child wrote in, or
 * "Finish this adventure".
 */
function ChoicesRecord({ leaf }: { leaf: LeafChoices }) {
  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <span aria-hidden="true" className="h-px flex-1 bg-story-rule" />
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-story-sepia">
          What happened next
        </h2>
        <span aria-hidden="true" className="h-px flex-1 bg-story-rule" />
      </div>
      <ul className="grid gap-3">
        {leaf.scene.choices.map((choice) => {
          const wasTaken = choice.id === leaf.takenChoiceId;
          return (
            <li
              key={choice.id}
              className={`rounded-lg border-2 px-5 py-4 text-center font-story text-lg ${
                wasTaken
                  ? "border-amber-400 bg-amber-50 text-story-ink"
                  : "border-story-rule text-story-sepia"
              }`}
            >
              <span className="[overflow-wrap:anywhere]">{choice.label}</span>
              {wasTaken && (
                <span className="mt-1 block text-sm font-semibold text-story-sepia">
                  <span aria-hidden="true">❧ </span>
                  You chose this
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The Choices Page facing a Scene (CONTEXT.md). Only exists in `spread`
 * layout. The live decision point — the current scene's Choices Page — hosts
 * `choicesContent` (the same choices, pending-write and ending markup
 * StoryGame renders below the book in `single` layout) via a portal from
 * `StoryBook`, rather than taking it as a prop directly: `PageFlipBook` only
 * re-renders its `children` when the leaf structure changes (see that
 * binding's module doc), so a prop here would sit frozen between scene
 * writes and never show the wait or a failure. The portal's target is this
 * Leaf's own host node, handed back through `liveContentHostRef` once
 * mounted — content poured into it updates on every `StoryBook` render,
 * independent of when the engine's page list itself is rebuilt. Every other
 * Choices Page is a turned-back-to record. The host is wrapped in a zone
 * that stops pointer events from reaching the flip engine, which otherwise
 * claims them to drive dragging — a text input inside would not reliably
 * receive touch otherwise (plans/page-flip-book.md, "Interaction"). Drag
 * still works from this Leaf's own margins and corners, outside the wrapped
 * zone.
 */
const ChoicesLeaf = forwardRef<
  HTMLElement,
  {
    leaf: LeafChoices;
    isCurrent: boolean;
    liveContentHostRef: (el: HTMLDivElement | null) => void;
    inert: boolean;
    domRef: (el: HTMLElement | null) => void;
  }
>(function ChoicesLeaf(
  { leaf, isCurrent, liveContentHostRef, inert, domRef },
  forwardedRef
) {
  function stopForEngine(event: React.SyntheticEvent) {
    event.stopPropagation();
  }

  return (
    <div
      ref={mergeLeafRefs(forwardedRef, domRef)}
      inert={inert}
      data-leaf-key={`${leaf.scene.id}-choices`}
      aria-label={
        isCurrent ? "What happens next" : "Choices Page — already decided"
      }
      className="sf-leaf h-full overflow-y-auto p-6 sm:p-9"
    >
      {isCurrent ? (
        <div
          ref={liveContentHostRef}
          onPointerDown={stopForEngine}
          onPointerMove={stopForEngine}
          onTouchStart={stopForEngine}
        />
      ) : (
        <ChoicesRecord leaf={leaf} />
      )}
    </div>
  );
});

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

/** The most recently displayed Scene Leaf in a spread, for focus purposes. */
function lastSceneLeaf(spread: LeafSpread): LeafScene | null {
  for (let i = spread.leaves.length - 1; i >= 0; i--) {
    const leaf = spread.leaves[i];
    if (leaf.kind === "scene") return leaf;
  }
  return null;
}

/** The key (per `leafKey`) of a spread's last Scene Leaf, or the Cover's. */
function spreadKey(spread: LeafSpread | null): string {
  if (!spread) return "cover";
  const scene = lastSceneLeaf(spread);
  return scene ? scene.scene.id : "cover";
}

/** The last spread in the book, for the initial position and jump fallbacks. */
function lastSpreadIndexOf(leaves: readonly Leaf[], layout: LeafLayout): number {
  const spread = resolveLeafSpread(leaves, 0, layout);
  return spread ? spread.spreadCount - 1 : 0;
}

/**
 * The reading surface: a real paginated book, driven by the vendored
 * `page-flip` binding. Turning pages is reading only — it never moves the
 * adventure and never writes to storage, so this component owns nothing but
 * which spread is on display.
 *
 * The app owns the displayed position; the engine is only ever told to match
 * it (`turnToPage` for an instant re-seat, `flip` for an animated turn to
 * the immediate neighbour). Those commanded turns settle through `onSettle`,
 * used solely to know when to move focus — it never feeds back into which
 * spread this component thinks is displayed, so a re-seat can never be
 * mistaken for a child turning the page. A drag, swipe or corner click the
 * child makes directly is the one path the app did not command, so it lands
 * through the separate `onUserTurn`, which *is* allowed to move the app's
 * position — that is how the engine's own direct manipulation ever reaches
 * the app at all (plans/page-flip-book.md, "Ownership of position").
 */
export default function StoryBook({
  story,
  newSceneId,
  navigatedSceneId,
  choicesContent,
  onLayoutChange,
  onReadingScenePositionChange,
}: {
  story: BranchingStory;
  /** A scene Sparkle has just finished writing, or null. */
  newSceneId: string | null;
  /** A scene the child has just jumped to from Story Paths, or null. */
  navigatedSceneId: string | null;
  /**
   * The live choices, pending-write, or ending markup for the current scene
   * — the same content StoryGame renders below the book in `single` layout.
   * Placed on the current scene's Choices Page in `spread` layout instead
   * (via a portal into that Leaf's already-mounted DOM node — see
   * `choicesHost` below); ignored below the tablet breakpoint, where there
   * is no Choices Page to hold it (CONTEXT.md).
   */
  choicesContent: React.ReactNode;
  /**
   * Told whenever the measured layout changes, so StoryGame can put
   * `choicesContent` in the right place — it needs the same value this
   * component derives from measuring its own container, not a second,
   * independently-derived guess.
   */
  onLayoutChange?: (layout: LeafLayout) => void;
  /**
   * Told whenever the displayed Spread's Scene changes — the same value
   * `scenePositionInSpread` already names for the page counter, null while
   * the Cover alone is on display. One-way: this reports where the child is
   * reading so StoryGame can hand it to the tracker; the tracker never moves
   * the book back.
   */
  onReadingScenePositionChange?: (position: number | null) => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const { layout, scale } = useMeasuredBookLayout(sectionRef);
  const reducedMotion = usePrefersReducedMotion();

  // Synchronous (not `useEffect`), so StoryGame's `layout` — which decides
  // where `choicesContent` renders — updates in the same commit as this
  // component's, rather than one committed, painted frame behind it
  // (docs/adr/0003-book-measures-and-scales-to-fit.md).
  useLayoutEffect(() => {
    onLayoutChange?.(layout);
  }, [layout, onLayoutChange]);

  // A path that cannot be resolved falls back to the opening scene, so the
  // child is never left holding an empty book.
  const leaves = useMemo(
    () =>
      getLeaves(story, layout) ??
      getLeaves(story, layout, story.rootNodeId) ??
      [],
    [story, layout]
  );

  // The app's one true position. `animate` and `focus` travel with the
  // index they belong to rather than living in a ref, since a ref can't be
  // written during the render-time adjustment below — `animate` withholds
  // the flip animation across a Rewrite even when the index step looks like
  // a turn to the immediate neighbour: the engine has already reloaded its
  // page content to the new leaves by then (see `leaves` in `PageFlipBook`),
  // so animating that transition would flip between mismatched content.
  const [position, setPosition] = useState<{
    spreadIndex: number;
    animate: boolean;
    focus: FocusTarget | null;
  }>(() => {
    const target = findSceneSpreadIndex(leaves, layout, story.currentNodeId);
    return {
      spreadIndex: target ?? lastSpreadIndexOf(leaves, layout),
      animate: false,
      focus: null,
    };
  });
  const spreadIndex = position.spreadIndex;

  function applyMove(nextIndex: number, animate: boolean, focus: FocusTarget | null) {
    setPosition({ spreadIndex: nextIndex, animate, focus });
  }

  const [appliedSceneId, setAppliedSceneId] = useState(
    () => story.currentNodeId
  );
  // Tracks which layout `position.spreadIndex` was last resolved against, so
  // a breakpoint crossing can be told apart from any other render, and so the
  // spread that index pointed to under the *old* layout can still be
  // resolved below once `layout` itself has already moved on.
  const [appliedLayout, setAppliedLayout] = useState(layout);
  // The key of the Leaf that currently holds focus, if any, tracked so a
  // breakpoint crossing that makes that Leaf inert can recover focus rather
  // than lose it to <body> (mirrors the single/spread implementation's own
  // layout-change focus recovery, from before this component turned pages
  // through the flip engine).
  const focusedLeafKeyRef = useRef<string | null>(null);
  const bookWrapRef = useRef<HTMLDivElement>(null);
  // The current scene's Choices Page's own host node, once mounted — the
  // portal target `choicesContent` is poured into (see `ChoicesLeaf`'s
  // module doc). State, not a ref: StoryBook must re-render when it changes
  // so the portal follows the current Choices Page across a navigation.
  const [choicesHost, setChoicesHost] = useState<HTMLDivElement | null>(null);
  const [previousLeaves, setPreviousLeaves] = useState<readonly Leaf[]>(leaves);
  const [rewriteNotice, setRewriteNotice] = useState<{
    text: string;
    key: number;
  } | null>(null);
  const [reformAnim, setReformAnim] = useState<{ key: number } | null>(null);

  useEffect(() => {
    if (!rewriteNotice) return;
    const id = window.setTimeout(
      () => setRewriteNotice(null),
      REWRITE_NOTICE_DURATION_MS
    );
    return () => window.clearTimeout(id);
  }, [rewriteNotice]);

  useEffect(() => {
    if (!reformAnim) return;
    const id = window.setTimeout(
      () => setReformAnim(null),
      REFORM_ANIMATION_DURATION_MS
    );
    return () => window.clearTimeout(id);
  }, [reformAnim]);

  useEffect(() => {
    const wrap = bookWrapRef.current;
    if (!wrap) return;
    function handleFocusIn(event: FocusEvent) {
      const target = event.target as HTMLElement | null;
      const leafEl = target?.closest<HTMLElement>("[data-leaf-key]");
      focusedLeafKeyRef.current = leafEl?.dataset.leafKey ?? null;
    }
    wrap.addEventListener("focusin", handleFocusIn);
    return () => wrap.removeEventListener("focusin", handleFocusIn);
  }, []);

  // Adjusting state during render rather than in an effect, for the same
  // reason as the currentNodeId adjustment below: re-seating in a follow-up
  // pass would render one frame of the spread the old layout left behind.
  // Re-seats onto the scene that was displayed, not `story.currentNodeId` —
  // a child browsing back must land back on the page they were reading, not
  // be bounced to their current position in the adventure. Resolved against
  // `appliedLayout` (the layout `spreadIndex` is still valid under, since it
  // hasn't been updated yet) rather than tracked separately on every render:
  // leaf composition doesn't vary by layout (only the grouping into spreads
  // does — `leaf-book.ts`), so the old spread can always be reconstructed
  // on demand from the leaves already in hand.
  if (layout !== appliedLayout) {
    const targetKey = spreadKey(resolveLeafSpread(leaves, spreadIndex, appliedLayout));
    setAppliedLayout(layout);
    // Falls back to the child's current scene, then to the end of the book,
    // rather than leaving `spreadIndex` stale against the new layout's
    // grouping — a scene vanishing from under the child (a Rewrite) in the
    // same tick as a breakpoint crossing must not leave the book unreachable.
    const targetSpreadIndex =
      (targetKey === "cover" ? 0 : findSceneSpreadIndex(leaves, layout, targetKey)) ??
      findSceneSpreadIndex(leaves, layout, story.currentNodeId) ??
      lastSpreadIndexOf(leaves, layout);
    applyMove(targetSpreadIndex, false, null);
  }

  // Adjusting state during render rather than in an effect: the leaf the
  // adventure moved to is known here, so turning to it in a follow-up pass
  // would render one frame of the leaf it left behind.
  if (story.currentNodeId !== appliedSceneId) {
    setAppliedSceneId(story.currentNodeId);
    const targetSpreadIndex = findSceneSpreadIndex(
      leaves,
      layout,
      story.currentNodeId
    );
    if (targetSpreadIndex !== null) {
      const rewritten = leavesWereRewritten(previousLeaves, leaves);
      if (rewritten) {
        const targetLeaf = leaves.find(
          (leaf) => leaf.kind === "scene" && leaf.scene.id === story.currentNodeId
        );
        const label =
          targetLeaf && targetLeaf.kind === "scene"
            ? targetLeaf.scene.mapLabel
            : "";
        setRewriteNotice((current) => ({
          text: `Sparkle whispers: this is a magic book, and it's rewriting itself — the pages ahead are new. You're reading ${label} now.`,
          key: (current?.key ?? 0) + 1,
        }));
        setReformAnim((current) => ({ key: (current?.key ?? 0) + 1 }));
      }
      const focus: FocusTarget | null =
        story.currentNodeId === newSceneId ||
        story.currentNodeId === navigatedSceneId
          ? {
              leafKey: story.currentNodeId,
              scroll: story.currentNodeId === newSceneId ? "smooth" : "instant",
            }
          : null;
      const adjacent =
        classifySpreadMove(spreadIndex, targetSpreadIndex) !== "jump";
      applyMove(targetSpreadIndex, adjacent && !rewritten, focus);
    }
    setPreviousLeaves(leaves);
  }

  const [focusRequest, setFocusRequest] = useState<{
    leafKey: string;
    scroll: "smooth" | "instant";
    nonce: number;
  } | null>(null);
  const leafDomRefs = useRef(new Map<string, HTMLElement>());

  function requestFocus(focus: FocusTarget) {
    setFocusRequest((current) => ({
      ...focus,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }

  useEffect(() => {
    if (!focusRequest) return;
    const id = window.requestAnimationFrame(() => {
      const target = leafDomRefs.current.get(focusRequest.leafKey);
      if (!target) return;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior:
          focusRequest.scroll === "smooth" && !reduced ? "smooth" : "auto",
        block: "start",
      });
      target.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [focusRequest]);

  // A fresh closure every render (not memoized): `PageFlipBook` re-points
  // its own internal ref to whichever `onSettle` it was last given, so this
  // always sees the `position` in effect when the engine actually settles,
  // with no separate "did this land yet" bookkeeping needed.
  function handleSettle() {
    if (position.focus) requestFocus(position.focus);
  }

  // Moves the displayed position to a spread, focusing its last Scene Leaf
  // (or the Cover, if it has none) the way every turn — button-driven or
  // direct-manipulation — settles focus. Shared by `turn` and
  // `handleUserTurn` below, which differ only in whether the move still
  // needs an animation (a button turn does; a direct-manipulation turn has
  // already played out on screen by the time the engine reports it).
  function moveToSpread(nextSpreadIndex: number, animate: boolean) {
    const nextSpread = resolveLeafSpread(leaves, nextSpreadIndex, layout);
    const target = nextSpread ? lastSceneLeaf(nextSpread) : null;
    applyMove(
      nextSpreadIndex,
      animate,
      target ? { leafKey: target.scene.id, scroll: "instant" } : null
    );
  }

  // The one path a direct-manipulation turn (drag, swipe, corner click) has
  // back into the app: the engine reports where it landed as a leaf index,
  // translated here to a spread index. A landing that doesn't move the
  // spread (a fold released back to where it started) is a no-op, not a
  // fresh position.
  function handleUserTurn(pageIndex: number) {
    const nextSpreadIndex = spreadIndexAtLeafIndex(leaves, layout, pageIndex);
    if (nextSpreadIndex === null || nextSpreadIndex === spreadIndex) return;
    moveToSpread(nextSpreadIndex, false);
  }

  const resolvedSpread = resolveLeafSpread(leaves, spreadIndex, layout);
  const hiddenKeys = new Set(
    (resolvedSpread?.hiddenLeaves ?? []).map(leafKey)
  );

  const readingScenePosition = resolvedSpread
    ? scenePositionInSpread(resolvedSpread)
    : null;
  useLayoutEffect(() => {
    onReadingScenePositionChange?.(readingScenePosition);
  }, [readingScenePosition, onReadingScenePositionChange]);

  const layoutFocusRecoveryRef = useRef(layout);
  useEffect(() => {
    if (layoutFocusRecoveryRef.current === layout) return;
    layoutFocusRecoveryRef.current = layout;
    const key = focusedLeafKeyRef.current;
    // The Leaf that held focus just went inert (it isn't part of the new
    // spread) and the browser has already dropped focus to <body> as a
    // result — move it onto the Leaf that's displayed now, so a breakpoint
    // crossing never silently loses the child's place in the tab order.
    if (key !== null && hiddenKeys.has(key) && document.activeElement === document.body) {
      requestFocus({ leafKey: spreadKey(resolvedSpread), scroll: "instant" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  if (!resolvedSpread) return null;
  const spread = resolvedSpread;

  function turn(direction: LeafTurn) {
    moveToSpread(turnLeafSpread(leaves, spreadIndex, layout, direction), true);
  }

  const displayedSceneIds = new Set(
    spread.leaves
      .filter((leaf): leaf is LeafScene => leaf.kind === "scene")
      .map((leaf) => leaf.scene.id)
  );
  const isBrowsingBack = !displayedSceneIds.has(story.currentNodeId);
  const currentSceneLabel = story.nodes[story.currentNodeId]?.mapLabel ?? "";

  function returnToCurrentPage() {
    const targetSpreadIndex = findSceneSpreadIndex(
      leaves,
      layout,
      story.currentNodeId
    );
    if (targetSpreadIndex === null) return;
    const adjacent =
      classifySpreadMove(spreadIndex, targetSpreadIndex) !== "jump";
    applyMove(targetSpreadIndex, adjacent, {
      leafKey: story.currentNodeId,
      scroll: "instant",
    });
  }

  const sceneCount = leaves.filter((leaf) => leaf.kind === "scene").length;
  const counterLabel =
    readingScenePosition === null
      ? `Cover — ${sceneCount} page${sceneCount === 1 ? "" : "s"}`
      : `Page ${readingScenePosition + 1} of ${sceneCount}`;

  const dims = LEAF_DIMENSIONS[layout];
  const naturalWidth = layout === "spread" ? dims.width * 2 : dims.width;

  return (
    <section aria-label={`${story.title}, storybook`} ref={sectionRef}>
      <div
        ref={bookWrapRef}
        className="sf-book-wrap mx-auto"
        style={{
          width: naturalWidth * scale,
          height: dims.height * scale,
          maxWidth: "100%",
        }}
      >
        {/* The engine lays out at its natural, unscaled size — the box
            dimensions and the font size (Tailwind's `sm:` step) it was
            budgeted against never change — and this wrapper alone shrinks
            the paint to fit, so a narrow container never changes how much
            text fits a page (`use-book-layout.ts`). */}
        <div
          style={{
            width: naturalWidth,
            height: dims.height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
        <PageFlipBook
          // Remounted — a fresh engine constructed — whenever layout or
          // motion preference changes, rather than reconfigured in place:
          // the engine is constructed once per instance
          // (plans/page-flip-book.md, "Ownership of position").
          key={`${layout}-${reducedMotion}`}
          leaves={leaves}
          // The app owns the displayed position and the book is told to match
          // it — declaratively, so the binding can order building its page
          // list and moving within it. Commanding it imperatively could not:
          // the engine is built a commit after this component first asks for
          // a page, and those first commands were silently dropped.
          page={leafPageIndex(spread.leaves[0], layout)}
          animate={position.animate && !reducedMotion}
          onSettle={handleSettle}
          onUserTurn={handleUserTurn}
          settings={{
            width: dims.width,
            height: dims.height,
            showCover: true,
            // Forced, not inferred from container width: `single` always
            // shows one Leaf per spread, `spread` always shows two. The
            // wrapper above caps the rendered width so the engine's own
            // width-based portrait switch (`page-flip`'s
            // `blockWidth < minWidth * 2`) can never disagree with it.
            usePortrait: layout === "single",
            startPage: leafPageIndex(spread.leaves[0], layout),
            // `useMouseEvents` off under reduced motion is what actually
            // disables dragging, swiping and the corner peek: the engine
            // only attaches its pointer/touch listeners when it's on
            // (page-flip's `UI.setHandlers`), so `showPageCorners` and
            // `swipeDistance` below are moot whenever this is false — a
            // child who asked for less motion must not be able to start a
            // page fall by accident (plans/page-flip-book.md,
            // "Accessibility"). The buttons below the book stay the
            // accessible, always-on path regardless.
            useMouseEvents: !reducedMotion,
            showPageCorners: true,
            swipeDistance: 30,
            mobileScrollSupport: true,
          }}
        >
          {leaves.map((leaf) => {
            if (leaf.kind === "cover") {
              return (
                <CoverLeaf
                  key="cover"
                  title={story.title}
                  starring={story.answers.name}
                  inert={hiddenKeys.has("cover")}
                  domRef={(el) => {
                    if (el) leafDomRefs.current.set("cover", el);
                    else leafDomRefs.current.delete("cover");
                  }}
                />
              );
            }
            if (leaf.kind === "choices") {
              const key = leafKey(leaf);
              return (
                <ChoicesLeaf
                  key={key}
                  leaf={leaf}
                  isCurrent={leaf.scene.id === story.currentNodeId}
                  liveContentHostRef={setChoicesHost}
                  inert={hiddenKeys.has(key)}
                  domRef={(el) => {
                    if (el) leafDomRefs.current.set(key, el);
                    else leafDomRefs.current.delete(key);
                  }}
                />
              );
            }
            return (
              <SceneLeaf
                key={leaf.scene.id}
                leaf={leaf}
                answers={story.answers}
                inert={hiddenKeys.has(leaf.scene.id)}
                domRef={(el) => {
                  if (el) leafDomRefs.current.set(leaf.scene.id, el);
                  else leafDomRefs.current.delete(leaf.scene.id);
                }}
              />
            );
          })}
        </PageFlipBook>

        {/* Poured into the current Choices Page's own host node rather than
            passed as a prop into the engine's page list, so it updates on
            every render regardless of when that list is next rebuilt (see
            `ChoicesLeaf`'s module doc). */}
        {choicesHost && createPortal(choicesContent, choicesHost)}

        {reformAnim && (
          // The pages ahead visibly re-forming, laid over the already-
          // settled book — the real leaves underneath are already the
          // destination by the time this shows.
          <div
            key={reformAnim.key}
            aria-hidden="true"
            className={
              reducedMotion ? "sf-page-reform--static" : "sf-page-reform"
            }
          />
        )}
        </div>
      </div>

      {rewriteNotice && (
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
        <p className="text-sm font-bold tracking-wide text-story-sepia">
          {counterLabel}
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
