"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  TREE_NODE_LIMIT,
  type BranchingStory,
  type SceneNode,
} from "../_lib/branching-story";

function childEntries(story: BranchingStory, node: SceneNode) {
  return node.choices
    .map((choice) => ({
      choice,
      child: choice.childId ? story.nodes[choice.childId] : undefined,
    }))
    .filter(
      (
        entry
      ): entry is {
        choice: (typeof node.choices)[number];
        child: SceneNode;
      } => Boolean(entry.child)
    );
}

/**
 * Fork indents stop accumulating past this many levels. The map column is a
 * fixed 20rem, and a 30-node story can stack 11 forks along one path (12 path
 * scenes plus 11 siblings), which would otherwise leave the label no room.
 */
const MAX_INDENT_LEVEL = 3;

function PathNode({
  story,
  node,
  depth,
  indentLevel,
  onNavigate,
  onRequestRemove,
  removeButtonRefs,
}: {
  story: BranchingStory;
  node: SceneNode;
  depth: number;
  /** How many indent steps this row has already been pushed in by. */
  indentLevel: number;
  onNavigate: (nodeId: string) => void;
  onRequestRemove: (nodeId: string, mapLabel: string) => void;
  removeButtonRefs: RefObject<Map<string, HTMLButtonElement>>;
}) {
  const isCurrent = node.id === story.currentNodeId;
  const isRoot = node.id === story.rootNodeId;
  const children = childEntries(story, node);
  // Indentation marks a decision, not the passage of time: a scene with a
  // single continuation keeps its child on the same left edge, and only a real
  // fork steps in. A long straight story therefore stays flush left.
  const indentChildren =
    children.length > 1 && indentLevel < MAX_INDENT_LEVEL;
  const childIndentLevel = indentChildren ? indentLevel + 1 : indentLevel;

  return (
    <li className="min-w-0">
      <div className="group/row flex min-w-0 items-start gap-2">
        {/* The Remove control sits on the same line as the label, so the role
            word and "Here" ride their own meta row rather than competing with
            the label for the remaining pixels. */}
        <button
          type="button"
          onClick={() => onNavigate(node.id)}
          aria-current={isCurrent ? "location" : undefined}
          className={`block w-full min-w-0 rounded-md border-2 px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
            isCurrent
              ? "border-amber-400 bg-amber-50 text-indigo-950 shadow-sm"
              : "border-transparent text-indigo-800 hover:border-indigo-200 hover:bg-indigo-50"
          }`}
        >
          <span className="mb-0.5 flex items-baseline justify-between gap-1.5">
            <span
              aria-hidden="true"
              className={`text-xs font-extrabold uppercase tracking-wide ${
                isCurrent ? "text-amber-800" : "text-indigo-700"
              }`}
            >
              {node.isEnding ? "End" : depth === 0 ? "Start" : "Path"}
            </span>
            {isCurrent && (
              <span className="shrink-0 text-xs font-extrabold uppercase tracking-wide text-amber-700">
                Here
              </span>
            )}
          </span>
          <span className="block font-bold leading-snug [hyphens:auto] [overflow-wrap:break-word] [text-wrap:pretty]">
            {node.mapLabel}
          </span>
          {node.incomingDecision && (
            <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-indigo-600 [hyphens:auto] [overflow-wrap:break-word]">
              {node.incomingDecision}
            </span>
          )}
        </button>
        {!isRoot && (
          // Kept out of the way of the row a child actually wants: on wide
          // screens it appears only once the row is hovered or something in it
          // has focus, and it takes no clicks while invisible. Touch screens
          // have no hover, so there it stays visible. It holds its 44px target
          // either way, since `opacity-0` still occupies layout — hence a glyph
          // rather than the word "Remove", so that reservation costs the label
          // as little width as possible.
          <button
            type="button"
            ref={(element) => {
              if (element) removeButtonRefs.current.set(node.id, element);
              else removeButtonRefs.current.delete(node.id);
            }}
            onClick={() => onRequestRemove(node.id, node.mapLabel)}
            aria-label={`Remove this path: ${node.mapLabel}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-transparent text-lg font-bold leading-none text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 lg:pointer-events-none lg:opacity-0 lg:group-hover/row:pointer-events-auto lg:group-hover/row:opacity-100 lg:group-focus-within/row:pointer-events-auto lg:group-focus-within/row:opacity-100"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        )}
      </div>

      {children.length > 0 && (
        <ul
          className={`mt-1 space-y-1 ${
            indentChildren
              ? "ml-3 border-l-2 border-indigo-100 pl-2"
              : ""
          }`}
        >
          {children.map(({ child }) => (
            <PathNode
              key={child.id}
              story={story}
              node={child}
              depth={depth + 1}
              indentLevel={childIndentLevel}
              onNavigate={onNavigate}
              onRequestRemove={onRequestRemove}
              removeButtonRefs={removeButtonRefs}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function StoryPaths({
  story,
  removedPathLabel,
  onNavigate,
  onRemovePath,
  onRestorePath,
}: {
  story: BranchingStory;
  /** Label of the path just removed, while it can still be brought back. */
  removedPathLabel: string | null;
  onNavigate: (nodeId: string) => void;
  onRemovePath: (nodeId: string) => void;
  onRestorePath: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<{
    nodeId: string;
    mapLabel: string;
  } | null>(null);
  const root = story.nodes[story.rootNodeId];
  const sceneCount = Object.keys(story.nodes).length;
  const removeButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);
  const restoreButtonRef = useRef<HTMLButtonElement>(null);

  function requestRemove(nodeId: string, mapLabel: string) {
    setPendingRemove({ nodeId, mapLabel });
  }

  function cancelRemove() {
    const nodeId = pendingRemove?.nodeId;
    setPendingRemove(null);
    if (nodeId) removeButtonRefs.current.get(nodeId)?.focus();
  }

  function confirmRemove() {
    if (!pendingRemove) return;
    const { nodeId } = pendingRemove;
    setPendingRemove(null);
    onRemovePath(nodeId);
  }

  useEffect(() => {
    if (pendingRemove) confirmHeadingRef.current?.focus();
  }, [pendingRemove]);

  // Escape backs out of the confirmation, the way every other dialog does.
  useEffect(() => {
    if (!pendingRemove) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      cancelRemove();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingRemove]);

  // Move focus onto the undo affordance, since the control that opened the
  // confirmation has just been removed from the tree along with its row.
  useEffect(() => {
    if (removedPathLabel) restoreButtonRef.current?.focus();
  }, [removedPathLabel]);

  return (
    <aside className="order-first lg:order-last lg:sticky lg:top-6 lg:self-start">
      <div className="rounded-lg border-2 border-indigo-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-500">
              Your map
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-indigo-950 lg:text-2xl">
              Story Paths
            </h2>
          </div>
          <span className="rounded-full bg-sky-100 px-2 py-1 text-xs font-bold text-sky-700">
            {sceneCount} of {TREE_NODE_LIMIT} scenes
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          aria-expanded={isOpen}
          aria-controls="story-paths-tree"
          className="mt-3 w-full rounded-md border-2 border-indigo-200 px-3 py-2.5 text-sm font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 lg:hidden"
        >
          {isOpen ? "Hide paths" : "Show paths"}
        </button>
        {/* The aside is sticky, so a map taller than the viewport would pin its
            top and leave the last scenes permanently unreachable. Below lg the
            panel is collapsible and scrolls with the page instead.
            The height leaves room for the sticky top-6 offset and the panel
            header above this element. Scrolling on one axis makes the other
            axis scrollable too, so both edges get a little padding to keep the
            4px focus-ring bleed from clipping. */}
        <div
          id="story-paths-tree"
          className={`${
            isOpen ? "block" : "hidden"
          } lg:block lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:px-1`}
        >
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Pick any scene to read that path again. Nothing you made goes away.
          </p>
          {root ? (
            <ul className="mt-4 space-y-1" aria-label="Story scenes">
              <PathNode
                story={story}
                node={root}
                depth={0}
                indentLevel={0}
                onNavigate={onNavigate}
                onRequestRemove={requestRemove}
                removeButtonRefs={removeButtonRefs}
              />
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-600">
              This story map is unavailable.
            </p>
          )}
        </div>
      </div>


      {removedPathLabel && (
        <div
          role="status"
          className="mt-3 rounded-lg border-2 border-rose-200 bg-rose-50 p-4"
        >
          <p className="font-semibold text-rose-900">
            {removedPathLabel} is gone for now.
          </p>
          <button
            type="button"
            ref={restoreButtonRef}
            onClick={onRestorePath}
            className="mt-3 rounded-full bg-indigo-700 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Bring it back
          </button>
        </div>
      )}

      {pendingRemove && (
        <div
          role="alertdialog"
          aria-labelledby="remove-path-heading"
          aria-describedby="remove-path-description"
          className="mt-3 rounded-lg border-2 border-rose-200 bg-rose-50 p-4"
        >
          <h3
            id="remove-path-heading"
            ref={confirmHeadingRef}
            tabIndex={-1}
            className="font-display text-lg font-bold text-rose-900 outline-none"
          >
            Remove this path?
          </h3>
          <p
            id="remove-path-description"
            className="mt-1 text-sm text-rose-800"
          >
            {pendingRemove.mapLabel} and the scenes after it will go away. You
            can bring them back straight afterwards.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={confirmRemove}
              className="rounded-full bg-rose-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Remove it
            </button>
            <button
              type="button"
              onClick={cancelRemove}
              className="rounded-full border-2 border-rose-200 px-5 py-3 font-bold text-rose-700 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Keep it
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
