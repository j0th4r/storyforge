import { describe, expect, it } from "vitest";
import {
  createOpeningStory,
  linkSuggestedContinuation,
  type BranchingStory,
} from "./branching-story";
import {
  deleteStory,
  loadStory,
  readStoryLibrary,
  renameStory,
  replaceStory,
  saveNewStory,
  STORY_LIBRARY_KEY,
  STORY_LIBRARY_LIMIT,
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

class ReadOnlyStorage implements StorageLike {
  constructor(private values: Map<string, string>) {}

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(): void {
    throw new Error("storage is full");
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

  it("loads a story saved before the read-only tracker shipped, including one that holds a fork", () => {
    const storage = new MemoryStorage();
    const story = makeStory("story-1");

    const firstBranch = linkSuggestedContinuation(story, {
      parentNodeId: story.rootNodeId,
      choiceId: "story-1-choice-1",
      childNodeId: "story-1-scene-2",
      childChoiceIds: ["story-1-choice-3", "story-1-choice-4"],
      scene: {
        text: "Mina and Pip stepped through the silver gate into the garden.",
        mapLabel: "Silver Garden",
        normalizedDecision: "Open the silver gate",
        suggestions: ["Look for the fountain", "Follow the path"],
      },
      now: "2026-07-22T12:05:00.000Z",
    });
    expect(firstBranch.ok).toBe(true);
    if (!firstBranch.ok) return;

    const backAtRoot: BranchingStory = {
      ...firstBranch.story,
      currentNodeId: story.rootNodeId,
    };
    const secondBranch = linkSuggestedContinuation(backAtRoot, {
      parentNodeId: story.rootNodeId,
      choiceId: "story-1-choice-2",
      childNodeId: "story-1-scene-3",
      childChoiceIds: ["story-1-choice-5", "story-1-choice-6"],
      scene: {
        text: "Mina and Pip followed the singing fox into the deep woods.",
        mapLabel: "Deep Woods",
        normalizedDecision: "Follow the singing fox",
        suggestions: ["Chase the fox", "Call out for help"],
      },
      now: "2026-07-22T12:06:00.000Z",
    });
    expect(secondBranch.ok).toBe(true);
    if (!secondBranch.ok) return;

    // A fork saved before this change points currentNodeId at one branch
    // while the other lives on only as an orphaned choice.childId — this is
    // not migrated away, so it must still load without error.
    const forkedStory: BranchingStory = {
      ...secondBranch.story,
      currentNodeId: "story-1-scene-2",
    };
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({ version: 1, stories: [forkedStory] })
    );

    expect(loadStory(storage, "story-1")).toEqual({
      ok: true,
      story: forkedStory,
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

  it("renames a story and leaves other stories unchanged", () => {
    const storage = new MemoryStorage();
    const storyOne = makeStory("story-1");
    const storyTwo = makeStory("story-2");
    saveNewStory(storage, storyOne);
    saveNewStory(storage, storyTwo);

    const result = renameStory(storage, storyOne.id, "Mina's Grand Quest", "2026-07-23T09:00:00.000Z");
    expect(result).toEqual({ ok: true });

    const library = readStoryLibrary(storage);
    expect(library.ok).toBe(true);
    if (!library.ok) return;
    const renamed = library.stories.find((story) => story.id === storyOne.id);
    expect(renamed?.title).toBe("Mina's Grand Quest");
    expect(renamed?.updatedAt).toBe("2026-07-23T09:00:00.000Z");
    const untouched = library.stories.find((story) => story.id === storyTwo.id);
    expect(untouched).toEqual(storyTwo);
  });

  it("rejects renaming a story to a blank title", () => {
    const storage = new MemoryStorage();
    const story = makeStory("story-1");
    saveNewStory(storage, story);

    const result = renameStory(storage, story.id, "   ", "2026-07-23T09:00:00.000Z");
    expect(result).toEqual({ ok: false, reason: "invalid-title" });

    const library = readStoryLibrary(storage);
    expect(library.ok && library.stories[0]).toEqual(story);
  });

  it("reports not-found when renaming a story that does not exist", () => {
    const storage = new MemoryStorage();
    const result = renameStory(
      storage,
      "missing-story",
      "New Title",
      "2026-07-23T09:00:00.000Z"
    );
    expect(result).toEqual({ ok: false, reason: "not-found" });
  });

  it("deletes a story and leaves unrelated stories unchanged", () => {
    const storage = new MemoryStorage();
    const storyOne = makeStory("story-1");
    const storyTwo = makeStory("story-2");
    saveNewStory(storage, storyOne);
    saveNewStory(storage, storyTwo);

    expect(deleteStory(storage, storyOne.id)).toEqual({ ok: true });

    const library = readStoryLibrary(storage);
    expect(library.ok).toBe(true);
    if (!library.ok) return;
    expect(library.stories).toEqual([storyTwo]);
  });

  it("reports not-found when deleting a story that does not exist", () => {
    const storage = new MemoryStorage();
    saveNewStory(storage, makeStory("story-1"));

    expect(deleteStory(storage, "missing-story")).toEqual({
      ok: false,
      reason: "not-found",
    });
  });

  it("restores the ability to save after deleting below the limit", () => {
    const storage = new MemoryStorage();
    for (let i = 0; i < STORY_LIBRARY_LIMIT; i++) {
      saveNewStory(storage, makeStory(`story-${i}`));
    }

    const eleventh = makeStory("story-eleventh");
    expect(saveNewStory(storage, eleventh)).toEqual({
      ok: false,
      reason: "limit-reached",
    });

    expect(deleteStory(storage, "story-0")).toEqual({ ok: true });
    expect(saveNewStory(storage, eleventh)).toEqual({ ok: true });
  });

  it("surfaces a write failure without throwing when renaming fails to persist", () => {
    const story = makeStory("story-1");
    const values = new Map<string, string>([
      [
        STORY_LIBRARY_KEY,
        JSON.stringify({ version: 1, stories: [story] }),
      ],
    ]);
    const storage = new ReadOnlyStorage(values);

    expect(
      renameStory(storage, story.id, "New Title", "2026-07-23T09:00:00.000Z")
    ).toEqual({ ok: false, reason: "write-failed" });
  });

  it("surfaces a write failure without throwing when deleting fails to persist", () => {
    const story = makeStory("story-1");
    const values = new Map<string, string>([
      [
        STORY_LIBRARY_KEY,
        JSON.stringify({ version: 1, stories: [story] }),
      ],
    ]);
    const storage = new ReadOnlyStorage(values);

    expect(deleteStory(storage, story.id)).toEqual({
      ok: false,
      reason: "write-failed",
    });
  });

  it("preserves immutable questionnaire answers when a story is replaced", () => {
    const storage = new MemoryStorage();
    const story = makeStory("story-1");
    saveNewStory(storage, story);

    const updated = {
      ...story,
      currentNodeId: story.rootNodeId,
      updatedAt: "2026-07-23T09:30:00.000Z",
    };
    expect(replaceStory(storage, updated)).toEqual({ ok: true });

    const loaded = loadStory(storage, story.id);
    expect(loaded.ok && loaded.story?.answers).toEqual(story.answers);
  });
});
