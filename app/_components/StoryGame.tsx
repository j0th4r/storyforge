"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getCategory } from "../_lib/categories";
import { renderTemplateStory, type Story } from "../_lib/story";
import { readFrames } from "../_lib/story-stream-reader";
import { highlightAnswers } from "../_lib/highlight";
import Confetti from "./Confetti";
import Reveal from "./Reveal";
import SceneImage from "./SceneImage";

type SceneImages = [string | null, string | null, string | null];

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

const writingMessages = [
  "Sparkle is writing your story… ✨",
  "Dipping the quill in stardust… 🖋️",
  "Sprinkling in a little magic… 🪄",
  "Painting the castle towers… 🏰",
  "Waking up the friendly dragons… 🐉",
  "Almost ready for story time… 📖",
];

function StoryText({
  text,
  answers,
}: {
  text: string;
  answers: Record<string, string>;
}) {
  const segments = highlightAnswers(text, answers);
  return (
    <p className="whitespace-pre-line text-lg leading-9 text-slate-800 sm:text-xl">
      {segments.map((seg, i) =>
        seg.highlight ? (
          <mark
            key={i}
            className="rounded-md bg-amber-100 px-1 font-bold text-amber-700"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </p>
  );
}

export default function StoryGame({ slug }: { slug: string }) {
  const category = getCategory(slug)!;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<"questions" | "writing" | "story">(
    "questions"
  );
  const [story, setStory] = useState<Story | null>(null);
  const [sceneImages, setSceneImages] = useState<SceneImages>([
    null,
    null,
    null,
  ]);
  const [writingMsg, setWritingMsg] = useState(0);

  useEffect(() => {
    if (phase !== "writing") return;
    const id = setInterval(() => {
      setWritingMsg((i) => (i + 1) % writingMessages.length);
    }, 2200);
    return () => clearInterval(id);
  }, [phase]);

  const questions = category.questions;
  const question = questions[step];
  const current = answers[question?.id] ?? "";
  const canContinue = current.trim().length > 0;

  async function finish() {
    setWritingMsg(0);
    setPhase("writing");
    setSceneImages([null, null, null]);
    window.scrollTo({ top: 0 });

    // The text frame flips us into the story view (generated story, or the
    // template on the fallback signal). Later image frames crossfade bespoke
    // art over each scene's static SVG. settle() guards a single text handoff.
    let settled = false;
    const settle = (generated: Story | null) => {
      if (settled) return;
      settled = true;
      setStory(generated ?? renderTemplateStory(category, answers));
      setPhase("story");
    };

    try {
      const res = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: slug, answers }),
      });
      if (!res.ok || !res.body) {
        settle(null);
        return;
      }
      for await (const frame of readFrames(res.body)) {
        if (frame.type === "text") {
          settle("story" in frame ? frame.story : null);
        } else if (frame.type === "image") {
          setSceneImages((prev) => {
            const next = [...prev] as SceneImages;
            next[frame.index] = frame.dataUri;
            return next;
          });
        }
      }
      settle(null);
    } catch {
      settle(null);
    }
  }

  function next() {
    if (!canContinue) return;
    if (step === questions.length - 1) {
      void finish();
    } else {
      setStep(step + 1);
    }
  }

  function restart() {
    setAnswers({});
    setStep(0);
    setStory(null);
    setSceneImages([null, null, null]);
    setPhase("questions");
    window.scrollTo({ top: 0 });
  }

  if (phase === "writing") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="text-center">
          <Image
            src="/illustrations/mascot.svg"
            alt="Sparkle the dragon"
            width={120}
            height={120}
            className="sf-float mx-auto"
          />
          <p
            key={writingMsg}
            className="sf-pop-in mt-6 font-display text-2xl font-bold text-indigo-950"
          >
            {writingMessages[writingMsg]}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {writingMessages.map((_, i) => (
              <span
                key={i}
                className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                  i === writingMsg ? "bg-amber-400" : "bg-indigo-200"
                }`}
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (phase === "story" && story) {
    return (
      <div className="flex-1 px-6 py-12">
        <Confetti />
        <main className="mx-auto w-full max-w-2xl">
          <p
            className="sf-fade-up text-center font-display text-lg font-bold uppercase tracking-wide text-indigo-400"
            style={{ animationDelay: "80ms" }}
          >
            {category.emoji} {category.title}
          </p>
          <h1 className="sf-title-pop mt-2 text-center font-display text-3xl font-bold text-indigo-950 sm:text-5xl">
            {story.title}
          </h1>
          <p
            className="sf-fade-up mt-3 text-center text-slate-500"
            style={{ animationDelay: "320ms" }}
          >
            A story starring {answers.name?.trim()}
          </p>

          <div className="mt-10 space-y-10">
            {story.scenes.map((sceneText, i) => (
              <Reveal key={i} delay={i === 0 ? 400 : 0}>
                <section className="group overflow-hidden rounded-3xl bg-white shadow-md">
                  <SceneImage
                    svgSrc={category.scenes[i].image}
                    alt={category.scenes[i].alt}
                    bespoke={sceneImages[i]}
                  />
                  <div className="p-7 sm:p-9">
                    <StoryText text={sceneText} answers={answers} />
                  </div>
                </section>
              </Reveal>
            ))}
          </div>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={() => void finish()}
              className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-indigo-950 shadow-md transition-[transform,background-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/50 active:translate-y-0 active:scale-95"
            >
              <span className="relative z-10">✨ Tell it again!</span>
              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                <span className="sf-sheen absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/60 to-transparent" />
              </span>
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -top-1.5 left-6 h-3 w-3 bg-white"
              />
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -bottom-1 right-9 h-2.5 w-2.5 bg-amber-100"
                style={{ animationDelay: "160ms" }}
              />
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -right-1.5 top-2 h-2 w-2 bg-white"
                style={{ animationDelay: "320ms" }}
              />
            </button>
            <button
              onClick={restart}
              className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-full border-2 border-indigo-300 px-8 py-3 text-lg font-bold text-indigo-800 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-indigo-500 hover:bg-white hover:shadow-md hover:shadow-indigo-300/50 active:translate-y-0 active:scale-95"
            >
              <span className="relative z-10">🔄 Play again</span>
              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                <span className="sf-sheen absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-indigo-200/50 to-transparent" />
              </span>
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -top-1.5 right-6 h-2.5 w-2.5 bg-indigo-400"
              />
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -bottom-1 left-8 h-2 w-2 bg-amber-400"
                style={{ animationDelay: "220ms" }}
              />
            </button>
            <Link
              href="/"
              className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-full border-2 border-indigo-300 px-8 py-3 text-lg font-bold text-indigo-800 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-indigo-500 hover:bg-white hover:shadow-md hover:shadow-indigo-300/50 active:translate-y-0 active:scale-95"
            >
              <span className="relative z-10">🏰 Pick another adventure</span>
              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                <span className="sf-sheen absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-indigo-200/50 to-transparent" />
              </span>
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -top-1.5 right-6 h-2.5 w-2.5 bg-indigo-400"
              />
              <span
                aria-hidden="true"
                className="sf-star pointer-events-none absolute -bottom-1 left-8 h-2 w-2 bg-amber-400"
                style={{ animationDelay: "220ms" }}
              />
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
            className="relative h-full overflow-hidden rounded-full bg-amber-400 transition-[width] duration-500 ease-out"
            style={{ width: `${((step + 1) / questions.length) * 100}%` }}
          >
            <span className="sf-shimmer absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/70 to-transparent" />
          </div>
        </div>

        <div className="mt-8 flex items-end gap-3">
          <Image
            src="/illustrations/mascot.svg"
            alt="Sparkle the dragon"
            width={72}
            height={72}
            className="sf-float hidden shrink-0 sm:block"
          />
          <div className="relative rounded-2xl bg-indigo-100 px-4 py-2 text-sm font-semibold text-indigo-900">
            <span key={step} className="sf-pop-in inline-block">
              {cheers[step % cheers.length]}
            </span>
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
          <div key={question.id} className="sf-pop-in">
            <label
              htmlFor="answer"
              className="block font-display text-xl font-bold text-indigo-950"
            >
              {question.prompt}
            </label>
            <input
              id="answer"
              type={question.type ?? "text"}
              min={question.type === "number" ? 1 : undefined}
              autoFocus
              autoComplete="off"
              value={current}
              onChange={(e) =>
                setAnswers({ ...answers, [question.id]: e.target.value })
              }
              placeholder={question.placeholder}
              className="mt-4 w-full rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-4 py-3 text-lg text-indigo-950 outline-none transition-[border-color,box-shadow,transform] duration-200 ease-out placeholder:text-slate-400 focus:scale-[1.01] focus:border-amber-400 focus:shadow-[0_0_0_4px_rgba(251,191,36,0.2)]"
            />
          </div>
          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="rounded-full px-5 py-2 font-bold text-slate-500 transition-colors enabled:hover:bg-slate-100 enabled:active:scale-95 disabled:opacity-40"
            >
              ← Back
            </button>
            <button
              type="submit"
              disabled={!canContinue}
              className="rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-indigo-950 shadow-md transition-[transform,background-color,box-shadow] duration-200 ease-out enabled:hover:-translate-y-0.5 enabled:hover:bg-amber-300 enabled:hover:shadow-lg enabled:active:translate-y-0 enabled:active:scale-95 disabled:opacity-40"
            >
              {step === questions.length - 1 ? "✨ Make my story!" : "Next →"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
