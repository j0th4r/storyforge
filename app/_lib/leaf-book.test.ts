import { describe, expect, it } from "vitest";
import {
  createOpeningStory,
  deleteBranch,
  linkConclusion,
  linkSuggestedContinuation,
  navigateToNode,
  PATH_SCENE_LIMIT,
  type BranchingStory,
  type SceneNode,
} from "./branching-story";
import {
  classifySpreadMove,
  findSceneLeaf,
  findSceneSpreadIndex,
  getLeaves,
  leafPageIndex,
  leavesWereRewritten,
  resolveLeafSpread,
  sceneAtLeafIndex,
  sceneFitsLeaf,
  scenePositionInSpread,
  SCENE_LEAF_WORD_CAPACITY,
  spreadIndexAtLeafIndex,
  turnLeafSpread,
  type Leaf,
  type LeafLayout,
} from "./leaf-book";
import { SCENE_MAX_WORDS } from "./story-generation";

const LAYOUTS: LeafLayout[] = ["spread", "single"];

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

function finishStory(story: BranchingStory): BranchingStory {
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

function isSceneLeaf(
  leaf: Leaf
): leaf is Extract<Leaf, { kind: "scene" }> {
  return leaf.kind === "scene";
}

describe("getLeaves", () => {
  it.each(LAYOUTS)(
    "puts the Cover first and one Leaf per Scene after it, in %s layout",
    (layout) => {
      const leaves = getLeaves(growPath(buildOpeningStory(), 3), layout);

      expect(leaves?.[0]).toEqual({ kind: "cover" });
      expect(
        leaves?.slice(1).map((leaf) => isSceneLeaf(leaf) && leaf.scene.id)
      ).toEqual(["scene-1", "scene-2", "scene-3", "scene-4"]);
    }
  );

  it.each(LAYOUTS)(
    "numbers scene position along the path, opening scene first, in %s layout",
    (layout) => {
      const leaves = getLeaves(growPath(buildOpeningStory(), 2), layout)!;

      expect(
        leaves
          .filter(isSceneLeaf)
          .map((leaf) => [leaf.scenePosition, leaf.scene.id])
      ).toEqual([
        [0, "scene-1"],
        [1, "scene-2"],
        [2, "scene-3"],
      ]);
    }
  );

  it("gives a fresh adventure just the Cover and the opening scene", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread");

    expect(leaves).toEqual([
      { kind: "cover" },
      expect.objectContaining({
        kind: "scene",
        scenePosition: 0,
        scene: expect.objectContaining({ id: "scene-1" }),
      }),
    ]);
  });

  it("includes the ending as an ordinary scene leaf", () => {
    const story = finishStory(growPath(buildOpeningStory(), 2));
    const leaves = getLeaves(story, "spread")!;

    const last = leaves[leaves.length - 1];
    expect(isSceneLeaf(last) && last.scene.isEnding).toBe(true);
    expect(isSceneLeaf(last) && last.scene.id).toBe("scene-ending");
  });

  it("composes the same leaves in both layouts at this stage", () => {
    const story = growPath(buildOpeningStory(), 4);

    expect(getLeaves(story, "spread")).toEqual(getLeaves(story, "single"));
  });

  it("follows the path to an explicitly requested scene rather than the current one", () => {
    const story = growPath(buildOpeningStory(), 3);

    const leaves = getLeaves(story, "spread", "scene-2")!;

    expect(leaves.filter(isSceneLeaf).map((leaf) => leaf.scene.id)).toEqual([
      "scene-1",
      "scene-2",
    ]);
  });

  it("returns null when the scene is not in the story", () => {
    expect(getLeaves(buildOpeningStory(), "spread", "missing")).toBeNull();
  });
});

