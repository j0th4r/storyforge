import { describe, expect, it } from "vitest";
import { parseBranchingStory } from "./branching-story";
import { getCategory } from "./categories";
import { DUMMY_STORIES, seedDummyStories } from "./dummy-stories";
import {
  readStoryLibrary,
  STORY_LIBRARY_KEY,
  type StorageLike,
} from "./story-library";

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

describe("dummy stories", () => {
  it("are all valid branching stories in real categories", () => {
    expect(DUMMY_STORIES.length).toBeGreaterThanOrEqual(2);
    for (const story of DUMMY_STORIES) {
      expect(parseBranchingStory(story)).not.toBeNull();
      expect(getCategory(story.category)).toBeDefined();
    }
  });

  it("seeds an unwritten library", () => {
    const storage = new MemoryStorage();
    expect(seedDummyStories(storage)).toBe(true);
    const library = readStoryLibrary(storage);
    expect(library.ok).toBe(true);
    expect(library.stories).toHaveLength(DUMMY_STORIES.length);
    expect(library.invalidRecordCount).toBe(0);
  });

  it("never overwrites an existing library", () => {
    const storage = new MemoryStorage();
    const existing = JSON.stringify({ version: 1, stories: [] });
    storage.setItem(STORY_LIBRARY_KEY, existing);
    expect(seedDummyStories(storage)).toBe(false);
    expect(storage.getItem(STORY_LIBRARY_KEY)).toBe(existing);
  });
});
