"use client";

import { useId, useRef, useState } from "react";
import type { SceneNode, StoryChoice } from "../_lib/branching-story";
import Button from "./ui/Button";
import ChoiceButton from "./ui/ChoiceButton";
import Eyebrow from "./ui/Eyebrow";

export const CUSTOM_CHOICE_MAX_LENGTH = 160;

/**
 * A notice on paper. The source design defines no semantic red or green, so a
 * limit and a failure both take the same recessed paper band and are separated
 * by their words, not their color.
 */
function PaperNotice({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-md border border-paper-4 bg-paper-2 p-5 text-center ${className}`}
    >
      {children}
    </div>
  );
}

export default function StoryChoices({
  node,
  error,
  customChoiceError,
  finishError,
  canGenerateContinuation,
  canGenerateEnding,
  limitMessage,
  onChoose,
  onRetry,
  onSubmitCustomChoice,
  onFinish,
  onRetryFinish,
}: {
  node: SceneNode;
  error: string | null;
  customChoiceError: string | null;
  finishError: string | null;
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
  const canSubmitCustom =
    canGenerateContinuation &&
    trimmedCustomValue.length > 0 &&
    customValue.length <= CUSTOM_CHOICE_MAX_LENGTH;

  // When no new scene can be written, finishing is the only way forward — so
  // it stops being a quiet aside and becomes the page's one primary action.
  const finishIsOnlyWayForward = !canGenerateContinuation && canGenerateEnding;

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
    <section aria-labelledby={`next-choices-${node.id}`} className="mt-8">
      {limitMessage && (
        <PaperNotice className="mb-5">
          <p role="status" className="text-base leading-body font-bold text-ink-1">
            {limitMessage}
          </p>
        </PaperNotice>
      )}

      {error && (
        <PaperNotice className="mb-5">
          <p role="alert" className="text-base leading-body font-bold text-ink-1">
            {error}
          </p>
          <div className="mt-4 flex justify-center">
            <Button type="button" variant="secondary" onClick={onRetry}>
              Try this choice again
            </Button>
          </div>
        </PaperNotice>
      )}

      <p id={`next-choices-${node.id}`} className="sf-rule-heading mb-5">
        <Eyebrow tone="muted" as="span">
          What happens next?
        </Eyebrow>
      </p>

      <ul className="grid list-none gap-3 p-0">
        {choices.map((choice, index) => {
          const isDisabled = !choice.childId && !canGenerateContinuation;
          return (
            <li key={choice.id} className="min-w-0">
              <ChoiceButton
                index={index + 1}
                onClick={() => onChoose(choice)}
                disabled={isDisabled}
                hint={choice.childId ? "Open this path again" : undefined}
                className="[&_span]:[overflow-wrap:anywhere]"
              >
                {choice.label}
              </ChoiceButton>
            </li>
          );
        })}
      </ul>

      <div className="mt-5">
        {!isCustomOpen ? (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline"
              ref={customToggleRef}
              onClick={openCustomChoice}
              disabled={!canGenerateContinuation}
              aria-disabled={!canGenerateContinuation}
            >
              Make my own choice
            </Button>
          </div>
        ) : (
          <form
            onSubmit={submitCustomChoice}
            className="rounded-md bg-paper-0 p-5 shadow-card"
          >
            {customChoiceError && (
              <p role="alert" className="mb-3 text-base font-bold text-terracotta-4">
                {customChoiceError}
              </p>
            )}
            <label
              htmlFor={customInputId}
              className="block font-display text-md leading-snug font-semibold tracking-display text-terracotta-3"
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
              aria-describedby={customHintId}
              onChange={(event) => setCustomValue(event.target.value)}
              placeholder="Sneak past the sleepy dragon…"
              className="mt-3 w-full resize-none rounded-md border border-paper-4 bg-paper-0 px-4 py-3 font-body text-base leading-body text-ink-2 inset-shadow-field transition-colors duration-200 ease-out-soft placeholder:text-ink-4 focus:border-olive-2 disabled:opacity-60"
            />
            <p
              id={customHintId}
              className={`mt-2 text-xs leading-snug font-bold ${
                remainingCharacters < 0 ? "text-terracotta-4" : "text-ink-3"
              }`}
            >
              {remainingCharacters} characters left
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Button
                type="submit"
                variant="secondary"
                disabled={!canSubmitCustom}
              >
                Use this idea
              </Button>
              <Button type="button" variant="ghost" onClick={closeCustomChoice}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>

      {finishError && (
        <PaperNotice className="mt-5">
          <p role="alert" className="text-base leading-body font-bold text-ink-1">
            {finishError}
          </p>
          <div className="mt-4 flex justify-center">
            <Button type="button" variant="secondary" onClick={onRetryFinish}>
              Try finishing again
            </Button>
          </div>
        </PaperNotice>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant={finishIsOnlyWayForward ? "primary" : "ghost"}
          size="sm"
          onClick={onFinish}
          disabled={!canGenerateEnding}
          aria-disabled={!canGenerateEnding}
        >
          Finish this adventure
        </Button>
      </div>
    </section>
  );
}
