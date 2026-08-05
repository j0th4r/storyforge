"use client";

import Image from "next/image";

/**
 * The wait that stands in the Choices' place while Sparkle writes the next
 * Scene — after a suggested Choice, a Choice the child wrote, or "Finish this
 * adventure" alike (`app/_lib/choices-slot.ts`).
 *
 * Two surfaces, one wait. On `paper` it is printed on the Choices Page facing
 * the Scene, so it speaks in the book's own type on the cream page and carries
 * no app chrome (DESIGN.md, "The White Page Rule"). On `app` it sits below the
 * book on the blue canvas in `single` layout, where the app is speaking rather
 * than the book, and keeps the app's card treatment.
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

/** The three staggered dots that mark Sparkle at work, on either surface. */
function WritingDots() {
  return (
    <div aria-hidden="true" className="mt-3 flex gap-2">
      <span className="sf-pending-dot h-2.5 w-2.5 rounded-full bg-amber-400" />
      <span className="sf-pending-dot h-2.5 w-2.5 rounded-full bg-sky-400 [animation-delay:160ms]" />
      <span className="sf-pending-dot h-2.5 w-2.5 rounded-full bg-rose-400 [animation-delay:320ms]" />
    </div>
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
      <div className="mb-5 flex items-center gap-3">
        <span aria-hidden="true" className="h-px flex-1 bg-story-rule" />
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-story-sepia">
          What happens next
        </h2>
        <span aria-hidden="true" className="h-px flex-1 bg-story-rule" />
      </div>
      <p className="[overflow-wrap:anywhere] text-center font-story text-base italic text-story-sepia">
        <span aria-hidden="true">❧ </span>
        You chose: {choiceLabel}
      </p>
      <div className="mt-7 flex flex-col items-center text-center">
        <Image
          src="/illustrations/mascot.svg"
          alt=""
          width={72}
          height={72}
          className="sf-float shrink-0"
        />
        <p className="mt-3 font-story text-xl italic text-story-ink">
          Sparkle is writing the next scene...
        </p>
        <WritingDots />
      </div>
      <div className="mt-7 flex justify-center">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border-2 border-story-rule px-5 py-2 font-bold text-story-sepia transition hover:border-story-sepia hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          Cancel
        </button>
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
      className="mt-8 overflow-hidden rounded-lg border-2 border-indigo-200 bg-white shadow-md"
    >
      <div className="border-b border-indigo-100 bg-indigo-50 px-6 py-4 sm:px-9">
        <p className="text-sm font-bold uppercase text-indigo-600">
          Following your choice
        </p>
        <p className="mt-1 [overflow-wrap:anywhere] font-display text-xl font-bold text-indigo-950">
          {choiceLabel}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-9">
        <div className="flex items-center gap-4">
          <Image
            src="/illustrations/mascot.svg"
            alt=""
            width={72}
            height={72}
            className="sf-float shrink-0"
          />
          <div>
            <p className="font-display text-xl font-bold text-indigo-950">
              Sparkle is writing the next scene...
            </p>
            <WritingDots />
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border-2 border-indigo-200 px-5 py-2 font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          Cancel
        </button>
      </div>
    </article>
  );
}
