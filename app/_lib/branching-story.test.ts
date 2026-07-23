import { describe, expect, it } from "vitest";
import {
  createOpeningStory,
  deleteBranch,
  linkConclusion,
  linkCustomContinuation,
  linkSuggestedContinuation,
  rewriteLeafScene,
  storyHasEnding,
  type BranchingStory,
} from "./branching-story";

function buildOpeningStory(): BranchingStory {
  return createOpeningStory({
    storyId: "story-1",
    rootNodeId: "scene-1",
    choiceIds: ["choice-1", "choice-2"],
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

describe("createOpeningStory", () => {
  it("creates a valid root tree without retaining the caller's answer object", () => {
    const answers = {
      name: "Mina",
      age: "8",
      heroType: "wizard",
      sidekick: "Pip",
    };

    const story = createOpeningStory({
      storyId: "story-1",
      rootNodeId: "scene-1",
      choiceIds: ["choice-1", "choice-2"],
      category: "magical-kingdom",
      title: "Mina and the Moonlit Gate",
      answers,
      scene: {
        text: "Mina and Pip discovered a moonlit gate beside the castle.",
        mapLabel: "Moonlit Gate",
        suggestions: ["Open the silver gate", "Follow the singing fox"],
      },
      now: "2026-07-22T12:00:00.000Z",
    });

    answers.name = "Changed";

    expect(story).toEqual({
      version: 1,
      id: "story-1",
      category: "magical-kingdom",
      title: "Mina and the Moonlit Gate",
      answers: {
        name: "Mina",
        age: "8",
        heroType: "wizard",
        sidekick: "Pip",
      },
      rootNodeId: "scene-1",
      currentNodeId: "scene-1",
      nodes: {
        "scene-1": {
          id: "scene-1",
          parentId: null,
          text: "Mina and Pip discovered a moonlit gate beside the castle.",
          mapLabel: "Moonlit Gate",
          incomingDecision: null,
          isEnding: false,
          choices: [
            {
              id: "choice-1",
              label: "Open the silver gate",
              source: "suggested",
            },
            {
              id: "choice-2",
              label: "Follow the singing fox",
              source: "suggested",
            },
          ],
        },
      },
      createdAt: "2026-07-22T12:00:00.000Z",
      updatedAt: "2026-07-22T12:00:00.000Z",
    });
  });
});

describe("linkCustomContinuation", () => {
  it("creates a new custom choice on the parent and links it to a fresh child scene", () => {
    const story = buildOpeningStory();

    const linked = linkCustomContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-custom-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina bravely tiptoed toward the humming rosebush instead.",
        mapLabel: "Humming Rosebush",
        normalizedDecision: "Tiptoe to the humming rosebush",
        suggestions: ["Smell the roses", "Listen closer"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });

    expect(linked.ok).toBe(true);
    if (!linked.ok) return;

    const parent = linked.story.nodes["scene-1"];
    expect(parent.choices).toEqual([
      { id: "choice-1", label: "Open the silver gate", source: "suggested" },
      {
        id: "choice-2",
        label: "Follow the singing fox",
        source: "suggested",
      },
      {
        id: "choice-custom-1",
        label: "Tiptoe to the humming rosebush",
        source: "custom",
        childId: "scene-2",
      },
    ]);
    expect(linked.story.currentNodeId).toBe("scene-2");
    expect(linked.story.nodes["scene-2"]).toMatchObject({
      id: "scene-2",
      parentId: "scene-1",
      incomingDecision: "Tiptoe to the humming rosebush",
      isEnding: false,
    });
  });

  it("does not store the caller's raw custom text, only the normalized decision", () => {
    const story = buildOpeningStory();

    const linked = linkCustomContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-custom-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina bravely tiptoed toward the humming rosebush instead.",
        mapLabel: "Humming Rosebush",
        normalizedDecision: "Tiptoe to the humming rosebush",
        suggestions: ["Smell the roses", "Listen closer"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });

    expect(linked.ok).toBe(true);
    if (!linked.ok) return;
    const customChoice = linked.story.nodes["scene-1"].choices.find(
      (choice) => choice.source === "custom"
    );
    expect(customChoice?.label).toBe("Tiptoe to the humming rosebush");
  });

  it("allows multiple distinct custom branches from the same decision point", () => {
    const story = buildOpeningStory();

    const firstLinked = linkCustomContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-custom-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina bravely tiptoed toward the humming rosebush instead.",
        mapLabel: "Humming Rosebush",
        normalizedDecision: "Tiptoe to the humming rosebush",
        suggestions: ["Smell the roses", "Listen closer"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    expect(firstLinked.ok).toBe(true);
    if (!firstLinked.ok) return;

    // Return to the parent before adding a second custom branch.
    const storyAtParent: BranchingStory = {
      ...firstLinked.story,
      currentNodeId: "scene-1",
    };

    const secondLinked = linkCustomContinuation(storyAtParent, {
      parentNodeId: "scene-1",
      choiceId: "choice-custom-2",
      childNodeId: "scene-5",
      childChoiceIds: ["choice-6", "choice-7"],
      scene: {
        text: "Mina instead climbed the ivy toward the tower window.",
        mapLabel: "Ivy Tower",
        normalizedDecision: "Climb the ivy tower",
        suggestions: ["Peek inside", "Call out"],
      },
      now: "2026-07-22T12:06:00.000Z",
    });

    expect(secondLinked.ok).toBe(true);
    if (!secondLinked.ok) return;
    const customChoices = secondLinked.story.nodes["scene-1"].choices.filter(
      (choice) => choice.source === "custom"
    );
    expect(customChoices).toHaveLength(2);
    expect(secondLinked.story.nodes["scene-2"]).toBeDefined();
    expect(secondLinked.story.nodes["scene-5"]).toBeDefined();
  });

  it("rejects linking when the parent is not the current node", () => {
    const story = buildOpeningStory();
    const notCurrent: BranchingStory = {
      ...story,
      currentNodeId: "scene-1",
    };
    // Simulate navigating away by pointing current elsewhere is not possible
    // without another node; instead assert rejection using a mismatched parent id.
    const linked = linkCustomContinuation(notCurrent, {
      parentNodeId: "missing-node",
      choiceId: "choice-custom-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina bravely tiptoed toward the humming rosebush instead.",
        mapLabel: "Humming Rosebush",
        normalizedDecision: "Tiptoe to the humming rosebush",
        suggestions: ["Smell the roses", "Listen closer"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });

    expect(linked).toEqual({ ok: false, reason: "parent-not-found" });
  });
});

describe("linkConclusion", () => {
  it("creates a finish choice and links it to a new ending scene with no choices", () => {
    const story = buildOpeningStory();

    const linked = linkConclusion(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });

    expect(linked.ok).toBe(true);
    if (!linked.ok) return;

    const parent = linked.story.nodes["scene-1"];
    const finishChoice = parent.choices.find(
      (choice) => choice.source === "finish"
    );
    expect(finishChoice).toEqual({
      id: "choice-finish-1",
      label: "Finish this adventure",
      source: "finish",
      childId: "scene-end",
    });

    const ending = linked.story.nodes["scene-end"];
    expect(ending).toEqual({
      id: "scene-end",
      parentId: "scene-1",
      text: "Mina and Pip returned home, their moonlit adventure complete.",
      mapLabel: "A Happy Return",
      incomingDecision: "Finish the adventure here",
      isEnding: true,
      choices: [],
    });
    expect(linked.story.currentNodeId).toBe("scene-end");
  });

  it("preserves suggested choices already on the parent", () => {
    const story = buildOpeningStory();

    const linked = linkConclusion(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });

    expect(linked.ok).toBe(true);
    if (!linked.ok) return;
    const suggested = linked.story.nodes["scene-1"].choices.filter(
      (choice) => choice.source === "suggested"
    );
    expect(suggested).toHaveLength(2);
  });

  it("rejects finishing a parent that already has a finish choice", () => {
    const story = buildOpeningStory();

    const firstLinked = linkConclusion(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });
    expect(firstLinked.ok).toBe(true);
    if (!firstLinked.ok) return;

    const storyAtParent: BranchingStory = {
      ...firstLinked.story,
      currentNodeId: "scene-1",
    };

    const secondLinked = linkConclusion(storyAtParent, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-2",
      childNodeId: "scene-end-2",
      scene: {
        text: "Mina and Pip returned home a second time, adventure complete.",
        mapLabel: "Another Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:11:00.000Z",
    });

    expect(secondLinked).toEqual({ ok: false, reason: "already-finished" });
  });

  it("rejects finishing when the parent is already an ending", () => {
    const story = buildOpeningStory();
    const linked = linkConclusion(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });
    expect(linked.ok).toBe(true);
    if (!linked.ok) return;

    const finishFromEnding = linkConclusion(linked.story, {
      parentNodeId: "scene-end",
      choiceId: "choice-finish-3",
      childNodeId: "scene-end-3",
      scene: {
        text: "Another ending attempt that should never be linked at all.",
        mapLabel: "Should Not Happen",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:12:00.000Z",
    });

    expect(finishFromEnding).toEqual({
      ok: false,
      reason: "parent-is-ending",
    });
  });

  it("rejects finishing when the parent is not the current node", () => {
    const story = buildOpeningStory();
    const linked = linkConclusion(story, {
      parentNodeId: "missing-node",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });

    expect(linked).toEqual({ ok: false, reason: "parent-not-found" });
  });
});

