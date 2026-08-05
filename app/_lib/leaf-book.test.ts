import { describe, expect, it } from "vitest";
import {
  createOpeningStory,
  linkConclusion,
  linkSuggestedContinuation,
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

function isChoicesLeaf(
  leaf: Leaf
): leaf is Extract<Leaf, { kind: "choices" }> {
  return leaf.kind === "choices";
}

describe("getLeaves", () => {
  it.each(LAYOUTS)(
    "puts the Cover first and one Scene leaf per Scene after it, in %s layout",
    (layout) => {
      const leaves = getLeaves(growPath(buildOpeningStory(), 3), layout);

      expect(leaves?.[0]).toEqual({ kind: "cover" });
      expect(
        leaves?.filter(isSceneLeaf).map((leaf) => leaf.scene.id)
      ).toEqual(["scene-1", "scene-2", "scene-3", "scene-4"]);
    }
  );

  it("interleaves each Scene with its own Choices Page, in spread layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    expect(leaves.map((leaf) => leaf.kind)).toEqual([
      "cover",
      "scene",
      "choices",
      "scene",
      "choices",
      "scene",
      "choices",
    ]);
    leaves.slice(1).forEach((leaf) => {
      if (leaf.kind === "scene" || leaf.kind === "choices") {
        expect(leaf.scene).toBeDefined();
      }
    });
  });

  it("produces no Choices Pages at all, in single layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "single")!;

    expect(leaves.some((leaf) => leaf.kind === "choices")).toBe(false);
    expect(leaves.map((leaf) => leaf.kind)).toEqual([
      "cover",
      "scene",
      "scene",
      "scene",
    ]);
  });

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

  it("gives a fresh adventure just the Cover, the opening scene, and its Choices Page", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread");

    expect(leaves).toEqual([
      { kind: "cover" },
      expect.objectContaining({
        kind: "scene",
        scenePosition: 0,
        scene: expect.objectContaining({ id: "scene-1" }),
      }),
      expect.objectContaining({
        kind: "choices",
        scenePosition: 0,
        takenChoiceId: null,
        scene: expect.objectContaining({ id: "scene-1" }),
      }),
    ]);
  });

  it("includes the ending as an ordinary scene leaf, with its own Choices Page", () => {
    const story = finishStory(growPath(buildOpeningStory(), 2));
    const leaves = getLeaves(story, "spread")!;

    const lastScene = leaves.filter(isSceneLeaf).at(-1)!;
    expect(lastScene.scene.isEnding).toBe(true);
    expect(lastScene.scene.id).toBe("scene-ending");

    const lastChoices = leaves.filter(isChoicesLeaf).at(-1)!;
    expect(lastChoices.scene.id).toBe("scene-ending");
    expect(lastChoices.takenChoiceId).toBeNull();
  });

  it("has twice as many leaves after the Cover in spread layout as in single layout", () => {
    const story = growPath(buildOpeningStory(), 4);

    expect(getLeaves(story, "spread")!.length - 1).toBe(
      2 * (getLeaves(story, "single")!.length - 1)
    );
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

  it("finds the scene at a leaf index, in spread layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    expect(sceneAtLeafIndex(leaves, 0)).toBeNull(); // the Cover
    expect(sceneAtLeafIndex(leaves, 1)?.id).toBe("scene-1"); // scene-1
    expect(sceneAtLeafIndex(leaves, 2)).toBeNull(); // scene-1's Choices Page
    expect(sceneAtLeafIndex(leaves, 7)?.id).toBe("scene-4"); // scene-4
  });

  it("finds the scene at a leaf index, in single layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "single")!;

    expect(sceneAtLeafIndex(leaves, 0)).toBeNull(); // the Cover
    expect(sceneAtLeafIndex(leaves, 1)?.id).toBe("scene-1");
    expect(sceneAtLeafIndex(leaves, 4)?.id).toBe("scene-4");
  });

  it("returns null for an out-of-range leaf index", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread")!;

    expect(sceneAtLeafIndex(leaves, 99)).toBeNull();
    expect(sceneAtLeafIndex(leaves, -1)).toBeNull();
  });
});

describe("Choices Page composition", () => {
  it("marks the taken choice on a scene's Choices Page once a later scene follows it", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    const firstChoices = leaves.filter(isChoicesLeaf)[0];
    expect(firstChoices.scene.id).toBe("scene-1");
    expect(firstChoices.takenChoiceId).toBe("choice-1a");
  });

  it("leaves takenChoiceId null on the current scene's Choices Page — the live decision point", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 2), "spread")!;

    const lastChoices = leaves.filter(isChoicesLeaf).at(-1)!;
    expect(lastChoices.scene.id).toBe("scene-3");
    expect(lastChoices.takenChoiceId).toBeNull();
  });
});