describe("scene <-> leaf mapping", () => {
  it.each(LAYOUTS)(
    "finds the leaf a scene sits on, in %s layout",
    (layout) => {
      const leaves = getLeaves(growPath(buildOpeningStory(), 3), layout)!;

      const leaf = findSceneLeaf(leaves, "scene-3");

      expect(isSceneLeaf(leaf!) && leaf.scene.id).toBe("scene-3");
    }
  );

  it("returns null for a scene that is not on the path", () => {
    const story = finishStory(growPath(buildOpeningStory(), 2));
    const leaves = getLeaves(story, "spread", "scene-3")!;

    expect(findSceneLeaf(leaves, "scene-ending")).toBeNull();
  });

  it.each(LAYOUTS)(
    "finds the scene at a leaf index, in %s layout",
    (layout) => {
      const leaves = getLeaves(growPath(buildOpeningStory(), 3), layout)!;

      expect(sceneAtLeafIndex(leaves, 0)).toBeNull(); // the Cover
      expect(sceneAtLeafIndex(leaves, 1)?.id).toBe("scene-1");
      expect(sceneAtLeafIndex(leaves, 4)?.id).toBe("scene-4");
    }
  );

  it("returns null for an out-of-range leaf index", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread")!;

    expect(sceneAtLeafIndex(leaves, 99)).toBeNull();
    expect(sceneAtLeafIndex(leaves, -1)).toBeNull();
  });
});

describe("leafPageIndex", () => {
  it("is 0 for the Cover and scenePosition + 1 for a scene", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    expect(leafPageIndex(leaves[0])).toBe(0);
    expect(leafPageIndex(leaves[1])).toBe(1);
    expect(leafPageIndex(leaves[3])).toBe(3);
  });
});

describe("resolveLeafSpread", () => {
  it("shows the Cover alone, with every other leaf hidden, in spread layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    const spread = resolveLeafSpread(leaves, 0, "spread")!;

    expect(spread.leaves).toEqual([{ kind: "cover" }]);
    expect(spread.hiddenLeaves).toHaveLength(leaves.length - 1);
    expect(spread.canTurnBack).toBe(false);
    expect(spread.canTurnForward).toBe(true);
  });

  it("pairs the first two scenes into the next spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    const spread = resolveLeafSpread(leaves, 1, "spread")!;

    expect(
      spread.leaves.map((leaf) => isSceneLeaf(leaf) && leaf.scene.id)
    ).toEqual(["scene-1", "scene-2"]);
    expect(spread.canTurnBack).toBe(true);
    expect(spread.canTurnForward).toBe(true);
  });

  it("shows a final unpartnered scene alone when the pairing leaves one over", () => {
    // Cover + 3 scenes: spreads are [cover], [1,2], [3] — the last is alone.
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    const spread = resolveLeafSpread(leaves, 2, "spread")!;

    expect(
      spread.leaves.map((leaf) => isSceneLeaf(leaf) && leaf.scene.id)
    ).toEqual(["scene-3"]);
    expect(spread.canTurnForward).toBe(false);
  });

  it("shows every leaf on its own spread in single layout, cover included", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "single")!;

    expect(resolveLeafSpread(leaves, 0, "single")).toMatchObject({
      leaves: [{ kind: "cover" }],
    });
    const second = resolveLeafSpread(leaves, 1, "single")!;
    expect(isSceneLeaf(second.leaves[0]) && second.leaves[0].scene.id).toBe(
      "scene-1"
    );
    expect(second.leaves).toHaveLength(1);
  });

  it("settles a spread index past the end onto the last spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    expect(resolveLeafSpread(leaves, 99, "spread")).toMatchObject({
      canTurnForward: false,
    });
  });

  it("settles a negative spread index onto the first spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    expect(resolveLeafSpread(leaves, -5, "spread")).toMatchObject({
      leaves: [{ kind: "cover" }],
    });
  });

  it("returns null for a book with no leaves", () => {
    expect(resolveLeafSpread([], 0, "spread")).toBeNull();
  });
});

describe("no adventure leaves a leaf without a home spread", () => {
  it.each(LAYOUTS)(
    "accounts for every leaf across a range of path lengths, in %s layout",
    (layout) => {
      for (let count = 0; count <= 6; count++) {
        const leaves = getLeaves(growPath(buildOpeningStory(), count), layout)!;
        const spreads: Leaf[] = [];
        for (let index = 0; index < leaves.length; index++) {
          const spread = resolveLeafSpread(leaves, index, layout)!;
          spreads.push(...spread.leaves);
        }
        // Every leaf is reachable from some spread index — none is stranded.
        for (const leaf of leaves) {
          expect(spreads).toContainEqual(leaf);
        }
      }
    }
  );
});

