"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  getLastPage,
  storyHasEnding,
  type BranchingStory,
} from "../_lib/branching-story";
import { getCategory } from "../_lib/categories";
import { seedDummyStories } from "../_lib/dummy-stories";
import { highlightAnswers } from "../_lib/highlight";
import {
  deleteStory,
  readStoryLibrary,
  renameStory,
  STORY_LIBRARY_LIMIT,
} from "../_lib/story-library";
import StartStoryModal from "./StartStoryModal";
import BookCoverCard from "./ui/BookCoverCard";
import Button from "./ui/Button";
import Eyebrow from "./ui/Eyebrow";
import FloatingHeading from "./ui/FloatingHeading";
import TextInput from "./ui/TextInput";

type LibraryState =
  | { status: "loading"; stories: [] }
  | { status: "ready"; stories: BranchingStory[] }
  | { status: "error"; stories: [] };

type RowMode =
  | { kind: "idle" }
  | { kind: "renaming"; value: string }
  | { kind: "confirm-delete" };

function categoryTitle(slug: string): string {
  return getCategory(slug)?.title ?? slug;
}

/**
 * The name the story stars, taken from the child's own answers. Falls back to
 * nothing rather than to a placeholder — a cover with no name on it is fine.
 */
function starring(story: BranchingStory): string | null {
  const name = story.answers.name?.trim();
  return name ? name : null;
}

function sceneCount(story: BranchingStory): number {
  return Object.keys(story.nodes).length;
}

/**
 * The last page of a finished book, printed on the paper it belongs to and set
 * beside its closed cover: the ending's prose in the story serif, with the
 * child's own words still marked in it, the book's actions, and the page
 * number in the corner.
 *
 * The shelf shows the ending itself and not a summary, because the last page
 * is the thing a child wants to see again — and it is the only place outside
 * the reader where story prose is allowed to appear.
 */
function LastPage({
  story,
  children,
}: {
  story: BranchingStory;
  /** The book's actions, printed on the page beneath the prose. */
  children: React.ReactNode;
}) {
  const lastPage = getLastPage(story);
  if (!lastPage) return null;

  const segments = highlightAnswers(lastPage.scene.text, story.answers);

  return (
    <div className="overflow-hidden rounded-md shadow-float">
      <div className="sf-paper relative bg-paper-0 p-6 inset-shadow-page sm:p-10">
        <p className="sf-rule-heading mb-5">
          <Eyebrow tone="muted" as="span">
            The last page
          </Eyebrow>
        </p>
        {/* A shelf panel is not the reader. The prose steps down to the body
            size so a whole ending fits beside its cover without scrolling,
            while keeping the story leading that makes it read as printed.
            It runs the full width of the panel as a single column rather than
            taking the reader's measure — the ending is a few sentences, so it
            never gets long enough for the line length to work against it. */}
        <p className="m-0 w-full font-story text-base leading-story text-ink-2 text-pretty">
          {segments.map((segment, index) =>
            segment.highlight ? (
              <mark key={index} className="rounded-xs bg-gold-1 px-1 text-ink-1">
                {segment.text}
              </mark>
            ) : (
              <span key={index}>{segment.text}</span>
            )
          )}{" "}
          <em className="text-ink-3">The End.</em>
        </p>
        <div className="mt-8 flex flex-wrap gap-3">{children}</div>
        <span
          aria-hidden="true"
          className="absolute right-6 bottom-3 text-xs leading-snug text-ink-3"
        >
          {lastPage.pageCount}
        </span>
      </div>
    </div>
  );
}

/**
 * A shelf tile: the olive-matted cover with the title set on cream paper, and
 * the story's position underneath it in the app's own voice. A finished book
 * additionally lies open at its last page beside the cover (see LastPage).
 */
