"use client";

import type { SceneNode, StoryChoice } from "../_lib/branching-story";

export default function StoryChoices({
  node,
  pending,
  error,
  onChoose,
  onRetry,
}: {
  node: SceneNode;
  pending: boolean;
  error: string | null;
  onChoose: (choice: StoryChoice) => void;
  onRetry: () => void;
}) {
  const suggestions = node.choices.filter(
    (choice) => choice.source === "suggested"
  );

  return (
    <section
      aria-labelledby={`next-choices-${node.id}`}
      aria-busy={pending}
      className="mt-8"
    >
      {error && (
        <div className="mb-5 rounded-lg border-2 border-rose-200 bg-rose-50 p-5 text-center">
          <p role="alert" className="font-semibold text-rose-900">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-full bg-indigo-700 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Try this choice again
          </button>
        </div>
      )}

      <h2
        id={`next-choices-${node.id}`}
        className="text-center font-display text-2xl font-bold text-indigo-950"
      >
        What happens next?
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {suggestions.map((choice) => (
          <li key={choice.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onChoose(choice)}
              disabled={pending}
              className="h-full w-full rounded-lg border-2 border-indigo-200 bg-white px-5 py-4 text-center text-lg font-bold text-indigo-900 shadow-sm transition enabled:hover:-translate-y-0.5 enabled:hover:border-indigo-400 enabled:hover:shadow-md enabled:active:translate-y-0 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              <span className="[overflow-wrap:anywhere]">{choice.label}</span>
              {choice.childId && (
                <span className="mt-1 block text-sm font-semibold text-indigo-500">
                  Open this path again
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          disabled
          className="rounded-full border-2 border-indigo-200 px-6 py-3 font-bold text-indigo-500 opacity-60"
        >
          Finish this adventure
        </button>
      </div>
    </section>
  );
}
