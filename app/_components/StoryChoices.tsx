"use client";

import { useId, useRef, useState } from "react";
import type { SceneNode, StoryChoice } from "../_lib/branching-story";

export const CUSTOM_CHOICE_MAX_LENGTH = 160;

export default function StoryChoices({
  node,
  error,
  customChoiceError,
  finishError,
  canRewrite,
  rewritePending,
  rewriteError,
  canGenerateContinuation,
  canGenerateEnding,
  limitMessage,
  onChoose,
  onRetry,
  onSubmitCustomChoice,
  onFinish,
  onRetryFinish,
  onRewrite,
  onRetryRewrite,
  onCancelRewrite,
}: {
  node: SceneNode;
  error: string | null;
  customChoiceError: string | null;
  finishError: string | null;
  canRewrite: boolean;
  rewritePending: boolean;
  rewriteError: string | null;
  /** Whether a suggested or custom choice may still generate a new scene. */
  canGenerateContinuation: boolean;
  /** Whether "Finish this adventure" may still generate an ending. */
  canGenerateEnding: boolean;
  /** Message explaining why generation is limited, shown above the choices. */
  limitMessage: string | null;
  onChoose: (choice: StoryChoice) => void;
  onRetry: () => void;
  onSubmitCustomChoice: (label: string) => void;
  onFinish: () => void;
  onRetryFinish: () => void;
  onRewrite: () => void;
  onRetryRewrite: () => void;
  onCancelRewrite: () => void;
}) {
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const customInputRef = useRef<HTMLTextAreaElement>(null);
  const customToggleRef = useRef<HTMLButtonElement>(null);
  const customInputId = useId();
  const customHintId = useId();

  const choices = node.choices.filter(
    (choice) => choice.source === "suggested" || choice.source === "custom"
  );
  const trimmedCustomValue = customValue.trim();
  const remainingCharacters = CUSTOM_CHOICE_MAX_LENGTH - customValue.length;
  // The Choices only render outside a Scene write (`app/_lib/choices-slot.ts`),
  // so a rewrite in flight is the one busy state left to guard against here.
  const busy = rewritePending;
  const canSubmitCustom =
    !busy &&
    canGenerateContinuation &&
    trimmedCustomValue.length > 0 &&
    customValue.length <= CUSTOM_CHOICE_MAX_LENGTH;

  function openCustomChoice() {
    setIsCustomOpen(true);
  }

  function closeCustomChoice() {
    setIsCustomOpen(false);
    setCustomValue("");
    customToggleRef.current?.focus();
  }

  function submitCustomChoice(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmitCustom) return;
    onSubmitCustomChoice(trimmedCustomValue);
  }

  return (
    <section
      aria-labelledby={`next-choices-${node.id}`}
      aria-busy={busy}
      className="mt-8"
    >
      {limitMessage && (
        <p
          role="status"
          className="mb-5 rounded-lg border-2 border-amber-200 bg-amber-50 px-4 py-3 text-center font-semibold text-amber-900"
        >
          {limitMessage}
        </p>
      )}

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
        {choices.map((choice) => {
          const isDisabled =
            busy || (!choice.childId && !canGenerateContinuation);
          // Gold marks the primary "decide now" moment: a fresh, ungenerated
          // choice. A choice that already has a scene is a secondary revisit
          // (the same action Story Paths offers), so it stays on the quiet
          // indigo treatment. This also keeps gold from doubling up with the
          // "Finish this adventure" exception when a path is near its limit.
          const isPrimaryAction = !choice.childId && !isDisabled;
          return (
            <li key={choice.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onChoose(choice)}
                disabled={isDisabled}
                className={`h-full w-full rounded-lg border-2 px-5 py-4 text-center text-lg font-bold shadow-sm transition enabled:hover:-translate-y-0.5 enabled:hover:shadow-md enabled:active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
                  isPrimaryAction
                    ? "border-amber-400 bg-white text-indigo-950 enabled:hover:bg-amber-50"
                    : "border-indigo-200 bg-white text-indigo-900 enabled:hover:border-indigo-400"
                }`}
              >
                <span className="[overflow-wrap:anywhere]">
                  {choice.label}
                </span>
                {choice.childId && (
                  <span className="mt-1 block text-sm font-semibold text-indigo-600">
                    Open this path again
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-5">
        {!isCustomOpen ? (
          <div className="flex justify-center">
            <button
              type="button"
              ref={customToggleRef}
              onClick={openCustomChoice}
              disabled={busy || !canGenerateContinuation}
              aria-disabled={!canGenerateContinuation}
              className="rounded-full border-2 border-indigo-200 px-6 py-3 font-bold text-indigo-700 transition enabled:hover:border-indigo-400 enabled:hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Make my own choice
            </button>
          </div>
        ) : (
          <form
            onSubmit={submitCustomChoice}
            className="rounded-lg border-2 border-indigo-200 bg-white p-5"
          >
            {customChoiceError && (
              <p
                role="alert"
                className="mb-3 font-semibold text-rose-700"
              >
                {customChoiceError}
              </p>
            )}
            <label
              htmlFor={customInputId}
              className="block font-bold text-indigo-950"
            >
              What should happen next?
            </label>
            <textarea
              id={customInputId}
              ref={customInputRef}
              autoFocus
              rows={2}
              value={customValue}
              maxLength={CUSTOM_CHOICE_MAX_LENGTH}
              disabled={busy}
              aria-describedby={customHintId}
              onChange={(event) => setCustomValue(event.target.value)}
              placeholder="e.g., Sneak past the sleepy dragon"
              className="mt-2 w-full resize-none rounded-lg border-2 border-indigo-200 bg-indigo-50 px-4 py-3 text-base text-indigo-950 outline-none transition focus:border-amber-400 focus:shadow-[0_0_0_4px_rgba(251,191,36,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:opacity-60"
            />
            <p
              id={customHintId}
              className={`mt-2 text-sm font-semibold ${
                remainingCharacters < 0 ? "text-rose-600" : "text-slate-500"
              }`}
            >
              {remainingCharacters} characters left
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="submit"
                disabled={!canSubmitCustom}
                // Not gold: the two suggested choice cards above already carry
                // the primary action for this decision, and both stay visible
                // and clickable while this form is open. The One Gold Rule
                // allows only one "do this" color on screen at a time.
                className="rounded-full bg-indigo-700 px-6 py-3 font-bold text-white shadow-sm transition enabled:hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                Use this idea
              </button>
              <button
                type="button"
                onClick={closeCustomChoice}
                disabled={busy}
                className="rounded-full border-2 border-indigo-200 px-6 py-3 font-bold text-indigo-700 transition enabled:hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {finishError && (
        <div className="mt-5 rounded-lg border-2 border-rose-200 bg-rose-50 p-5 text-center">
          <p role="alert" className="font-semibold text-rose-900">
            {finishError}
          </p>
          <button
            type="button"
            onClick={onRetryFinish}
            className="mt-4 rounded-full bg-indigo-700 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Try finishing again
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onFinish}
          disabled={busy || !canGenerateEnding}
          aria-disabled={!canGenerateEnding}
          className={`rounded-full px-6 py-3 font-bold transition disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
            !canGenerateContinuation && canGenerateEnding
              ? "border-2 border-amber-400 bg-amber-400 text-indigo-950 shadow-sm enabled:hover:bg-amber-300"
              : "text-slate-600 enabled:hover:bg-slate-100"
          }`}
        >
          Finish this adventure
        </button>
        {canRewrite && !rewritePending && (
          <button
            type="button"
            onClick={onRewrite}
            disabled={busy || !canGenerateContinuation}
            aria-disabled={!canGenerateContinuation}
            className="rounded-full px-6 py-3 font-bold text-slate-600 transition enabled:hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Rewrite this scene
          </button>
        )}
        {canRewrite && rewritePending && (
          <div
            aria-live="polite"
            aria-busy="true"
            className="flex items-center gap-3 rounded-full border-2 border-indigo-200 bg-indigo-50 px-6 py-3"
          >
            <span className="font-bold text-indigo-700">
              Rewriting this scene...
            </span>
            <button
              type="button"
              onClick={onCancelRewrite}
              className="rounded-full border-2 border-indigo-300 bg-white px-4 py-1.5 font-bold text-indigo-700 transition hover:border-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {rewriteError && (
        <div className="mt-5 rounded-lg border-2 border-rose-200 bg-rose-50 p-5 text-center">
          <p role="alert" className="font-semibold text-rose-900">
            {rewriteError}
          </p>
          <button
            type="button"
            onClick={onRetryRewrite}
            className="mt-4 rounded-full bg-indigo-700 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Try rewriting again
          </button>
        </div>
      )}
    </section>
  );
}