describe("turnLeafSpread and classifySpreadMove", () => {
  it("steps forward and back one spread at a time", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    expect(turnLeafSpread(leaves, 0, "spread", "next")).toBe(1);
    expect(turnLeafSpread(leaves, 1, "spread", "next")).toBe(2);
    expect(turnLeafSpread(leaves, 2, "spread", "previous")).toBe(1);
  });

  it("clamps at the last spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;
    const lastSpreadIndex = resolveLeafSpread(leaves, 0, "spread")!.spreadCount - 1;

    expect(turnLeafSpread(leaves, lastSpreadIndex, "spread", "next")).toBe(
      lastSpreadIndex
    );
  });

  it("clamps at the first spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    expect(turnLeafSpread(leaves, 0, "spread", "previous")).toBe(0);
  });

  it("clamps a displayed spread index that is already out of range", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    expect(turnLeafSpread(leaves, 40, "spread", "next")).toBe(
      resolveLeafSpread(leaves, 0, "spread")!.spreadCount - 1
    );
    expect(turnLeafSpread(leaves, -40, "spread", "previous")).toBe(0);
  });

  it("stays put on an empty book", () => {
    expect(turnLeafSpread([], 0, "spread", "next")).toBe(0);
  });

  it("reaches every spread of a path at the scene limit", () => {
    const leaves = getLeaves(finishStory(growPath(buildOpeningStory(), PATH_SCENE_LIMIT - 3)), "spread")!;
    const spreadCount = resolveLeafSpread(leaves, 0, "spread")!.spreadCount;

    const visitedSceneIds: string[] = [];
    let index = 0;
    for (let turn = 0; turn < spreadCount; turn++) {
      const spread = resolveLeafSpread(leaves, index, "spread")!;
      visitedSceneIds.push(
        ...spread.leaves.filter(isSceneLeaf).map((leaf) => leaf.scene.id)
      );
      index = turnLeafSpread(leaves, index, "spread", "next");
    }

    expect(visitedSceneIds).toEqual(
      leaves.filter(isSceneLeaf).map((leaf) => leaf.scene.id)
    );
  });

  it("classifies a step to the immediate following spread as next", () => {
    expect(classifySpreadMove(1, 2)).toBe("next");
  });

  it("classifies a step to the immediate preceding spread as previous", () => {
    expect(classifySpreadMove(2, 1)).toBe("previous");
  });

  it("classifies anything else as a jump", () => {
    expect(classifySpreadMove(0, 5)).toBe("jump");
    expect(classifySpreadMove(5, 0)).toBe("jump");
    expect(classifySpreadMove(2, 2)).toBe("jump");
  });
});

describe("findSceneSpreadIndex", () => {
  it("finds the spread that pairs a scene with its neighbour, in spread layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    // Cover=spread 0, [scene-1,scene-2]=spread 1, [scene-3,scene-4]=spread 2.
    expect(findSceneSpreadIndex(leaves, "spread", "scene-1")).toBe(1);
    expect(findSceneSpreadIndex(leaves, "spread", "scene-2")).toBe(1);
    expect(findSceneSpreadIndex(leaves, "spread", "scene-4")).toBe(2);
  });

  it("gives every scene its own spread in single layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "single")!;

    expect(findSceneSpreadIndex(leaves, "single", "scene-1")).toBe(1);
    expect(findSceneSpreadIndex(leaves, "single", "scene-4")).toBe(4);
  });

  it("returns null for a scene not in the book", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread")!;

    expect(findSceneSpreadIndex(leaves, "spread", "missing")).toBeNull();
  });
});

describe("spreadIndexAtLeafIndex", () => {
  it("agrees with findSceneSpreadIndex for every scene, in both layouts", () => {
    for (const layout of LAYOUTS) {
      const leaves = getLeaves(growPath(buildOpeningStory(), 3), layout)!;

      leaves.forEach((leaf, leafIndex) => {
        const expected =
          leaf.kind === "cover"
            ? 0
            : findSceneSpreadIndex(leaves, layout, leaf.scene.id);

        expect(spreadIndexAtLeafIndex(leaves, layout, leafIndex)).toBe(
          expected
        );
      });
    }
  });

  it("returns null for an out-of-range leaf index", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread")!;

    expect(spreadIndexAtLeafIndex(leaves, "spread", 99)).toBeNull();
    expect(spreadIndexAtLeafIndex(leaves, "spread", -1)).toBeNull();
  });

  it("returns null for an empty book", () => {
    expect(spreadIndexAtLeafIndex([], "spread", 0)).toBeNull();
  });
});

