"use client";

import Button from "./ui/Button";
import Eyebrow from "./ui/Eyebrow";

/**
 * The wait that stands in the Choices' place while the next Scene is written —
 * after a suggested Choice, a Choice the child wrote, or "Finish this
 * adventure" alike (`app/_lib/choices-slot.ts`).
 *
 * Two surfaces, one wait. On `paper` it is printed on the Choices Page facing
 * the Scene, so it speaks in the book's own type on the cream page and carries
 * no app chrome. On `app` it sits below the book in `single` layout, where the
 * app is speaking rather than the book, and keeps the app's card treatment.
 *
 * There is no spinner on either surface: the system's only waiting mark is an
 * ellipsis set in the story serif, fading in and out.
 *
 * Cancel is on both, so a child is never trapped waiting. The wait itself is
 * announced by StoryGame's live region, which also announces the Scene's
 * arrival, so nothing here needs to speak twice.
 */
export default function SceneBeingWritten({
  surface,
  choiceLabel,
  onCancel,
}: {
  surface: "paper" | "app";
  choiceLabel: string;
  onCancel: () => void;
}) {
  return surface === "paper" ? (
    <PaperWait choiceLabel={choiceLabel} onCancel={onCancel} />
  ) : (
    <AppWait choiceLabel={choiceLabel} onCancel={onCancel} />
  );
}

/** The system's one waiting mark, on either surface. */
function WritingEllipsis() {
  return (
    <span aria-hidden="true" className="sf-breathe font-story text-2xl leading-none text-ink-3">
      …
    </span>
  );
}

function PaperWait({
  choiceLabel,
  onCancel,
}: {
  choiceLabel: string;
  onCancel: () => void;
}) {
  return (
    <section aria-busy="true" className="mt-8">
      <p className="sf-rule-heading mb-5">
        <Eyebrow tone="muted" as="span">
          What happens next
        </Eyebrow>
      </p>
      <p className="[overflow-wrap:anywhere] text-center font-story text-sm leading-snug italic text-ink-3">
        <span aria-hidden="true">❧ </span>
        You chose: {choiceLabel}
      </p>
      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="m-0 font-story text-lg leading-story italic text-ink-2">
          The next scene is being written
        </p>
        <WritingEllipsis />
      </div>
      <div className="mt-8 flex justify-center">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}

function AppWait({
  choiceLabel,
  onCancel,
}: {
  choiceLabel: string;
  onCancel: () => void;
}) {
  return (
    <article
      aria-busy="true"
      className="mt-8 overflow-hidden rounded-md bg-paper-0 shadow-card"
    >
      <div className="border-b border-paper-3 bg-paper-2 px-6 py-4 sm:px-8">
        <Eyebrow>Following your choice</Eyebrow>
        <p className="mt-2 [overflow-wrap:anywhere] font-display text-xl leading-snug font-semibold tracking-display text-terracotta-3">
          {choiceLabel}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
        <div className="flex items-baseline gap-3">
          <p className="m-0 font-story text-lg leading-story italic text-ink-2">
            The next scene is being written
          </p>
          <WritingEllipsis />
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </article>
  );
}
