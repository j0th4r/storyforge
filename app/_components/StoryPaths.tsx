"use client";

import { useEffect, useRef, useState } from "react";
import type { BranchingStory, SceneNode } from "../_lib/branching-story";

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

function PathNode({
  story,
  node,
  depth,
  onNavigate,
  onRequestDelete,
  deleteButtonRefs,
}: {
  story: BranchingStory;
  node: SceneNode;
  depth: number;
  onNavigate: (nodeId: string) => void;
  onRequestDelete: (nodeId: string, mapLabel: string) => void;
  deleteButtonRefs: Map<string, HTMLButtonElement>;
}) {
  const isCurrent = node.id === story.currentNodeId;
  const isRoot = node.id === story.rootNodeId;
  const children = childEntries(story, node);

  return (
    <li className="min-w-0">
      <div className="flex min-w-0 items-start gap-1">
        <button
          type="button"
          onClick={() => onNavigate(node.id)}
          aria-current={isCurrent ? "location" : undefined}
          className={`flex w-full min-w-0 items-start gap-2 rounded-md border px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
            isCurrent
              ? "border-amber-400 bg-amber-50 text-indigo-950 shadow-sm"
              : "border-transparent text-indigo-800 hover:border-indigo-200 hover:bg-indigo-50"
          }`}
        >
          <span aria-hidden="true" className="mt-0.5 shrink-0 text-sm">
            {node.isEnding ? "End" : depth === 0 ? "Start" : "Path"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="[overflow-wrap:anywhere] font-bold">
              {node.mapLabel}
            </span>
            {node.incomingDecision && (
              <span className="mt-0.5 block [overflow-wrap:anywhere] text-xs text-indigo-500">
                {node.incomingDecision}
              </span>
            )}
          </span>
          {isCurrent && (
            <span className="shrink-0 text-xs font-extrabold uppercase text-amber-700">
              Here
            </span>
          )}
        </button>
        {!isRoot && (
          <button
            type="button"
            ref={(element) => {
              if (element) deleteButtonRefs.set(node.id, element);
              else deleteButtonRefs.delete(node.id);
            }}
            onClick={() => onRequestDelete(node.id, node.mapLabel)}
            aria-label={`Delete branch: ${node.mapLabel}`}
            className="mt-1 shrink-0 rounded-md border border-transparent px-2 py-1.5 text-xs font-bold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Delete
          </button>
        )}
      </div>

      {children.length > 0 && (
        <ul className="ml-3 mt-1 space-y-1 border-l-2 border-indigo-100 pl-2">
          {children.map(({ child }) => (
            <PathNode
              key={child.id}
              story={story}
              node={child}
              depth={depth + 1}
              onNavigate={onNavigate}
              onRequestDelete={onRequestDelete}
              deleteButtonRefs={deleteButtonRefs}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function StoryPaths({
  story,
  onNavigate,
  onDeleteBranch,
}: {
  story: BranchingStory;
  onNavigate: (nodeId: string) => void;
  onDeleteBranch: (nodeId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{
    nodeId: string;
    mapLabel: string;
  } | null>(null);
  const root = story.nodes[story.rootNodeId];
  const sceneCount = Object.keys(story.nodes).length;
  const deleteButtonRefs = useRef(new Map<string, HTMLButtonElement>()).current;
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);

  function requestDelete(nodeId: string, mapLabel: string) {
    setPendingDelete({ nodeId, mapLabel });
  }

  function cancelDelete() {
    const nodeId = pendingDelete?.nodeId;
    setPendingDelete(null);
    if (nodeId) deleteButtonRefs.get(nodeId)?.focus();
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    const { nodeId } = pendingDelete;
    setPendingDelete(null);
    onDeleteBranch(nodeId);
  }

  useEffect(() => {
    if (pendingDelete) confirmHeadingRef.current?.focus();
  }, [pendingDelete]);

  return (
    <aside className="order-first lg:order-last lg:sticky lg:top-6 lg:self-start">
      <div className="rounded-lg border-2 border-indigo-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-500">
              Your map
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-indigo-950">
              Story Paths
            </h2>
          </div>
          <span
            aria-hidden="true"
            className="rounded-full bg-sky-100 px-2 py-1 text-xs font-bold text-sky-700"
          >
            {sceneCount} {sceneCount === 1 ? "scene" : "scenes"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          aria-expanded={isOpen}
          aria-controls="story-paths-tree"
          className="mt-3 w-full rounded-md border border-indigo-200 px-3 py-2 text-sm font-bold text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 lg:hidden"
        >
          {isOpen ? "Hide paths" : "Show paths"}
        </button>
        <div
          id="story-paths-tree"
          className={`${isOpen ? "block" : "hidden"} lg:block`}
        >
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Pick any scene to read that path again.
          </p>
          {root ? (
            <ul className="mt-4 space-y-1" aria-label="Story scenes">
              <PathNode
                story={story}
                node={root}
                depth={0}
                onNavigate={onNavigate}
                onRequestDelete={requestDelete}
                deleteButtonRefs={deleteButtonRefs}
              />
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-600">
              This story map is unavailable.
            </p>
          )}
        </div>
      </div>

      {pendingDelete && (
        <div
          role="alertdialog"
          aria-labelledby="delete-branch-heading"
          aria-describedby="delete-branch-description"
          className="mt-3 rounded-lg border-2 border-rose-200 bg-rose-50 p-4"
        >
          <h3
            id="delete-branch-heading"
            ref={confirmHeadingRef}
            tabIndex={-1}
            className="font-display text-lg font-bold text-rose-900 outline-none"
          >
            Delete this branch?
          </h3>
          <p
            id="delete-branch-description"
            className="mt-1 text-sm text-rose-800"
          >
            {pendingDelete.mapLabel} and every scene that grew from it will be
            removed. This cannot be undone.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={confirmDelete}
              className="rounded-full bg-rose-600 px-5 py-2 font-bold text-white shadow-sm transition hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Delete branch
            </button>
            <button
              type="button"
              onClick={cancelDelete}
              className="rounded-full border-2 border-rose-200 px-5 py-2 font-bold text-rose-700 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
