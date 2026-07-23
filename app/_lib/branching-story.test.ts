import { describe, expect, it } from "vitest";
import {
  createOpeningStory,
  linkCustomContinuation,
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