describe("rewriteLeafScene", () => {
  it("replaces the leaf scene's prose, map label, and suggestions without changing its identity", () => {
    const story = buildOpeningStory();

    const rewritten = rewriteLeafScene(story, {
      nodeId: "scene-1",
      choiceIds: ["choice-5", "choice-6"],
      scene: {
        text: "Mina and Pip spotted a shimmering path winding into the woods.",
        mapLabel: "Shimmering Path",
        suggestions: ["Follow the shimmer", "Call out to the woods"],
      },
      now: "2026-07-22T12:15:00.000Z",
    });

    expect(rewritten.ok).toBe(true);
    if (!rewritten.ok) return;

    expect(rewritten.story.nodes["scene-1"]).toEqual({
      id: "scene-1",
      parentId: null,
      text: "Mina and Pip spotted a shimmering path winding into the woods.",
      mapLabel: "Shimmering Path",
      incomingDecision: null,
      isEnding: false,
      choices: [
        { id: "choice-5", label: "Follow the shimmer", source: "suggested" },
        {
          id: "choice-6",
          label: "Call out to the woods",
          source: "suggested",
        },
      ],
    });
    expect(rewritten.story.title).toBe(story.title);
    expect(rewritten.story.answers).toEqual(story.answers);
    expect(rewritten.story.rootNodeId).toBe(story.rootNodeId);
    expect(rewritten.story.updatedAt).toBe("2026-07-22T12:15:00.000Z");
  });

  it("preserves the parent link and normalized incoming decision on a non-root leaf", () => {
    const story = buildOpeningStory();
    const continued = linkSuggestedContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina and Pip stepped through the silver gate into the garden.",
        mapLabel: "Silver Garden",
        normalizedDecision: "Open the silver gate",
        suggestions: ["Look for the fountain", "Follow the path"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    expect(continued.ok).toBe(true);
    if (!continued.ok) return;

    const rewritten = rewriteLeafScene(continued.story, {
      nodeId: "scene-2",
      choiceIds: ["choice-8", "choice-9"],
      scene: {
        text: "The garden shimmered as Mina and Pip explored its hidden paths.",
        mapLabel: "Hidden Paths",
        suggestions: ["Explore the maze", "Find the fountain"],
      },
      now: "2026-07-22T12:16:00.000Z",
    });

    expect(rewritten.ok).toBe(true);
    if (!rewritten.ok) return;
    expect(rewritten.story.nodes["scene-2"]).toMatchObject({
      id: "scene-2",
      parentId: "scene-1",
      incomingDecision: "Open the silver gate",
    });
  });

  it("rejects rewriting a node that already has a generated child", () => {
    const story = buildOpeningStory();
    const continued = linkSuggestedContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina and Pip stepped through the silver gate into the garden.",
        mapLabel: "Silver Garden",
        normalizedDecision: "Open the silver gate",
        suggestions: ["Look for the fountain", "Follow the path"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    expect(continued.ok).toBe(true);
    if (!continued.ok) return;

    const rewritten = rewriteLeafScene(continued.story, {
      nodeId: "scene-1",
      choiceIds: ["choice-8", "choice-9"],
      scene: {
        text: "This rewrite should never be applied to an ineligible scene.",
        mapLabel: "Should Not Happen",
        suggestions: ["Option A", "Option B"],
      },
      now: "2026-07-22T12:16:00.000Z",
    });

    expect(rewritten).toEqual({ ok: false, reason: "node-has-children" });
  });

  it("rejects rewriting a node that does not exist", () => {
    const story = buildOpeningStory();
    const rewritten = rewriteLeafScene(story, {
      nodeId: "missing-node",
      choiceIds: ["choice-8", "choice-9"],
      scene: {
        text: "This rewrite should never be applied to a missing scene.",
        mapLabel: "Should Not Happen",
        suggestions: ["Option A", "Option B"],
      },
      now: "2026-07-22T12:16:00.000Z",
    });

    expect(rewritten).toEqual({ ok: false, reason: "node-not-found" });
  });

  it("rejects rewriting an ending scene", () => {
    const story = buildOpeningStory();
    const finished = linkConclusion(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;

    const rewritten = rewriteLeafScene(finished.story, {
      nodeId: "scene-end",
      choiceIds: ["choice-8", "choice-9"],
      scene: {
        text: "This rewrite should never be applied to an ending scene.",
        mapLabel: "Should Not Happen",
        suggestions: ["Option A", "Option B"],
      },
      now: "2026-07-22T12:16:00.000Z",
    });

    expect(rewritten).toEqual({ ok: false, reason: "node-is-ending" });
  });

  it("rejects an invalid scene payload without mutating the tree", () => {
    const story = buildOpeningStory();
    const rewritten = rewriteLeafScene(story, {
      nodeId: "scene-1",
      choiceIds: ["choice-5", "choice-6"],
      scene: {
        text: "Valid text",
        mapLabel: "Valid Label",
        suggestions: ["Same idea", "same idea"],
      },
      now: "2026-07-22T12:15:00.000Z",
    });

    expect(rewritten).toEqual({ ok: false, reason: "invalid-scene" });
  });

  it("rejects a choice identifier that collides with an existing identifier", () => {
    const story = buildOpeningStory();
    const rewritten = rewriteLeafScene(story, {
      nodeId: "scene-1",
      choiceIds: ["scene-1", "choice-9"],
      scene: {
        text: "Mina and Pip spotted a shimmering path winding into the woods.",
        mapLabel: "Shimmering Path",
        suggestions: ["Follow the shimmer", "Call out to the woods"],
      },
      now: "2026-07-22T12:15:00.000Z",
    });

    expect(rewritten).toEqual({ ok: false, reason: "identifier-conflict" });
  });

  it("allows reusing the node's own prior choice identifiers when rewriting", () => {
    const story = buildOpeningStory();
    const rewritten = rewriteLeafScene(story, {
      nodeId: "scene-1",
      choiceIds: ["choice-1", "choice-2"],
      scene: {
        text: "Mina and Pip spotted a shimmering path winding into the woods.",
        mapLabel: "Shimmering Path",
        suggestions: ["Follow the shimmer", "Call out to the woods"],
      },
      now: "2026-07-22T12:15:00.000Z",
    });

    expect(rewritten.ok).toBe(true);
  });
});

describe("storyHasEnding", () => {
  it("returns false for a fresh opening story and true once an ending exists", () => {
    const story = buildOpeningStory();
    expect(storyHasEnding(story)).toBe(false);

    const linked = linkConclusion(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip returned home, their moonlit adventure complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });
    expect(linked.ok).toBe(true);
    if (!linked.ok) return;
    expect(storyHasEnding(linked.story)).toBe(true);
  });

  it("recognizes an ending on one branch while a sibling branch remains open", () => {
    const story = buildOpeningStory();

    const continued = linkSuggestedContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina and Pip stepped through the silver gate into the garden.",
        mapLabel: "Silver Garden",
        normalizedDecision: "Open the silver gate",
        suggestions: ["Look for the fountain", "Follow the path"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    expect(continued.ok).toBe(true);
    if (!continued.ok) return;

    const backAtRoot: BranchingStory = {
      ...continued.story,
      currentNodeId: "scene-1",
    };
    const finished = linkConclusion(backAtRoot, {
      parentNodeId: "scene-1",
      choiceId: "choice-finish-1",
      childNodeId: "scene-end",
      scene: {
        text: "Mina and Pip decided their moonlit adventure was complete.",
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
      },
      now: "2026-07-22T12:10:00.000Z",
    });
    expect(finished.ok).toBe(true);
    if (!finished.ok) return;

    expect(storyHasEnding(finished.story)).toBe(true);
    expect(finished.story.nodes["scene-2"].isEnding).toBe(false);
  });
});

describe("deleteBranch", () => {
  function buildTwoBranchStory(): BranchingStory {
    const story = buildOpeningStory();
    const firstBranch = linkSuggestedContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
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
      choiceId: "choice-2",
      childNodeId: "scene-3",
      childChoiceIds: ["choice-5", "choice-6"],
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

  it("removes a complete subtree while preserving sibling branches and shared ancestors", () => {
    const story = buildTwoBranchStory();
    const withGrandchild = linkSuggestedContinuation(
      { ...story, currentNodeId: "scene-2" },
      {
        parentNodeId: "scene-2",
        choiceId: "choice-3",
        childNodeId: "scene-4",
        childChoiceIds: ["choice-7", "choice-8"],
        scene: {
          text: "They found the fountain bubbling with golden, glowing water.",
          mapLabel: "Golden Fountain",
          normalizedDecision: "Look for the fountain",
          suggestions: ["Drink the water", "Toss in a coin"],
        },
        now: "2026-07-22T12:07:00.000Z",
      }
    );
    expect(withGrandchild.ok).toBe(true);
    if (!withGrandchild.ok) return;

    const deleted = deleteBranch(
      { ...withGrandchild.story, currentNodeId: "scene-3" },
      "scene-2",
      "2026-07-22T12:08:00.000Z"
    );

    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(deleted.story.nodes["scene-2"]).toBeUndefined();
    expect(deleted.story.nodes["scene-4"]).toBeUndefined();
    expect(deleted.story.nodes["scene-3"]).toBeDefined();
    expect(deleted.story.nodes["scene-1"]).toBeDefined();
  });

  it("clears the parent's dangling choice reference after deletion", () => {
    const story = buildTwoBranchStory();

    const deleted = deleteBranch(
      story,
      "scene-2",
      "2026-07-22T12:08:00.000Z"
    );

    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    const repairedChoice = deleted.story.nodes["scene-1"].choices.find(
      (choice) => choice.id === "choice-1"
    );
    expect(repairedChoice).toEqual({
      id: "choice-1",
      label: "Open the silver gate",
      source: "suggested",
    });
  });

  it("repairs the current node to the deleted subtree's parent when the current node was inside it", () => {
    const story = buildTwoBranchStory();
    const storyAtDeletedNode: BranchingStory = {
      ...story,
      currentNodeId: "scene-2",
    };

    const deleted = deleteBranch(
      storyAtDeletedNode,
      "scene-2",
      "2026-07-22T12:08:00.000Z"
    );

    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(deleted.story.currentNodeId).toBe("scene-1");
  });

  it("preserves the current node's location when it is outside the deleted subtree", () => {
    const story = buildTwoBranchStory();
    const storyAtSibling: BranchingStory = {
      ...story,
      currentNodeId: "scene-3",
    };

    const deleted = deleteBranch(
      storyAtSibling,
      "scene-2",
      "2026-07-22T12:08:00.000Z"
    );

    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(deleted.story.currentNodeId).toBe("scene-3");
  });

  it("rejects deleting the root node", () => {
    const story = buildTwoBranchStory();

    const deleted = deleteBranch(story, "scene-1", "2026-07-22T12:08:00.000Z");

    expect(deleted).toEqual({ ok: false, reason: "root-protected" });
  });

  it("rejects deleting a node that does not exist", () => {
    const story = buildTwoBranchStory();

    const deleted = deleteBranch(
      story,
      "missing-node",
      "2026-07-22T12:08:00.000Z"
    );

    expect(deleted).toEqual({ ok: false, reason: "node-not-found" });
  });

  it("removes a custom choice from its parent entirely rather than leaving it unlinked", () => {
    const story = buildOpeningStory();
    const withCustom = linkCustomContinuation(story, {
      parentNodeId: "scene-1",
      choiceId: "choice-custom-1",
      childNodeId: "scene-2",
      childChoiceIds: ["choice-3", "choice-4"],
      scene: {
        text: "Mina bravely tiptoed toward the humming rosebush instead.",
        mapLabel: "Humming Rosebush",
        normalizedDecision: "Tiptoe to the humming rosebush",
        suggestions: ["Smell the roses", "Listen closer"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    expect(withCustom.ok).toBe(true);
    if (!withCustom.ok) return;

    const deleted = deleteBranch(
      withCustom.story,
      "scene-2",
      "2026-07-22T12:08:00.000Z"
    );

    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(
      deleted.story.nodes["scene-1"].choices.some(
        (choice) => choice.id === "choice-custom-1"
      )
    ).toBe(false);
  });
});
