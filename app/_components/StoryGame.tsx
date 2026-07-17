"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getCategory, type StoryPart } from "../_lib/categories";

const cheers = [
  "Hi there! I'm Sparkle! Let's make a story together!",
  "Ooh, I can't wait to hear more!",
  "What a great answer!",
  "This story is going to be amazing!",
  "You're doing wonderfully!",
  "Ooh, exciting choice!",
  "I love it! Keep going!",
  "We're getting close to story time!",
  "Don't worry, every hero has fears!",
  "Almost there, brave storyteller!",
  "One of my favorites too!",
  "Last one — then it's story time!",
];

function StoryText({
  parts,
  answers,
}: {
  parts: StoryPart[];
  answers: Record<string, string>;
}) {
  return (
    <p className="whitespace-pre-line text-lg leading-9 text-slate-800 sm:text-xl">
      {parts.map((part, i) =>
        "text" in part ? (
          part.text
        ) : (
          <strong
            key={i}
            className="rounded-md bg-amber-100 px-1 font-bold text-amber-700"
          >
            {answers[part.field]?.trim()}
          </strong>
        )
      )}
    </p>
  );
}

export default function StoryGame({ slug }: { slug: string }) {
  const category = getCategory(slug)!;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);

  const questions = category.questions;
  const question = questions[step];
  const current = answers[question?.id] ?? "";
  const canContinue = current.trim().length > 0;

  function next() {
    if (!canContinue) return;
    if (step === questions.length - 1) {
      setFinished(true);
      window.scrollTo({ top: 0 });
    } else {
      setStep(step + 1);
    }
  }

  function restart() {
    setAnswers({});
    setStep(0);
    setFinished(false);
    window.scrollTo({ top: 0 });
  }

  if (finished) {
    return (
      <div className="flex-1 px-6 py-12">
        <main className="mx-auto w-full max-w-2xl">
          <p className="text-center font-display text-lg font-bold uppercase tracking-wide text-indigo-400">
            {category.emoji} {category.title}
          </p>
          <h1 className="mt-2 text-center font-display text-3xl font-bold text-indigo-950 sm:text-5xl">
            {category.storyTitle(answers)}
          </h1>
          <p className="mt-3 text-center text-slate-500">
            A story starring {answers.name?.trim()}
          </p>

          <div className="mt-10 space-y-10">
            {category.scenes.map((scene, i) => (
              <section
                key={i}
                className="overflow-hidden rounded-3xl bg-white shadow-md"
              >
                <div className="flex justify-center bg-sky-50 p-6">
                  <Image
                    src={scene.image}
                    alt={scene.alt}
                    width={480}
                    height={280}
                    className="h-auto max-h-64 w-auto rounded-2xl"
                  />
                </div>
                <div className="p-7 sm:p-9">
                  <StoryText parts={scene.parts} answers={answers} />
                </div>
              </section>
            ))}
          </div>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={restart}
              className="rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-indigo-950 shadow-md transition-colors hover:bg-amber-300"
            >
              🔄 Play again
            </button>
            <Link
              href="/"
              className="rounded-full border-2 border-indigo-300 px-8 py-3 text-center text-lg font-bold text-indigo-800 transition-colors hover:border-indigo-500 hover:bg-white"
            >
              🏰 Pick another adventure
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1 px-6 py-10">
      <main className="mx-auto w-full max-w-xl">
        <Link
          href="/"
          className="text-sm font-bold text-indigo-700 hover:underline"
        >
          ← All adventures
        </Link>

        <div className="mt-4 flex items-center gap-3">
          <span className="text-4xl">{category.emoji}</span>
          <div>
            <h1 className="font-display text-2xl font-bold text-indigo-950">
              {category.title}
            </h1>
            <p className="text-sm text-slate-500">
              Question {step + 1} of {questions.length}
            </p>
          </div>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white shadow-inner">
          <div
            className="h-full rounded-full bg-amber-400 transition-all duration-300"
            style={{ width: `${((step + 1) / questions.length) * 100}%` }}
          />
        </div>

        <div className="mt-8 flex items-end gap-3">
          <Image
            src="/illustrations/mascot.svg"
            alt="Sparkle the dragon"
            width={72}
            height={72}
            className="hidden shrink-0 sm:block"
          />
          <div className="relative rounded-2xl bg-indigo-100 px-4 py-2 text-sm font-semibold text-indigo-900">
            {cheers[step % cheers.length]}
            <span className="absolute -left-2 bottom-3 hidden h-0 w-0 border-y-8 border-r-8 border-y-transparent border-r-indigo-100 sm:block" />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          className="mt-4 rounded-3xl bg-white p-8 shadow-lg"
        >
          <label
            htmlFor="answer"
            className="block font-display text-xl font-bold text-indigo-950"
          >
            {question.prompt}
          </label>
          <input
            id="answer"
            key={question.id}
            type={question.type ?? "text"}
            min={question.type === "number" ? 1 : undefined}
            autoFocus
            autoComplete="off"
            value={current}
            onChange={(e) =>
              setAnswers({ ...answers, [question.id]: e.target.value })
            }
            placeholder={question.placeholder}
            className="mt-4 w-full rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-4 py-3 text-lg text-indigo-950 outline-none transition-colors placeholder:text-slate-400 focus:border-amber-400"
          />
          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="rounded-full px-5 py-2 font-bold text-slate-500 transition-colors enabled:hover:bg-slate-100 disabled:opacity-40"
            >
              ← Back
            </button>
            <button
              type="submit"
              disabled={!canContinue}
              className="rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-indigo-950 shadow-md transition-colors enabled:hover:bg-amber-300 disabled:opacity-40"
            >
              {step === questions.length - 1 ? "✨ Make my story!" : "Next →"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
