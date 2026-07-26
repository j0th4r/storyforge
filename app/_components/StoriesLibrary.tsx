"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { storyHasEnding, type BranchingStory } from "../_lib/branching-story";
import { getCategory } from "../_lib/categories";
import {
  deleteStory,
  readStoryLibrary,
  renameStory,
  STORY_LIBRARY_LIMIT,
} from "../_lib/story-library";

type LibraryState =
  | { status: "loading"; stories: [] }
  | { status: "ready"; stories: BranchingStory[] }
  | { status: "error"; stories: [] };

type RowMode =
  | { kind: "idle" }
  | { kind: "renaming"; value: string }
  | { kind: "confirm-delete" };

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatUpdatedAt(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Unknown time";
  return dateFormatter.format(parsed);
}

function categoryTitle(slug: string): string {
  return getCategory(slug)?.title ?? slug;
}

function StoryRow({
  story,
  onRenamed,
  onDeleted,
}: {
  story: BranchingStory;
  onRenamed: (storyId: string, title: string, updatedAt: string) => void;
  onDeleted: (storyId: string) => void;
}) {
  const [mode, setMode] = useState<RowMode>({ kind: "idle" });
  const [renameError, setRenameError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const renameToggleRef = useRef<HTMLButtonElement>(null);
  const deleteToggleRef = useRef<HTMLButtonElement>(null);
  const renameInputId = useId();
  const hasEnding = storyHasEnding(story);

  useEffect(() => {
    if (mode.kind === "renaming") {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [mode.kind]);

  function startRename() {
    setDeleteError(null);
    setMode({ kind: "renaming", value: story.title });
  }

  function cancelRename() {
    setMode({ kind: "idle" });
    setRenameError(null);
    renameToggleRef.current?.focus();
  }

  function submitRename(event: React.FormEvent) {
    event.preventDefault();
    if (mode.kind !== "renaming") return;
    let storage: Storage;
    try {
      storage = window.localStorage;
    } catch {
      setRenameError("This story cannot be renamed in this browser right now.");
      return;
    }
    const result = renameStory(
      storage,
      story.id,
      mode.value,
      new Date().toISOString()
    );
    if (!result.ok) {
      setRenameError(
        result.reason === "invalid-title"
          ? "Please enter a title."
          : "This story could not be renamed right now."
      );
      return;
    }
    onRenamed(story.id, mode.value.trim(), new Date().toISOString());
    setRenameError(null);
    setMode({ kind: "idle" });
  }

  function startDelete() {
    setRenameError(null);
    setMode({ kind: "confirm-delete" });
  }

  function cancelDelete() {
    setMode({ kind: "idle" });
    setDeleteError(null);
    deleteToggleRef.current?.focus();
  }

  function confirmDelete() {
    let storage: Storage;
    try {
      storage = window.localStorage;
    } catch {
      setDeleteError("This story cannot be deleted in this browser right now.");
      return;
    }
    const result = deleteStory(storage, story.id);
    if (!result.ok) {
      setDeleteError("This story could not be deleted right now.");
      return;
    }
    onDeleted(story.id);
  }

  return (
    <li className="rounded-lg border-2 border-indigo-100 bg-white p-5 shadow-sm">
      {mode.kind === "renaming" ? (
        <form onSubmit={submitRename}>
          <label
            htmlFor={renameInputId}
            className="block text-sm font-bold text-indigo-950"
          >
            Story title
          </label>
          {renameError && (
            <p role="alert" className="mt-1 text-sm font-semibold text-rose-700">
              {renameError}
            </p>
          )}
          <input
            id={renameInputId}
            ref={renameInputRef}
            type="text"
            maxLength={100}
            value={mode.value}
            onChange={(event) =>
              setMode({ kind: "renaming", value: event.target.value })
            }
            className="mt-2 w-full rounded-lg border-2 border-indigo-200 bg-indigo-50 px-3 py-2 text-indigo-950 outline-none focus:border-amber-400 focus:shadow-[0_0_0_4px_rgba(251,191,36,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-full bg-amber-400 px-5 py-2 text-sm font-bold text-indigo-950 shadow-sm transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Save name
            </button>
            <button
              type="button"
              onClick={cancelRename}
              className="rounded-full border-2 border-indigo-200 px-5 py-2 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <Link
            href={`/play/${story.category}?story=${encodeURIComponent(story.id)}`}
            className="block rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            <p className="[overflow-wrap:anywhere] font-display text-xl font-bold text-indigo-950">
              {story.title}
            </p>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-indigo-600">
              {categoryTitle(story.category)}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              •
            </span>
            <span className="text-slate-500">
              Updated {formatUpdatedAt(story.updatedAt)}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                hasEnding
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-sky-100 text-sky-700"
              }`}
            >
              {hasEnding ? "Has an ending" : "In progress"}
            </span>
          </div>

          {mode.kind === "confirm-delete" ? (
            <div className="mt-4 rounded-lg border-2 border-rose-200 bg-rose-50 p-4">
              {deleteError ? (
                <p role="alert" className="font-semibold text-rose-900">
                  {deleteError}
                </p>
              ) : (
                <p className="font-semibold text-rose-900">
                  Delete &ldquo;{story.title}&rdquo; forever? This cannot be
                  undone.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="rounded-full bg-rose-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
                >
                  Delete story
                </button>
                <button
                  type="button"
                  onClick={cancelDelete}
                  className="rounded-full border-2 border-indigo-200 px-5 py-2 text-sm font-bold text-indigo-700 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/play/${story.category}?story=${encodeURIComponent(story.id)}`}
                className="rounded-full bg-amber-400 px-5 py-2 text-sm font-bold text-indigo-950 shadow-sm transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                Continue story
              </Link>
              <button
                type="button"
                ref={renameToggleRef}
                onClick={startRename}
                className="rounded-full border-2 border-indigo-200 px-5 py-2 text-sm font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                Rename
              </button>
              <button
                type="button"
                ref={deleteToggleRef}
                onClick={startDelete}
                className="rounded-full border-2 border-rose-200 px-5 py-2 text-sm font-bold text-rose-700 transition hover:border-rose-400 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                Delete
              </button>
            </div>
          )}
        </>
      )}
    </li>
  );
}