function StoryTile({
  story,
  showLastPage = false,
  onRenamed,
  onDeleted,
}: {
  story: BranchingStory;
  /** Finished books lie open on the shelf; unfinished ones stay closed. */
  showLastPage?: boolean;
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
  const name = starring(story);
  const scenes = sceneCount(story);
  const href = `/play/${story.category}?story=${encodeURIComponent(story.id)}`;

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

  const cover = (
    <BookCoverCard>
      <div className="sf-paper flex h-[200px] flex-col items-center justify-center gap-4 bg-paper-0 p-5 text-center">
        <span className="[overflow-wrap:anywhere] font-display text-md leading-tight font-semibold tracking-display text-terracotta-3 text-pretty">
          {story.title}
        </span>
        <span aria-hidden="true" className="h-px w-7 bg-paper-4" />
        {name ? <Eyebrow tone="muted">Starring {name}</Eyebrow> : null}
      </div>
    </BookCoverCard>
  );

  const actions =
    mode.kind === "confirm-delete" ? (
      <div
        role="alertdialog"
        aria-label={`Remove ${story.title}`}
        className="w-full rounded-md border border-paper-4 bg-paper-2 p-4"
      >
        <p
          role={deleteError ? "alert" : undefined}
          className="text-xs leading-snug font-bold text-ink-1"
        >
          {deleteError ??
            `Take “${story.title}” off the shelf? It cannot come back.`}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={confirmDelete}
          >
            Take it off
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={cancelDelete}>
            Keep it
          </Button>
        </div>
      </div>
    ) : (
      <>
        <Button as={Link} href={href} size="sm">
          {hasEnding ? "Read it again" : "Keep reading"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          ref={renameToggleRef}
          onClick={startRename}
        >
          Rename
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          ref={deleteToggleRef}
          onClick={startDelete}
        >
          Remove
        </Button>
      </>
    );

  const renameForm = (
    <form onSubmit={submitRename}>
      <label
        htmlFor={renameInputId}
        className="block font-display text-base font-semibold tracking-display text-terracotta-3"
      >
        Story title
      </label>
      {renameError && (
        <p role="alert" className="mt-1 text-xs font-bold text-terracotta-4">
          {renameError}
        </p>
      )}
      <TextInput
        id={renameInputId}
        ref={renameInputRef}
        type="text"
        maxLength={100}
        value={mode.kind === "renaming" ? mode.value : story.title}
        invalid={renameError != null}
        onChange={(event) =>
          setMode({ kind: "renaming", value: event.target.value })
        }
        className="mt-2"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" size="sm">
          Save name
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={cancelRename}>
          Cancel
        </Button>
      </div>
    </form>
  );

  const coverColumn = (
    <div className="w-[164px]">
      <div className="group">
        <Link href={href} className="block">
          {cover}
        </Link>
      </div>
      <p className="mt-3 text-xs leading-snug text-ink-3">
        {categoryTitle(story.category)} ·{" "}
        {hasEnding
          ? `${scenes} ${scenes === 1 ? "scene" : "scenes"}`
          : `Scene ${scenes}`}
      </p>
    </div>
  );

  // A finished book lies open beside its cover, so the last page is the thing
  // the shelf actually shows. It needs the full row, not a 164px column.
  if (showLastPage) {
    return (
      <li className="grid w-full gap-12 md:grid-cols-[170px_minmax(0,1fr)] md:items-center">
        {coverColumn}
        {mode.kind === "renaming" ? (
          <div className="max-w-md">{renameForm}</div>
        ) : (
          <LastPage story={story}>{actions}</LastPage>
        )}
      </li>
    );
  }

  return (
    <li className="w-[164px]">
      {mode.kind === "renaming" ? (
        <form onSubmit={submitRename}>
          <label
            htmlFor={renameInputId}
            className="block font-display text-base font-semibold tracking-display text-terracotta-3"
          >
            Story title
          </label>
          {renameError && (
            <p role="alert" className="mt-1 text-xs font-bold text-terracotta-4">
              {renameError}
            </p>
          )}
          <TextInput
            id={renameInputId}
            ref={renameInputRef}
            type="text"
            maxLength={100}
            value={mode.value}
            invalid={renameError != null}
            onChange={(event) =>
              setMode({ kind: "renaming", value: event.target.value })
            }
            className="mt-2"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              Save name
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={cancelRename}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="group">
            <Link href={href} className="block">
              {cover}
            </Link>
          </div>

          <p className="mt-3 text-xs leading-snug text-ink-3">
            {categoryTitle(story.category)} ·{" "}
            {hasEnding
              ? `${scenes} ${scenes === 1 ? "scene" : "scenes"}`
              : `Scene ${scenes}`}
          </p>

          {mode.kind === "confirm-delete" ? (
            <div
              role="alertdialog"
              aria-label={`Delete ${story.title}`}
              className="mt-4 rounded-md border border-paper-4 bg-paper-2 p-4"
            >
              <p
                role={deleteError ? "alert" : undefined}
                className="text-xs leading-snug font-bold text-ink-1"
              >
                {deleteError ??
                  `Take “${story.title}” off the shelf? It cannot come back.`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={confirmDelete}
                >
                  Take it off
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={cancelDelete}
                >
                  Keep it
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button as={Link} href={href} size="sm">
                {hasEnding ? "Read it again" : "Keep reading"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                ref={renameToggleRef}
                onClick={startRename}
              >
                Rename
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                ref={deleteToggleRef}
                onClick={startDelete}
              >
                Remove
              </Button>
            </div>
          )}
        </>
      )}
    </li>
  );
}

/**
 * One shelf: a heading with a hairline under it and a count on the right,
 * then the covers.
 */
function Shelf({
  title,
  stories,
  showLastPage = false,
  onRenamed,
  onDeleted,
}: {
  title: string;
  stories: BranchingStory[];
  /** Lay each book open at its last page rather than showing a closed cover. */
  showLastPage?: boolean;
  onRenamed: (storyId: string, title: string, updatedAt: string) => void;
  onDeleted: (storyId: string) => void;
}) {
  if (stories.length === 0) return null;
  return (
    <section className="mt-24">
      <div className="flex items-baseline justify-between gap-6 border-b border-paper-3 pb-4">
        {/* `panel` and not `hero`: a shelf heading shares its row with the
            story count and sits on a hairline, so it has a line's worth of
            room rather than a band's.

            `enter` and not `view`: which shelf is the last one on the page
            depends on what the child has read, and the last one never has a
            viewport of scroll left beneath it — a `view` range would stop
            partway and leave that heading short of the depth it was given. */}
        <FloatingHeading scale="panel" anchor="enter">
          {title}
        </FloatingHeading>
        <span className="text-xs leading-snug text-ink-3">
          {stories.length} {stories.length === 1 ? "story" : "stories"}
        </span>
      </div>
      <ul
        className={
          showLastPage
            ? "mt-10 grid list-none gap-16 p-0"
            : "mt-10 flex list-none flex-wrap gap-12 p-0"
        }
      >
        {stories.map((story) => (
          <StoryTile
            key={story.id}
            story={story}
            showLastPage={showLastPage}
            onRenamed={onRenamed}
            onDeleted={onDeleted}
          />
        ))}
      </ul>
    </section>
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

      // In development, a brand-new library starts with a few made-up
      // stories so the shelf has something on it.
      if (process.env.NODE_ENV === "development") {
        seedDummyStories(storage);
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
    // No spinner. While something is being fetched the page says so in the
    // story's own serif, breathing rather than turning.
    return (
      <p
        aria-live="polite"
        className="mt-16 text-center font-story text-lg text-ink-3"
      >
        Opening your shelf<span className="sf-breathe">…</span>
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mt-16 rounded-md border border-paper-4 bg-paper-2 p-8 text-center">
        <p role="alert" className="font-display text-md font-semibold text-ink-1">
          Your shelf cannot be opened in this browser right now.
        </p>
        <div className="mt-6 flex justify-center">
          <StartStoryModal>Start a new story</StartStoryModal>
        </div>
      </div>
    );
  }

  const atLimit = state.stories.length >= STORY_LIBRARY_LIMIT;
  const inProgress = state.stories.filter((story) => !storyHasEnding(story));
  const finished = state.stories.filter((story) => storyHasEnding(story));

  if (state.stories.length === 0) {
    return (
      <div className="mt-16 text-center">
        <p className="font-story text-lg leading-story text-ink-2">
          Your shelf is waiting. Your first story goes here.
        </p>
        <div className="mt-8 flex justify-center">
          <StartStoryModal size="lg">Start my story</StartStoryModal>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mt-8 flex flex-col items-center gap-4">
        {atLimit ? (
          <p
            role="status"
            className="rounded-md border border-paper-4 bg-paper-2 px-5 py-3 text-xs leading-snug font-bold text-ink-1"
          >
            Your shelf is full. Take a story off to start a new one.
          </p>
        ) : (
          <StartStoryModal size="lg">Start a new story</StartStoryModal>
        )}
        <p className="text-xs leading-snug text-ink-3">
          {state.stories.length} of {STORY_LIBRARY_LIMIT} stories on the shelf
        </p>
      </div>

      <Shelf
        title="Still Being Written"
        stories={inProgress}
        onRenamed={handleRenamed}
        onDeleted={handleDeleted}
      />
      <Shelf
        title="Finished Books"
        stories={finished}
        showLastPage
        onRenamed={handleRenamed}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
