import {
  BRANCHING_STORY_VERSION,
  parseBranchingStory,
  type BranchingStory,
} from "./branching-story";

export const STORY_LIBRARY_KEY = "storyforge:stories";
export const STORY_LIBRARY_LIMIT = 10;

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

type LibraryReadFailureReason =
  | "read-failed"
  | "malformed-library"
  | "unsupported-version";

export type StoryLibraryReadResult =
  | {
      ok: true;
      stories: BranchingStory[];
      invalidRecordCount: number;
    }
  | {
      ok: false;
      reason: LibraryReadFailureReason;
      stories: [];
      invalidRecordCount: number;
    };

export type LoadStoryResult =
  | {
      ok: true;
      story: BranchingStory | null;
      invalidRecordCount: number;
    }
  | {
      ok: false;
      reason: LibraryReadFailureReason;
      story: null;
      invalidRecordCount: number;
    };

export type SaveStoryResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | LibraryReadFailureReason
        | "invalid-story"
        | "already-exists"
        | "not-found"
        | "limit-reached"
        | "write-failed";
    };

export type RenameStoryResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | LibraryReadFailureReason
        | "invalid-title"
        | "not-found"
        | "write-failed";
    };

export type DeleteStoryResult =
  | { ok: true }
  | {
      ok: false;
      reason: LibraryReadFailureReason | "not-found" | "write-failed";
    };

export function readStoryLibrary(storage: StorageLike): StoryLibraryReadResult {
  let serialized: string | null;
  try {
    serialized = storage.getItem(STORY_LIBRARY_KEY);
  } catch {
    return {
      ok: false,
      reason: "read-failed",
      stories: [],
      invalidRecordCount: 0,
    };
  }

  if (serialized === null) {
    return { ok: true, stories: [], invalidRecordCount: 0 };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    return {
      ok: false,
      reason: "malformed-library",
      stories: [],
      invalidRecordCount: 0,
    };
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      reason: "malformed-library",
      stories: [],
      invalidRecordCount: 0,
    };
  }

  const { version, stories } = parsed as {
    version?: unknown;
    stories?: unknown;
  };
  if (version !== BRANCHING_STORY_VERSION) {
    return {
      ok: false,
      reason: "unsupported-version",
      stories: [],
      invalidRecordCount: 0,
    };
  }
  if (!Array.isArray(stories)) {
    return {
      ok: false,
      reason: "malformed-library",
      stories: [],
      invalidRecordCount: 0,
    };
  }

  const validStories: BranchingStory[] = [];
  let invalidRecordCount = 0;
  for (const record of stories) {
    const story = parseBranchingStory(record);
    if (story) {
      validStories.push(story);
    } else {
      invalidRecordCount++;
    }
  }
  return { ok: true, stories: validStories, invalidRecordCount };
}

export function loadStory(
  storage: StorageLike,
  storyId: string
): LoadStoryResult {
  const library = readStoryLibrary(storage);
  if (!library.ok) {
    return {
      ok: false,
      reason: library.reason,
      story: null,
      invalidRecordCount: library.invalidRecordCount,
    };
  }
  return {
    ok: true,
    story: library.stories.find((story) => story.id === storyId) ?? null,
    invalidRecordCount: library.invalidRecordCount,
  };
}

export function saveNewStory(
  storage: StorageLike,
  story: BranchingStory
): SaveStoryResult {
  const validStory = parseBranchingStory(story);
  if (!validStory) return { ok: false, reason: "invalid-story" };

  const library = readStoryLibrary(storage);
  if (!library.ok) return { ok: false, reason: library.reason };
  if (library.stories.some((savedStory) => savedStory.id === validStory.id)) {
    return { ok: false, reason: "already-exists" };
  }
  if (library.stories.length >= STORY_LIBRARY_LIMIT) {
    return { ok: false, reason: "limit-reached" };
  }

  try {
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({
        version: BRANCHING_STORY_VERSION,
        stories: [...library.stories, validStory],
      })
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: "write-failed" };
  }
}

export function renameStory(
  storage: StorageLike,
  storyId: string,
  title: string,
  now: string
): RenameStoryResult {
  const trimmedTitle = title.trim();
  if (
    trimmedTitle.length === 0 ||
    trimmedTitle.length > 100 ||
    Number.isNaN(Date.parse(now))
  ) {
    return { ok: false, reason: "invalid-title" };
  }

  const library = readStoryLibrary(storage);
  if (!library.ok) return { ok: false, reason: library.reason };
  const storyIndex = library.stories.findIndex(
    (savedStory) => savedStory.id === storyId
  );
  if (storyIndex === -1) return { ok: false, reason: "not-found" };

  const stories = [...library.stories];
  stories[storyIndex] = {
    ...stories[storyIndex],
    title: trimmedTitle,
    updatedAt: now,
  };
  try {
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({
        version: BRANCHING_STORY_VERSION,
        stories,
      })
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: "write-failed" };
  }
}

export function deleteStory(
  storage: StorageLike,
  storyId: string
): DeleteStoryResult {
  const library = readStoryLibrary(storage);
  if (!library.ok) return { ok: false, reason: library.reason };
  if (!library.stories.some((savedStory) => savedStory.id === storyId)) {
    return { ok: false, reason: "not-found" };
  }

  const stories = library.stories.filter(
    (savedStory) => savedStory.id !== storyId
  );
  try {
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({
        version: BRANCHING_STORY_VERSION,
        stories,
      })
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: "write-failed" };
  }
}

export function replaceStory(
  storage: StorageLike,
  story: BranchingStory
): SaveStoryResult {
  const validStory = parseBranchingStory(story);
  if (!validStory) return { ok: false, reason: "invalid-story" };

  const library = readStoryLibrary(storage);
  if (!library.ok) return { ok: false, reason: library.reason };
  const storyIndex = library.stories.findIndex(
    (savedStory) => savedStory.id === validStory.id
  );
  if (storyIndex === -1) return { ok: false, reason: "not-found" };

  const stories = [...library.stories];
  stories[storyIndex] = validStory;
  try {
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({
        version: BRANCHING_STORY_VERSION,
        stories,
      })
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: "write-failed" };
  }
}
