import {
  getActivePath,
  type BranchingStory,
  type SceneNode,
} from "./branching-story";

/**
 * One physical leaf of the book — the Cover, a Scene, or that Scene's
 * Choices Page (CONTEXT.md). Distinct from a scene's position in the story:
 * see `scenePosition` below. A Choices Page only exists in `spread` layout
 * (see `LeafLayout`); below the tablet breakpoint choices render below the
 * book instead, so the `single` layout never produces one.
 */
export type Leaf =
  | { readonly kind: "cover" }
  | {
      readonly kind: "scene";
      readonly scene: SceneNode;
      /** Zero-based position along the active path — a scene count, not a leaf count. */
      readonly scenePosition: number;
    }
  | {
      readonly kind: "choices";
      /** The scene these choices follow — the leaf this Choices Page faces. */
      readonly scene: SceneNode;
      readonly scenePosition: number;
      /**
       * The id of the choice already taken to move on from this scene, or
       * null when this scene has no successor on the path yet — the live
       * decision point, which is always the current scene (Active Path,
       * CONTEXT.md, never extends past it). A non-null value marks this
       * Choices Page as a record of a decision already made.
       */
      readonly takenChoiceId: string | null;
    };

/**
 * Above the tablet breakpoint a spread holds two leaves; below it, one, and
 * the two layouts compose different leaves, not just different sizes of the
 * same ones (plans/page-flip-book.md). In `spread` layout, a Scene is
 * followed immediately by its Choices Page — the Cover plus alternating
 * Scenes and Choices Pages always pairs exactly, with no leaf ever left
 * over. In `single` layout there are no Choices Pages at all: choices render
 * below the book instead, so a child's controls are never buried behind a
 * page turn on a phone.
 */
export type LeafLayout = "spread" | "single";

/**
 * The leaf or leaves on display together, and what a turn from here can
 * reach. `hiddenLeaves` is every leaf that exists but is not part of this
 * spread — the set a caller would make inert.
 */
export type LeafSpread = {
  leaves: readonly Leaf[];
  hiddenLeaves: readonly Leaf[];
  spreadCount: number;
  canTurnBack: boolean;
  canTurnForward: boolean;
};

export type LeafTurn = "previous" | "next";

/**
 * Whether moving the displayed spread from one index to another is a turn to
 * the immediate neighbour, or a jump to anywhere else.
 */
export type LeafMove = LeafTurn | "jump";

/**
 * Derives the book's leaves from the adventure's active path: the Cover
 * first, then, per scene on the path (the opening scene first, the scene at
 * `nodeId` last — including an ending, which is simply the last scene on a
 * finished path), a Scene leaf and, in `spread` layout only, its facing
 * Choices Page. Returns null when the path cannot be resolved, the same
 * condition `getActivePath` reports.
 */
export function getLeaves(
  story: BranchingStory,
  layout: LeafLayout,
  nodeId = story.currentNodeId
): Leaf[] | null {
  const path = getActivePath(story, nodeId);
  if (!path) return null;

  if (layout === "single") {
    return [
      { kind: "cover" },
      ...path.map((scene, scenePosition) => ({
        kind: "scene" as const,
        scene,
        scenePosition,
      })),
    ];
  }

  const leaves: Leaf[] = [{ kind: "cover" }];
  path.forEach((scene, scenePosition) => {
    leaves.push({ kind: "scene", scene, scenePosition });
    const nextScene = path[scenePosition + 1];
    const takenChoiceId = nextScene
      ? (scene.choices.find((choice) => choice.childId === nextScene.id)
          ?.id ?? null)
      : null;
    leaves.push({ kind: "choices", scene, scenePosition, takenChoiceId });
  });
  return leaves;
}

/**
 * Groups leaves into the spreads a layout displays. In `single` layout every
 * leaf is its own spread. In `spread` layout the Cover is never paired with a
 * Scene (CONTEXT.md), so it forms a spread on its own; the remaining leaves
 * pair up two at a time — always exactly, since a Scene and its Choices Page
 * are pushed together in `getLeaves`, leaving an even count after the Cover
 * in every state. No leaf is ever left without a partner.
 */