function NewStoryAction({ atLimit }: { atLimit: boolean }) {
  if (atLimit) {
    return (
      <p
        role="status"
        className="rounded-full border-2 border-amber-300 bg-amber-50 px-5 py-2 text-sm font-semibold text-amber-900"
      >
        My Stories is full. Delete a story below to start a new one.
      </p>
    );
  }

  return (
    <Link
      href="/play/magical-kingdom"
      className="rounded-full bg-amber-400 px-6 py-3 font-bold text-indigo-950 shadow-md transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
    >
      New story
    </Link>
  );
}

export default function StoriesLibrary() {
  const [state, setState] = useState<LibraryState>({
    status: "loading",
    stories: [],
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      let storage: Storage;
      try {
        storage = window.localStorage;
      } catch {
        setState({ status: "error", stories: [] });
        return;
      }

      const result = readStoryLibrary(storage);
      if (!result.ok) {
        setState({ status: "error", stories: [] });
        return;
      }

      setState({
        status: "ready",
        stories: [...result.stories].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      });
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  function handleRenamed(storyId: string, title: string, updatedAt: string) {
    setState((current) => {
      if (current.status !== "ready") return current;
      const stories = current.stories
        .map((story) =>
          story.id === storyId ? { ...story, title, updatedAt } : story
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return { status: "ready", stories };
    });
  }

  function handleDeleted(storyId: string) {
    setState((current) => {
      if (current.status !== "ready") return current;
      return {
        status: "ready",
        stories: current.stories.filter((story) => story.id !== storyId),
      };
    });
  }

  if (state.status === "loading") {
    return (
      <p aria-live="polite" className="mt-8 text-center text-slate-600">
        Opening My Stories...
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mt-8 rounded-lg border border-amber-300 bg-amber-50 p-5 text-center">
        <p role="alert" className="font-semibold text-amber-950">
          My Stories cannot be read in this browser right now.
        </p>
        <Link
          href="/play/magical-kingdom"
          className="mt-4 inline-flex rounded-full bg-amber-400 px-6 py-3 font-bold text-indigo-950"
        >
          Start a new story
        </Link>
      </div>
    );
  }

  const atLimit = state.stories.length >= STORY_LIBRARY_LIMIT;

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-500">
          {state.stories.length} of {STORY_LIBRARY_LIMIT} stories saved
        </p>
        <NewStoryAction atLimit={atLimit} />
      </div>

      {state.stories.length === 0 ? (
        <div className="mt-6 text-center">
          <p className="text-lg text-slate-600">
            Your saved adventures will appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {state.stories.map((story) => (
            <StoryRow
              key={story.id}
              story={story}
              onRenamed={handleRenamed}
              onDeleted={handleDeleted}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
