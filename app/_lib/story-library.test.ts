import { describe, expect, it } from "vitest";
import { createOpeningStory } from "./branching-story";
import {
  loadStory,
  readStoryLibrary,
  saveNewStory,
  STORY_LIBRARY_KEY,
  type StorageLike,
} from "./story-library";

class MemoryStorage implements StorageLike {
  private values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function makeStory(id: string) {
  return createOpeningStory({
    storyId: id,
    rootNodeId: `${id}-root`,
    choiceIds: [`${id}-choice-1`, `${id}-choice-2`],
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

describe("story library", () => {
  it("round-trips a distinct versioned story record", () => {
    const storage = new MemoryStorage();
    const story = makeStory("story-1");

    expect(saveNewStory(storage, story)).toEqual({ ok: true });
    expect(loadStory(storage, story.id)).toEqual({
      ok: true,
      story,
      invalidRecordCount: 0,
    });
  });

  it("keeps valid stories usable when another saved record is malformed", () => {
    const storage = new MemoryStorage();
    const story = makeStory("story-1");
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({ version: 1, stories: [story, { broken: true }] })
    );

    expect(readStoryLibrary(storage)).toEqual({
      ok: true,
      stories: [story],
      invalidRecordCount: 1,
    });
  });

  it("reports an unknown schema version without overwriting it", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({ version: 99, stories: [] })
    );

    expect(readStoryLibrary(storage)).toEqual({
      ok: false,
      reason: "unsupported-version",
      stories: [],
      invalidRecordCount: 0,
    });
    expect(saveNewStory(storage, makeStory("story-1"))).toEqual({
      ok: false,
      reason: "unsupported-version",
    });
  });
});