function groupIntoSpreads(
  leaves: readonly Leaf[],
  layout: LeafLayout
): (readonly Leaf[])[] {
  if (layout === "single") return leaves.map((leaf) => [leaf]);

  const spreads: (readonly Leaf[])[] = [];
  if (leaves.length > 0) spreads.push([leaves[0]]);
  for (let index = 1; index < leaves.length; index += 2) {
    spreads.push(leaves.slice(index, index + 2));
  }
  return spreads;
}

function clampSpreadIndex(
  spreads: readonly (readonly Leaf[])[],
  spreadIndex: number
): number {
  if (!Number.isFinite(spreadIndex)) return 0;
  return Math.min(Math.max(Math.trunc(spreadIndex), 0), spreads.length - 1);
}

/**
 * Resolves the spread on display at `displayedSpreadIndex`, settled into
 * range first, so a spread index left over from a book that has since
 * changed shape can never produce a blank or broken spread. Returns null
 * only for a book with no leaves at all.
 */
export function resolveLeafSpread(
  leaves: readonly Leaf[],
  displayedSpreadIndex: number,
  layout: LeafLayout
): LeafSpread | null {
  if (leaves.length === 0) return null;

  const spreads = groupIntoSpreads(leaves, layout);
  const spreadIndex = clampSpreadIndex(spreads, displayedSpreadIndex);
  const displayed = spreads[spreadIndex];
  const displayedLeaves = new Set(displayed);

  return {
    leaves: displayed,
    hiddenLeaves: leaves.filter((leaf) => !displayedLeaves.has(leaf)),
    spreadCount: spreads.length,
    canTurnBack: spreadIndex > 0,
    canTurnForward: spreadIndex < spreads.length - 1,
  };
}

/**
 * Steps one spread in either direction, clamping at both ends of the book.
 * The incoming spread index is clamped first, so stepping from a stale
 * position lands next to where the book actually settled.
 */
export function turnLeafSpread(
  leaves: readonly Leaf[],
  displayedSpreadIndex: number,
  layout: LeafLayout,
  turn: LeafTurn
): number {
  if (leaves.length === 0) return 0;

  const spreads = groupIntoSpreads(leaves, layout);
  const spreadIndex = clampSpreadIndex(spreads, displayedSpreadIndex);
  return clampSpreadIndex(
    spreads,
    turn === "next" ? spreadIndex + 1 : spreadIndex - 1
  );
}

/**
 * Classifies a change in displayed spread index as a turn to the immediate
 * neighbour or a jump elsewhere.
 */
export function classifySpreadMove(
  fromSpreadIndex: number,
  toSpreadIndex: number
): LeafMove {
  if (toSpreadIndex === fromSpreadIndex + 1) return "next";
  if (toSpreadIndex === fromSpreadIndex - 1) return "previous";
  return "jump";
}

/** The Leaf a scene sits on, or null when the scene is not in this book. */
export function findSceneLeaf(
  leaves: readonly Leaf[],
  sceneId: string
): Leaf | null {
  return (
    leaves.find(
      (leaf) => leaf.kind === "scene" && leaf.scene.id === sceneId
    ) ?? null
  );
}

/**
 * A leaf's own index in the book, per `getLeaves`'s fixed construction: the
 * Cover is leaf 0. In `single` layout a scene at active-path position `p` is
 * leaf `p + 1`. In `spread` layout a scene at position `p` is leaf `2p + 1`
 * and its Choices Page is leaf `2p + 2`. This is the page number the flip
 * engine's imperative API (`turnToPage`, `flip`) takes — the one place that
 * arithmetic is named, so a caller never re-derives it by hand.
 */
export function leafPageIndex(leaf: Leaf, layout: LeafLayout): number {
  if (leaf.kind === "cover") return 0;
  if (layout === "single") return leaf.scenePosition + 1;
  return leaf.kind === "scene"
    ? 2 * leaf.scenePosition + 1
    : 2 * leaf.scenePosition + 2;
}

/** The scene on a given leaf index, or null for the Cover or an out-of-range index. */
export function sceneAtLeafIndex(
  leaves: readonly Leaf[],
  leafIndex: number
): SceneNode | null {
  const leaf = leaves[leafIndex];
  return leaf?.kind === "scene" ? leaf.scene : null;
}

