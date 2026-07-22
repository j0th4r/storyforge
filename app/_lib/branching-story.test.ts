import { describe, expect, it } from "vitest";
import { createOpeningStory } from "./branching-story";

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