describe("scenePositionInSpread", () => {
  it("is null while the Cover alone is on display", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread")!;

    expect(scenePositionInSpread(resolveLeafSpread(leaves, 0, "spread")!)).toBeNull();
  });

  it("reports the leading scene's position on a paired spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    const spread = resolveLeafSpread(leaves, 1, "spread")!;

    expect(scenePositionInSpread(spread)).toBe(0);
  });

  it("differs from the raw leaf index, which counts the Cover too", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 1), "single")!;

    // scene-2 is leaf index 2 (after the Cover and scene-1), but scene
    // position 1 — the counter must report the latter.
    const spread = resolveLeafSpread(leaves, 2, "single")!;
    expect(scenePositionInSpread(spread)).toBe(1);
  });
});

describe("leavesWereRewritten", () => {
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

  it("is true when a jump lands on a different, already-generated branch", () => {
    const story = { ...buildTwoBranchStory(), currentNodeId: "scene-2" };
    const previousLeaves = getLeaves(story, "spread")!;

    const navigated = navigateToNode(story, "scene-3", "2026-07-22T13:00:00.000Z");
    if (!navigated.ok) throw new Error("could not navigate");
    const nextLeaves = getLeaves(navigated.story, "spread")!;

    expect(leavesWereRewritten(previousLeaves, nextLeaves)).toBe(true);
  });

  it("is false when a path only grows longer", () => {
    const story = growPath(buildOpeningStory(), 3);
    const previousLeaves = getLeaves(story, "spread", "scene-3")!;
    const nextLeaves = getLeaves(story, "spread")!;

    expect(leavesWereRewritten(previousLeaves, nextLeaves)).toBe(false);
  });

  it("is false when a path removal trims leaves from the end", () => {
    const story = growPath(buildOpeningStory(), 2);
    const previousLeaves = getLeaves(story, "spread")!;

    const removed = deleteBranch(story, "scene-2", "2026-07-22T13:00:00.000Z");
    if (!removed.ok) throw new Error("could not delete");
    const nextLeaves = getLeaves(removed.story, "spread")!;

    expect(leavesWereRewritten(previousLeaves, nextLeaves)).toBe(false);
  });

  it("is false when navigating back to an ancestor, leaving its leaves untouched", () => {
    const story = growPath(buildOpeningStory(), 2);
    const previousLeaves = getLeaves(story, "spread")!;

    const navigated = navigateToNode(story, "scene-2", "2026-07-22T13:00:00.000Z");
    if (!navigated.ok) throw new Error("could not navigate");
    const nextLeaves = getLeaves(navigated.story, "spread")!;

    expect(leavesWereRewritten(previousLeaves, nextLeaves)).toBe(false);
  });
});

describe("sceneFitsLeaf", () => {
  function sceneWithWords(count: number): SceneNode {
    return {
      id: "scene-x",
      parentId: null,
      text: Array.from({ length: count }, (_, i) => `word${i}`).join(" "),
      mapLabel: "Test Scene",
      incomingDecision: null,
      isEnding: false,
      choices: [],
    };
  }

  it("fits a scene at the generation word cap", () => {
    expect(sceneFitsLeaf(sceneWithWords(SCENE_MAX_WORDS))).toBe(true);
  });

  it("fails a scene that has outgrown the leaf's capacity", () => {
    expect(sceneFitsLeaf(sceneWithWords(SCENE_LEAF_WORD_CAPACITY + 1))).toBe(false);
  });

  it("guards against the generation word cap ever outgrowing the leaf", () => {
    // If SCENE_MAX_WORDS is ever raised past what a leaf can hold, this is
    // the test that fails — at the source, rather than as a silently
    // clipped story.
    expect(SCENE_MAX_WORDS).toBeLessThanOrEqual(SCENE_LEAF_WORD_CAPACITY);
  });
});
