import { describe, expect, it } from "vitest";
import {
  createOpeningStory,
  deleteBranch,
  linkConclusion,
  linkSuggestedContinuation,
  navigateToNode,
  PATH_SCENE_LIMIT,
  type BranchingStory,
} from "./branching-story";
import {
  classifyPageMove,
  findPageIndex,
  getBookPages,
  pagesWereRewritten,
  resolveSpread,
  turnPage,
} from "./story-book";

function buildOpeningStory(): BranchingStory {
  return createOpeningStory({
    storyId: "story-1",
    rootNodeId: "scene-1",
    choiceIds: ["choice-1a", "choice-1b"],
    category: "magical-kingdom",
    title: "Mina and the Moonlit Gate",
    answers: { name: "Mina", age: "8" },
    scene: {
      text: "Mina and Pip discovered a moonlit gate beside the castle.",
      mapLabel: "Moonlit Gate",
      suggestions: ["Open the silver gate", "Follow the singing fox"],
    },
    now: "2026-07-22T12:00:00.000Z",
  });
}

/** Extends the active path by `count` suggested continuations. */
function growPath(story: BranchingStory, count: number): BranchingStory {
  let grown = story;
  for (let step = 0; step < count; step++) {
    const index = step + 2;
    const parent = grown.nodes[grown.currentNodeId];
    const linked = linkSuggestedContinuation(grown, {
      parentNodeId: parent.id,
      choiceId: parent.choices[0].id,
      childNodeId: `scene-${index}`,
      childChoiceIds: [`choice-${index}a`, `choice-${index}b`],
      scene: {
        text: `Scene ${index} of the adventure.`,
        mapLabel: `Scene ${index}`,
        normalizedDecision: `Decision ${index}`,
        suggestions: [`Go left ${index}`, `Go right ${index}`],
      },
      now: "2026-07-22T12:00:00.000Z",
    });
    if (!linked.ok) throw new Error(`could not grow path: ${linked.reason}`);
    grown = linked.story;
  }
  return grown;
}

/**
 * A path grown to the 12-scene limit: continuations fill every slot but the
 * last, which the limits reserve for a conclusion.
 */
function buildFullPathStory(): BranchingStory {
  const story = growPath(buildOpeningStory(), PATH_SCENE_LIMIT - 2);
  const finished = linkConclusion(story, {
    parentNodeId: story.currentNodeId,
    choiceId: "choice-finish",
    childNodeId: "scene-ending",
    scene: {
      text: "And so the adventure came to a happy close.",
      mapLabel: "The Happy Ending",
      normalizedDecision: "Finish this adventure",
    },
    now: "2026-07-22T12:00:00.000Z",
  });
  if (!finished.ok) throw new Error(`could not finish: ${finished.reason}`);
  return finished.story;
}

describe("getBookPages", () => {
  it("gives an opening story a single page", () => {
    const pages = getBookPages(buildOpeningStory());

    expect(pages).toEqual([
      {
        index: 0,
        scene: expect.objectContaining({ id: "scene-1", mapLabel: "Moonlit Gate" }),
      },
    ]);
  });

  it("numbers one page per scene along the active path, opening first", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 3));

    expect(pages?.map((page) => [page.index, page.scene.id])).toEqual([
      [0, "scene-1"],
      [1, "scene-2"],
      [2, "scene-3"],
      [3, "scene-4"],
    ]);
  });

  it("paginates a path at the scene limit without loss", () => {
    const story = buildFullPathStory();
    const pages = getBookPages(story);

    expect(pages).toHaveLength(PATH_SCENE_LIMIT);
    expect(pages?.[PATH_SCENE_LIMIT - 1].scene.id).toBe(story.currentNodeId);
    expect(pages?.map((page) => page.scene.id)).toEqual(
      Array.from({ length: PATH_SCENE_LIMIT - 1 }, (_, i) => `scene-${i + 1}`).concat(
        "scene-ending"
      )
    );
  });

  it("follows the path to an explicitly requested scene rather than the current one", () => {
    const story = growPath(buildOpeningStory(), 3);

    const pages = getBookPages(story, "scene-2");

    expect(pages?.map((page) => page.scene.id)).toEqual(["scene-1", "scene-2"]);
  });

  it("drops the branch the adventure moved away from", () => {
    const story = growPath(buildOpeningStory(), 3);
    const navigated = navigateToNode(story, "scene-2", "2026-07-22T13:00:00.000Z");
    if (!navigated.ok) throw new Error("could not navigate");

    expect(getBookPages(navigated.story)?.map((page) => page.scene.id)).toEqual([
      "scene-1",
      "scene-2",
    ]);
  });

  it("returns null when the scene is not in the story", () => {
    expect(getBookPages(buildOpeningStory(), "missing")).toBeNull();
  });
});