describe("leafPageIndex", () => {
  it("is 0 for the Cover, 2p+1 for a scene, and 2p+2 for its Choices Page, in spread layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    expect(leafPageIndex(leaves[0], "spread")).toBe(0); // cover
    expect(leafPageIndex(leaves[1], "spread")).toBe(1); // scene-1
    expect(leafPageIndex(leaves[2], "spread")).toBe(2); // scene-1's choices
    expect(leafPageIndex(leaves[3], "spread")).toBe(3); // scene-2
    expect(leafPageIndex(leaves[4], "spread")).toBe(4); // scene-2's choices
  });

  it("is 0 for the Cover and scenePosition + 1 for a scene, in single layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "single")!;

    expect(leafPageIndex(leaves[0], "single")).toBe(0);
    expect(leafPageIndex(leaves[1], "single")).toBe(1);
    expect(leafPageIndex(leaves[3], "single")).toBe(3);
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

  it("pairs a scene with its own Choices Page into the next spread", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    const spread = resolveLeafSpread(leaves, 1, "spread")!;

    expect(spread.leaves.map((leaf) => leaf.kind)).toEqual([
      "scene",
      "choices",
    ]);
    expect(isSceneLeaf(spread.leaves[0]) && spread.leaves[0].scene.id).toBe(
      "scene-1"
    );
    expect(isChoicesLeaf(spread.leaves[1]) && spread.leaves[1].scene.id).toBe(
      "scene-1"
    );
    expect(spread.canTurnBack).toBe(true);
    expect(spread.canTurnForward).toBe(true);
  });

  it("pairs every scene with its Choices Page, leaving no leaf unpartnered, across a range of path lengths", () => {
    for (let count = 0; count <= 6; count++) {
      const leaves = getLeaves(growPath(buildOpeningStory(), count), "spread")!;
      const spreadCount = resolveLeafSpread(leaves, 0, "spread")!.spreadCount;

      for (let index = 1; index < spreadCount; index++) {
        const spread = resolveLeafSpread(leaves, index, "spread")!;
        expect(spread.leaves.map((leaf) => leaf.kind)).toEqual([
          "scene",
          "choices",
        ]);
      }
    }
  });

  it("pairs the ending scene with its Choices Page too", () => {
    const leaves = getLeaves(finishStory(growPath(buildOpeningStory(), 2)), "spread")!;
    const spreadCount = resolveLeafSpread(leaves, 0, "spread")!.spreadCount;

    const lastSpread = resolveLeafSpread(leaves, spreadCount - 1, "spread")!;

    expect(lastSpread.leaves.map((leaf) => leaf.kind)).toEqual([
      "scene",
      "choices",
    ]);
    expect(
      isSceneLeaf(lastSpread.leaves[0]) && lastSpread.leaves[0].scene.isEnding
    ).toBe(true);
    expect(lastSpread.canTurnForward).toBe(false);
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
  it("finds the spread that pairs a scene with its own Choices Page, in spread layout", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    // Cover=spread 0, [scene-1,choices-1]=spread 1, ... [scene-4,choices-4]=spread 4.
    expect(findSceneSpreadIndex(leaves, "spread", "scene-1")).toBe(1);
    expect(findSceneSpreadIndex(leaves, "spread", "scene-2")).toBe(2);
    expect(findSceneSpreadIndex(leaves, "spread", "scene-4")).toBe(4);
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
  // The value the tracker's marker consumes (#25): naming the Scene of
  // whichever Spread is on display, for every position the child can reach —
  // a Scene, a Spread flipped back to, and the Cover.

  it("is null while the Cover alone is on display", () => {
    const leaves = getLeaves(buildOpeningStory(), "spread")!;

    expect(scenePositionInSpread(resolveLeafSpread(leaves, 0, "spread")!)).toBeNull();
  });

  it("reports the scene currently being read", () => {
    const story = growPath(buildOpeningStory(), 3);
    const leaves = getLeaves(story, "spread")!;

    const currentSpreadIndex = findSceneSpreadIndex(
      leaves,
      "spread",
      story.currentNodeId
    )!;
    const spread = resolveLeafSpread(leaves, currentSpreadIndex, "spread")!;

    expect(scenePositionInSpread(spread)).toBe(3);
  });

  it("reports the leading scene's position on a spread flipped back to", () => {
    const leaves = getLeaves(growPath(buildOpeningStory(), 3), "spread")!;

    // Spread index 1 is the opening scene's spread — earlier than where the
    // active path (grown by 3) currently sits.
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

    const navigated: BranchingStory = {
      ...story,
      currentNodeId: "scene-3",
      updatedAt: "2026-07-22T13:00:00.000Z",
    };
    const nextLeaves = getLeaves(navigated, "spread")!;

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

    // Equivalent to deleting scene-2 (and its descendant scene-3): scene-1's
    // choice reverts to unlinked and it becomes current again.
    const trimmed: BranchingStory = {
      ...story,
      currentNodeId: "scene-1",
      nodes: {
        "scene-1": {
          ...story.nodes["scene-1"],
          choices: story.nodes["scene-1"].choices.map((choice) =>
            choice.childId === "scene-2"
              ? { id: choice.id, label: choice.label, source: choice.source }
              : choice
          ),
        },
      },
      updatedAt: "2026-07-22T13:00:00.000Z",
    };
    const nextLeaves = getLeaves(trimmed, "spread")!;

    expect(leavesWereRewritten(previousLeaves, nextLeaves)).toBe(false);
  });

  it("is false when navigating back to an ancestor, leaving its leaves untouched", () => {
    const story = growPath(buildOpeningStory(), 2);
    const previousLeaves = getLeaves(story, "spread")!;

    const navigated: BranchingStory = {
      ...story,
      currentNodeId: "scene-2",
      updatedAt: "2026-07-22T13:00:00.000Z",
    };
    const nextLeaves = getLeaves(navigated, "spread")!;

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