/**
 * The spread index that holds the leaf at `leafIndex` (the page-number space
 * the flip engine reports its position in via `leafPageIndex`), or null for
 * an out-of-range index. The reverse of resolving a scene to a spread index,
 * needed to translate a direct-manipulation turn — the child dragged, swiped
 * or corner-clicked the book — back into the app's displayed position, since
 * the engine reports where it landed as a leaf index rather than a scene id.
 */
export function spreadIndexAtLeafIndex(
  leaves: readonly Leaf[],
  layout: LeafLayout,
  leafIndex: number
): number | null {
  if (leafIndex < 0 || leafIndex >= leaves.length) return null;

  const spreads = groupIntoSpreads(leaves, layout);
  let consumed = 0;
  for (let spreadIndex = 0; spreadIndex < spreads.length; spreadIndex++) {
    consumed += spreads[spreadIndex].length;
    if (leafIndex < consumed) return spreadIndex;
  }
  return null;
}

/**
 * The spread index that displays the given scene, in the given layout, or
 * null when the scene is not in this book.
 */
export function findSceneSpreadIndex(
  leaves: readonly Leaf[],
  layout: LeafLayout,
  sceneId: string
): number | null {
  const leafIndex = leaves.findIndex(
    (leaf) => leaf.kind === "scene" && leaf.scene.id === sceneId
  );
  if (leafIndex === -1) return null;
  return spreadIndexAtLeafIndex(leaves, layout, leafIndex);
}

/**
 * The child's position in the story, in scenes — not leaves, per CONTEXT.md.
 * Null when the displayed spread shows no scene (the Cover alone).
 */
export function scenePositionInSpread(spread: LeafSpread): number | null {
  const sceneLeaf = spread.leaves.find(
    (leaf): leaf is Extract<Leaf, { kind: "scene" }> => leaf.kind === "scene"
  );
  return sceneLeaf ? sceneLeaf.scenePosition : null;
}

function sameLeaf(a: Leaf, b: Leaf): boolean {
  if (a.kind === "cover" || b.kind === "cover") return a.kind === b.kind;
  if (a.kind !== b.kind) return false;
  return a.scene.id === b.scene.id;
}

/**
 * True when the next leaf sequence holds a different leaf at a position the
 * previous sequence also held — the signature of jumping onto a branch that
 * was not on the path before, which replaces those leaves rather than
 * extending or trimming them. A path that only grows longer, or is trimmed
 * from the end, with every remaining leaf the same as before, is not a
 * Rewrite: only a genuine substitution counts.
 */
export function leavesWereRewritten(
  previousLeaves: readonly Leaf[],
  nextLeaves: readonly Leaf[]
): boolean {
  const overlap = Math.min(previousLeaves.length, nextLeaves.length);
  for (let index = 0; index < overlap; index++) {
    if (!sameLeaf(previousLeaves[index], nextLeaves[index])) return true;
  }
  return false;
}

/**
 * The most words a Scene's prose may hold and still fit its Leaf.
 *
 * Estimated rather than measured: the fixed-size Leaf the reading engine
 * will render onto (plans/page-flip-book.md, "Page geometry") has not been
 * built yet, so there is no real leaf box in this repo to measure against.
 * This is a typographic calculation against the current storybook type
 * scale instead, standing in until Phase 2 of that plan fixes real
 * dimensions and this constant can be replaced with an actual measurement.
 *
 * Assumed box: 480x820 content px — a single spread leaf at a comfortable
 * reading measure, once the book has a dedicated area rather than sharing
 * width with the sidebar as it does today (app/_components/StoryGame.tsx).
 * Assumed type scale: `font-story` (Lora) at the desktop step used today in
 * `StoryBook.tsx`'s `StoryText` — `sm:text-xl`/`sm:leading-10`, 20px/40px.
 * At ~0.475em average glyph advance for a serif text face, 480px gives
 * ~50 characters per line; at ~5.7 characters per English word including
 * its trailing space, that is ~8.7 words per line. 820px / 40px line-height
 * gives 20 lines. 20 x 8.7 ~ 174 words, rounded down for margin.
 */
export const SCENE_LEAF_WORD_CAPACITY = 170;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** False when a scene's prose can no longer fit its leaf. */
export function sceneFitsLeaf(scene: SceneNode): boolean {
  return wordCount(scene.text) <= SCENE_LEAF_WORD_CAPACITY;
}
