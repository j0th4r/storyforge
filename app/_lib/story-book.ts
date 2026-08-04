import {
  getActivePath,
  type BranchingStory,
  type SceneNode,
} from "./branching-story";

/**
 * One page of the book. A scene is hard-validated at 90-140 words and a path
 * caps at 12 scenes, so a page always holds exactly one whole scene: no text
 * measurement, no splitting, no clipping.
 */
export type BookPage = {
  /** Zero-based position in the book, counting from the opening scene. */
  index: number;
  scene: SceneNode;
};

/**
 * The page or pages on display. `right` is the book's reading position — the
 * page the child turned to. `left` is the scene read just before it in
 * `spread` layout, empty on the opening page; it is always empty in `single`
 * layout, which shows one page at a time.
 */
export type BookSpread = {
  left: BookPage | null;
  right: BookPage;
  pageCount: number;
  canTurnBack: boolean;
  canTurnForward: boolean;
};

export type PageTurn = "previous" | "next";

/**
 * Whether moving the displayed page from one index to another is a page
 * turn — a step to the immediate neighbour, worth animating as a turning
 * page — or a jump to anywhere else, which opens directly with no riffle.
 */
export type PageMove = PageTurn | "jump";

/**
 * `spread` shows the previous scene beside the current one, as a physical
 * book would. `single` shows only the current scene, for widths too narrow
 * for two pages side by side to stay comfortably readable.
 */
export type BookLayout = "spread" | "single";

/**
 * Derives the book's page sequence from the adventure's active path: the
 * opening scene first, the scene at `nodeId` last. Returns null when the path
 * cannot be resolved, which is the same condition `getActivePath` reports.
 */
export function getBookPages(
  story: BranchingStory,
  nodeId = story.currentNodeId
): BookPage[] | null {
  const path = getActivePath(story, nodeId);
  if (!path) return null;
  return path.map((scene, index) => ({ index, scene }));
}

/**
 * Resolves the spread for a displayed page. The displayed page is settled into
 * range first, so a page index left over from a book that has since changed
 * shape can never produce a blank or broken spread. Returns null only for a
 * book with no pages at all.
 */
export function resolveSpread(
  pages: readonly BookPage[],
  displayedPageIndex: number,
  layout: BookLayout = "spread"
): BookSpread | null {
  if (pages.length === 0) return null;

  const index = clampPageIndex(pages, displayedPageIndex);
  return {
    left: layout === "spread" && index > 0 ? pages[index - 1] : null,
    right: pages[index],
    pageCount: pages.length,
    canTurnBack: index > 0,
    canTurnForward: index < pages.length - 1,
  };
}

/**
 * Steps one page in either direction, clamping at both ends of the book. The
 * incoming page index is clamped first, so stepping from a stale position
 * lands next to where the book actually settled.
 */
export function turnPage(
  pages: readonly BookPage[],
  displayedPageIndex: number,
  turn: PageTurn
): number {
  if (pages.length === 0) return 0;

  const index = clampPageIndex(pages, displayedPageIndex);
  return clampPageIndex(pages, turn === "next" ? index + 1 : index - 1);
}

/**
 * Classifies a change in displayed page index as a turn to the immediate
 * neighbour or a jump elsewhere. Index-based rather than scene-based: it
 * answers "is this a step to next door" without needing to know why the
 * displayed page moved.
 */
export function classifyPageMove(
  fromIndex: number,
  toIndex: number
): PageMove {
  if (toIndex === fromIndex + 1) return "next";
  if (toIndex === fromIndex - 1) return "previous";
  return "jump";
}

/** The page a scene sits on, or null when it is not in this book. */
export function findPageIndex(
  pages: readonly BookPage[],
  sceneId: string
): number | null {
  const page = pages.find((candidate) => candidate.scene.id === sceneId);
  return page ? page.index : null;
}

/**
 * True when the next page sequence holds a different scene at a position the
 * previous sequence also held — the signature of jumping onto a branch that
 * was not on the path before, which replaces those pages rather than
 * extending or trimming them. A path that only grows longer, or is trimmed
 * from the end, with every remaining page the same scene as before, is not a
 * rewrite: only a genuine substitution counts.
 */
export function pagesWereRewritten(
  previousPages: readonly BookPage[],
  nextPages: readonly BookPage[]
): boolean {
  const overlap = Math.min(previousPages.length, nextPages.length);
  for (let index = 0; index < overlap; index++) {
    if (previousPages[index].scene.id !== nextPages[index].scene.id) {
      return true;
    }
  }
  return false;
}

function clampPageIndex(
  pages: readonly BookPage[],
  displayedPageIndex: number
): number {
  if (!Number.isFinite(displayedPageIndex)) return 0;
  return Math.min(
    Math.max(Math.trunc(displayedPageIndex), 0),
    pages.length - 1
  );
}