describe("resolveSpread", () => {
  it("leaves the left page empty on the first page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    const spread = resolveSpread(pages, 0);

    expect(spread).toEqual({
      left: null,
      right: pages[0],
      pageCount: 3,
      canTurnBack: false,
      canTurnForward: true,
    });
  });

  it("puts the scene read before on the left and the displayed scene on the right", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    const spread = resolveSpread(pages, 1);

    expect(spread).toEqual({
      left: pages[0],
      right: pages[1],
      pageCount: 3,
      canTurnBack: true,
      canTurnForward: true,
    });
  });

  it("cannot turn forward from the last page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(resolveSpread(pages, 2)).toMatchObject({
      left: pages[1],
      right: pages[2],
      canTurnBack: true,
      canTurnForward: false,
    });
  });

  it("has neither turn available in a one-page book", () => {
    const pages = getBookPages(buildOpeningStory())!;

    expect(resolveSpread(pages, 0)).toMatchObject({
      left: null,
      right: pages[0],
      pageCount: 1,
      canTurnBack: false,
      canTurnForward: false,
    });
  });

  it("settles a displayed page past the end onto the last page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(resolveSpread(pages, 9)).toMatchObject({ right: pages[2] });
  });

  it("settles a negative displayed page onto the first page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(resolveSpread(pages, -3)).toMatchObject({ right: pages[0] });
  });

  it("returns null for a book with no pages", () => {
    expect(resolveSpread([], 0)).toBeNull();
  });
});

describe("resolveSpread in single layout", () => {
  it("shows only the displayed page, with no left page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    const spread = resolveSpread(pages, 1, "single");

    expect(spread).toEqual({
      left: null,
      right: pages[1],
      pageCount: 3,
      canTurnBack: true,
      canTurnForward: true,
    });
  });

  it("has no left page even on the opening page", () => {
    const pages = getBookPages(buildOpeningStory())!;

    expect(resolveSpread(pages, 0, "single")).toMatchObject({
      left: null,
      right: pages[0],
    });
  });

  it("turn availability matches spread mode at the same page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(resolveSpread(pages, 2, "single")).toMatchObject({
      canTurnBack: true,
      canTurnForward: false,
    });
  });
});

describe("turnPage", () => {
  it("steps forward one page at a time", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 3))!;

    expect(turnPage(pages, 0, "next")).toBe(1);
    expect(turnPage(pages, 1, "next")).toBe(2);
  });

  it("steps back one page at a time", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 3))!;

    expect(turnPage(pages, 2, "previous")).toBe(1);
  });

  it("clamps at the last page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(turnPage(pages, 2, "next")).toBe(2);
  });

  it("clamps at the first page", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(turnPage(pages, 0, "previous")).toBe(0);
  });

  it("clamps a displayed page that is already out of range", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 2))!;

    expect(turnPage(pages, 40, "next")).toBe(2);
    expect(turnPage(pages, 40, "previous")).toBe(1);
    expect(turnPage(pages, -40, "previous")).toBe(0);
  });

  it("stays on the first page of an empty book", () => {
    expect(turnPage([], 0, "next")).toBe(0);
  });

  it("reaches every scene on a path at the scene limit", () => {
    const pages = getBookPages(buildFullPathStory())!;

    const visited: string[] = [];
    let index = 0;
    for (let turn = 0; turn < PATH_SCENE_LIMIT; turn++) {
      visited.push(pages[index].scene.id);
      index = turnPage(pages, index, "next");
    }

    expect(visited).toEqual(pages.map((page) => page.scene.id));
  });
});

describe("pagesWereRewritten", () => {
  /** A root with two already-generated branches: scene-2 and scene-3. */
  function buildTwoBranchStory(): BranchingStory {
    const story = buildOpeningStory();
    const firstBranch = linkSuggestedContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-1a",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-2a", "choice-2b"],
      scene: {
        text: "Mina and Pip stepped through the silver gate into the garden.",
        mapLabel: "Silver Garden",
        normalizedDecision: "Open the silver gate",
        suggestions: ["Look for the fountain", "Follow the path"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    if (!firstBranch.ok) throw new Error("setup failed");

    const backAtRoot: BranchingStory = {
      ...firstBranch.story,
      currentNodeId: "scene-1",
    };
    const secondBranch = linkSuggestedContinuation(backAtRoot, {
      parentNodeId: "scene-1",
      choiceId: "choice-1b",
      childNodeId: "scene-3",
      childChoiceIds: ["choice-3a", "choice-3b"],
      scene: {
        text: "Mina and Pip followed the singing fox into the deep woods.",
        mapLabel: "Deep Woods",
        normalizedDecision: "Follow the singing fox",
        suggestions: ["Chase the fox", "Call out for help"],
      },
      now: "2026-07-22T12:06:00.000Z",
    });
    if (!secondBranch.ok) throw new Error("setup failed");
    return secondBranch.story;
  }

  it("is true when a direct jump lands on a different, already-generated branch", () => {
    const story = { ...buildTwoBranchStory(), currentNodeId: "scene-2" };
    const previousPages = getBookPages(story)!;

    const navigated = navigateToNode(story, "scene-3", "2026-07-22T13:00:00.000Z");
    if (!navigated.ok) throw new Error("could not navigate");
    const nextPages = getBookPages(navigated.story)!;

    expect(pagesWereRewritten(previousPages, nextPages)).toBe(true);
  });

  it("is false when a path only grows longer", () => {
    const story = growPath(buildOpeningStory(), 3);
    const previousPages = getBookPages(story, "scene-3")!;
    const nextPages = getBookPages(story)!;

    expect(pagesWereRewritten(previousPages, nextPages)).toBe(false);
  });

  it("is false when a path removal trims pages from the end", () => {
    const story = growPath(buildOpeningStory(), 2);
    const previousPages = getBookPages(story)!;

    const removed = deleteBranch(story, "scene-2", "2026-07-22T13:00:00.000Z");
    if (!removed.ok) throw new Error("could not delete");
    const nextPages = getBookPages(removed.story)!;

    expect(pagesWereRewritten(previousPages, nextPages)).toBe(false);
  });

  it("is false when navigating back to an ancestor, leaving its pages untouched", () => {
    const story = growPath(buildOpeningStory(), 2);
    const previousPages = getBookPages(story)!;

    const navigated = navigateToNode(story, "scene-2", "2026-07-22T13:00:00.000Z");
    if (!navigated.ok) throw new Error("could not navigate");
    const nextPages = getBookPages(navigated.story)!;

    expect(pagesWereRewritten(previousPages, nextPages)).toBe(false);
  });

  it("is false when a removed path is restored to exactly what it was", () => {
    const story = growPath(buildOpeningStory(), 2);
    const previousPages = getBookPages(story)!;

    const removed = deleteBranch(story, "scene-2", "2026-07-22T13:00:00.000Z");
    if (!removed.ok) throw new Error("could not delete");
    // Restoring is just swapping back to the pre-removal snapshot.
    const nextPages = getBookPages(story)!;

    expect(pagesWereRewritten(previousPages, nextPages)).toBe(false);
    // Sanity check that the removal itself was in fact a trim, not a rewrite.
    expect(pagesWereRewritten(previousPages, getBookPages(removed.story)!)).toBe(
      false
    );
  });
});

describe("classifyPageMove", () => {
  it("is a next turn when moving to the immediate following page", () => {
    expect(classifyPageMove(3, 4)).toBe("next");
  });

  it("is a previous turn when moving to the immediate preceding page", () => {
    expect(classifyPageMove(3, 2)).toBe("previous");
  });

  it("is a jump when moving more than one page ahead", () => {
    expect(classifyPageMove(0, 5)).toBe("jump");
  });

  it("is a jump when moving more than one page back", () => {
    expect(classifyPageMove(5, 0)).toBe("jump");
  });

  it("is a jump when the index does not change", () => {
    expect(classifyPageMove(2, 2)).toBe("jump");
  });
});

describe("findPageIndex", () => {
  it("finds the page a scene sits on", () => {
    const pages = getBookPages(growPath(buildOpeningStory(), 3))!;

    expect(findPageIndex(pages, "scene-3")).toBe(2);
  });

  it("returns null for a scene that is not on the path", () => {
    const story = growPath(buildOpeningStory(), 2);
    const finished = linkConclusion(story, {
      parentNodeId: story.currentNodeId,
      choiceId: "choice-finish",
      childNodeId: "scene-ending",
      scene: {
        text: "And so the adventure came to a happy close.",
        mapLabel: "The Happy Ending",
        normalizedDecision: "Finish this adventure",
      },
      now: "2026-07-22T12:00:00.000Z",
    });
    if (!finished.ok) throw new Error("could not finish");
    const pages = getBookPages(finished.story, "scene-3")!;

    expect(findPageIndex(pages, "scene-ending")).toBeNull();
  });
});
