"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  createOpeningStory,
  deleteBranch,
  getActivePath,
  getGenerationLimitStatus,
  linkConclusion,
  linkCustomContinuation,
  linkSuggestedContinuation,
  navigateToNode,
  PATH_SCENE_LIMIT,
  rewriteLeafScene,
  TREE_NODE_LIMIT,
  type BranchingStory,
  type StoryChoice,
} from "../_lib/branching-story";
import { getCategory } from "../_lib/categories";
import { highlightAnswers } from "../_lib/highlight";
import {
  loadStory,
  readStoryLibrary,
  replaceStory,
  saveNewStory,
  STORY_LIBRARY_LIMIT,
  type SaveStoryResult,
} from "../_lib/story-library";
import {
  parseConclusionGenerationResult,
  parseContinuationGenerationResult,
  parseOpeningGenerationResult,
  parseRewriteGenerationResult,
  type ConclusionGenerationResult,
  type ContinuationGenerationResult,
  type OpeningGenerationResult,
  type RewriteGenerationResult,
} from "../_lib/story-generation";
import { getStoryIllustration } from "../_lib/story-illustrations";
import Confetti from "./Confetti";
import StoryChoices from "./StoryChoices";
import StoryPaths from "./StoryPaths";

type Phase =
  | "questions"
  | "writing"
  | "generation-error"
  | "restoring"
  | "recovery"
  | "library-full"
  | "story";

type InlineGenerationState =
  | { status: "idle" }
  | {
      status: "pending";
      kind: "suggested";
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
    }
  | {
      status: "pending";
      kind: "custom";
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
    }
  | {
      status: "pending";
      kind: "finish";
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
    }
  | {
      status: "error";
      kind: "suggested";
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
      message: string;
    }
  | {
      status: "error";
      kind: "custom";
      isSafetyRejection: boolean;
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
      message: string;
    }
  | {
      status: "error";
      kind: "finish";
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
      message: string;
    };

type RewriteGenerationState =
  | { status: "idle" }
  | { status: "pending"; nodeId: string }
  | { status: "error"; nodeId: string; message: string };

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
  "Last one - then it's story time!",
];

const writingMessages = [
  "Sparkle is writing your opening...",
  "Dipping the quill in stardust...",
  "Sprinkling in a little magic...",
  "Painting the castle towers...",
  "Waking up the friendly dragons...",
  "Almost ready for story time...",
];

function StoryText({
  text,
  answers,
}: {
  text: string;
  answers: Readonly<Record<string, string>>;
}) {
  const segments = highlightAnswers(text, answers);
  return (
    <p className="whitespace-pre-line text-lg leading-9 text-slate-800 sm:text-xl">
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark
            key={index}
            className="rounded-md bg-amber-100 px-1 font-bold text-amber-700"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </p>
  );
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback for browsers/origins without a secure context (e.g. plain-http
  // LAN access on a shared tablet), where crypto.randomUUID is unavailable.
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10, 16).join(""),
  ].join("-");
}

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isLibraryFull(storage: Storage | null): boolean {
  if (!storage) return false;
  const library = readStoryLibrary(storage);
  return library.ok && library.stories.length >= STORY_LIBRARY_LIMIT;
}

function storageWarningFor(result: SaveStoryResult): string | null {
  if (result.ok) return null;
  if (result.reason === "limit-reached") {
    return "This story is open, but it could not be saved because My Stories is full.";
  }
  // The generic "changes may not survive a refresh" warning is intentionally
  // hidden — it reads as scary/confusing to the kids using the app.
  return null;
}

function generationErrorMessage(payload: unknown, fallback: string): string {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "object" &&
    payload.error !== null &&
    "message" in payload.error &&
    typeof payload.error.message === "string"
  ) {
    return payload.error.message;
  }
  return fallback;
}

function isSafetyRejectionPayload(payload: unknown): boolean {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "object" &&
    payload.error !== null &&
    "code" in payload.error &&
    payload.error.code === "safety-rejection"
  );
}

function PendingScene({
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
            <div aria-hidden="true" className="mt-3 flex gap-2">
              <span className="sf-pending-dot h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="sf-pending-dot h-2.5 w-2.5 rounded-full bg-sky-400 [animation-delay:160ms]" />
              <span className="sf-pending-dot h-2.5 w-2.5 rounded-full bg-rose-400 [animation-delay:320ms]" />
            </div>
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

export default function StoryGame({
  slug,
  initialStoryId,
}: {
  slug: string;
  initialStoryId?: string | null;
}) {
  const router = useRouter();
  const category = getCategory(slug)!;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // Starts on "questions" (or "restoring" for a saved-story link) so the
  // server-rendered tree and the first client render always match. Whether
  // the library is actually full can only be known after mount, since it
  // depends on localStorage; see the effect below.
  const [phase, setPhase] = useState<Phase>(() =>
    initialStoryId !== undefined ? "restoring" : "questions"
  );
  const [story, setStory] = useState<BranchingStory | null>(null);
  const [writingMessage, setWritingMessage] = useState(0);
  const [generationError, setGenerationError] = useState("");
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [inlineGeneration, setInlineGeneration] =
    useState<InlineGenerationState>({ status: "idle" });
  const [rewriteGeneration, setRewriteGeneration] =
    useState<RewriteGenerationState>({ status: "idle" });
  // `key` is bumped on every announcement, including repeats of the same
  // text, so the sr-only live region always changes and screen readers
  // re-announce even when two consecutive messages happen to read the same.
  const [storyStatus, setStoryStatusState] = useState<{
    text: string;
    key: number;
  }>({ text: "", key: 0 });
  const [newSceneId, setNewSceneId] = useState<string | null>(null);
  const [navigatedSceneId, setNavigatedSceneId] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  // Label of the path most recently removed via Story Paths, while it can
  // still be brought back with "Bring it back".
  const [removedPathLabel, setRemovedPathLabel] = useState<string | null>(
    null
  );
  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const inMemoryStoryIdRef = useRef<string | null>(null);
  const phaseHeadingRef = useRef<HTMLHeadingElement>(null);
  const newSceneRef = useRef<HTMLElement>(null);
  const navigatedSceneRef = useRef<HTMLElement>(null);
  // Snapshot of the story tree just before the last path removal, held only
  // in memory. The tree is a plain object, so undo is just restoring this.
  const preRemovalStoryRef = useRef<BranchingStory | null>(null);

  const questions = category.questions;
  const question = questions[step];
  const currentAnswer = answers[question?.id] ?? "";
  const canContinue = currentAnswer.trim().length > 0;

  function announce(text: string) {
    setStoryStatusState((current) => ({ text, key: current.key + 1 }));
  }

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (initialStoryId !== undefined) return;
    // Deferred like the story-restoration effect below: reading localStorage
    // during the commit itself would trigger cascading renders in the same
    // pass. Only ever needed once, right after mount; resetToQuestions
    // re-checks this itself when the child starts a new story.
    const id = window.setTimeout(() => {
      if (isLibraryFull(getStorage())) setPhase("library-full");
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!celebrate) return;
    const id = window.setTimeout(() => setCelebrate(false), 3200);
    return () => window.clearTimeout(id);
  }, [celebrate]);

  useEffect(() => {
    if (phase !== "writing") return;
    const id = window.setInterval(() => {
      setWritingMessage((current) => (current + 1) % writingMessages.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (
      phase === "restoring" ||
      phase === "writing" ||
      phase === "generation-error" ||
      phase === "recovery" ||
      phase === "library-full"
    ) {
      phaseHeadingRef.current?.focus();
    }
  }, [phase]);

  useEffect(() => {
    if (!newSceneId || story?.currentNodeId !== newSceneId) return;

    const id = window.requestAnimationFrame(() => {
      const target = newSceneRef.current;
      if (!target) return;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
      target.focus({ preventScroll: true });
      setNewSceneId(null);
    });
    return () => window.cancelAnimationFrame(id);
  }, [newSceneId, story?.currentNodeId]);

  useEffect(() => {
    if (!navigatedSceneId || story?.currentNodeId !== navigatedSceneId) return;

    const id = window.requestAnimationFrame(() => {
      const target = navigatedSceneRef.current;
      if (!target) return;
      target.scrollIntoView({ behavior: "auto", block: "start" });
      target.focus({ preventScroll: true });
      setNavigatedSceneId(null);
    });
    return () => window.cancelAnimationFrame(id);
  }, [navigatedSceneId, story?.currentNodeId]);

  useEffect(() => {
    if (initialStoryId === undefined) {
      return;
    }
    if (inMemoryStoryIdRef.current === initialStoryId) return;

    const id = window.setTimeout(() => {
      if (
        initialStoryId === null ||
        initialStoryId.trim().length === 0
      ) {
        setRecoveryMessage("That saved story link is not valid.");
        setPhase("recovery");
        return;
      }

      const storage = getStorage();
      if (!storage) {
        setRecoveryMessage(
          "My Stories cannot be opened in this browser right now."
        );
        setPhase("recovery");
        return;
      }

      const result = loadStory(storage, initialStoryId);
      if (!result.ok) {
        setRecoveryMessage(
          "My Stories could not be read, but you can start a new adventure."
        );
        setPhase("recovery");
        return;
      }
      if (!result.story || result.story.category !== slug) {
        setRecoveryMessage("That saved story was not found on this device.");
        setPhase("recovery");
        return;
      }

      inMemoryStoryIdRef.current = result.story.id;
      setStory(result.story);
      setAnswers({ ...result.story.answers });
      setInlineGeneration({ status: "idle" });
      setRewriteGeneration({ status: "idle" });
      announce("");
      setNewSceneId(null);
      setNavigatedSceneId(null);
      setPhase("story");
    }, 0);
    return () => window.clearTimeout(id);
  }, [initialStoryId, slug]);

  function resetToQuestions() {
    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    inMemoryStoryIdRef.current = null;
    setAnswers({});
    setStep(0);
    setStory(null);
    setWritingMessage(0);
    setGenerationError("");
    setStorageWarning(null);
    setRecoveryMessage("");
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce("");
    setNewSceneId(null);
    setNavigatedSceneId(null);
    router.replace(`/play/${slug}`, { scroll: false });
    window.scrollTo({ top: 0 });
    setPhase(isLibraryFull(getStorage()) ? "library-full" : "questions");
    preRemovalStoryRef.current = null;
    setRemovedPathLabel(null);
  }

  function returnToQuestions() {
    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setGenerationError("");
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce("");
    setNewSceneId(null);
    setNavigatedSceneId(null);
    setPhase("questions");
    setStep(questions.length - 1);
    window.scrollTo({ top: 0 });
  }

  function normalizedAnswers(
    source: Record<string, string> = answers
  ): Record<string, string> {
    return Object.fromEntries(
      questions.map((item) => [item.id, source[item.id]?.trim() ?? ""])
    );
  }

  async function generateOpening(
    submittedAnswers: Record<string, string> = answers
  ) {
    if (isLibraryFull(getStorage())) {
      setPhase("library-full");
      return;
    }

    const lockedAnswers = normalizedAnswers(submittedAnswers);
    const runId = ++runIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const isCurrent = () => runIdRef.current === runId;

    setWritingMessage(0);
    setGenerationError("");
    setStorageWarning(null);
    setPhase("writing");
    window.scrollTo({ top: 0 });

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: slug,
          operation: "opening",
          answers: lockedAnswers,
          activePath: [],
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json();
      if (!isCurrent()) return;

      const generated = response.ok
        ? parseOpeningGenerationResult(payload)
        : null;
      if (!generated) {
        setGenerationError(
          generationErrorMessage(
            payload,
            "Sparkle lost the story thread. Please try again."
          )
        );
        setPhase("generation-error");
        return;
      }

      const nextStory = buildOpeningStory(generated, lockedAnswers);
      const storage = getStorage();
      const saveResult = storage
        ? saveNewStory(storage, nextStory)
        : ({ ok: false, reason: "write-failed" } as const);

      inMemoryStoryIdRef.current = nextStory.id;
      setAnswers(lockedAnswers);
      setStory(nextStory);
      setStorageWarning(storageWarningFor(saveResult));
      setInlineGeneration({ status: "idle" });
      setRewriteGeneration({ status: "idle" });
      announce("Your opening scene is ready.");
      setNewSceneId(null);
      setNavigatedSceneId(null);
      setPhase("story");
      router.replace(`/play/${slug}?story=${encodeURIComponent(nextStory.id)}`, {
        scroll: false,
      });
      window.scrollTo({ top: 0 });
    } catch (error) {
      if (
        !isCurrent() ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      setGenerationError(
        "Sparkle lost the story thread. Please check your connection and try again."
      );
      setPhase("generation-error");
    } finally {
      if (isCurrent()) {
        abortRef.current = null;
      }
    }
  }

  function buildOpeningStory(
    generated: OpeningGenerationResult,
    lockedAnswers: Record<string, string>
  ): BranchingStory {
    const now = new Date().toISOString();
    return createOpeningStory({
      storyId: newId(),
      rootNodeId: newId(),
      choiceIds: [newId(), newId()],
      category: slug,
      title: generated.title,
      answers: lockedAnswers,
      scene: {
        text: generated.scene.text,
        mapLabel: generated.scene.mapLabel,
        suggestions: generated.scene.suggestions,
      },
      now,
    });
  }

  async function generateContinuation(
    parentNodeId: string,
    choiceId: string
  ) {
    if (
      !story ||
      inlineGeneration.status === "pending" ||
      rewriteGeneration.status === "pending"
    ) {
      return;
    }

    const baseStory = story;
    const parent = baseStory.nodes[parentNodeId];
    const choice = parent?.choices.find((item) => item.id === choiceId);
    const activePath = getActivePath(baseStory, parentNodeId);
    const limitStatus = getGenerationLimitStatus(baseStory, parentNodeId);
    if (
      !parent ||
      parent.isEnding ||
      baseStory.currentNodeId !== parentNodeId ||
      !choice ||
      choice.source !== "suggested" ||
      choice.childId ||
      !activePath ||
      !limitStatus?.canContinue
    ) {
      return;
    }

    const runId = ++runIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const isCurrent = () =>
      runIdRef.current === runId &&
      inMemoryStoryIdRef.current === baseStory.id;
    const requestState = {
      parentNodeId,
      choiceId,
      choiceLabel: choice.label,
    };

    announce(`Sparkle is writing the next scene after: ${choice.label}.`);
    setNewSceneId(null);
    setInlineGeneration({ status: "pending", kind: "suggested", ...requestState });

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: baseStory.category,
          operation: "continuation",
          answers: baseStory.answers,
          activePath: activePath.map((scene) => ({
            text: scene.text,
            mapLabel: scene.mapLabel,
            normalizedDecision: scene.incomingDecision,
            isEnding: scene.isEnding,
          })),
          selectedChoice: {
            label: choice.label,
            source: "suggested",
          },
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json();
      if (!isCurrent()) return;

      const generated = response.ok
        ? parseContinuationGenerationResult(payload)
        : null;
      if (!generated) {
        setInlineGeneration({
          status: "error",
          kind: "suggested",
          ...requestState,
          message: generationErrorMessage(
            payload,
            "Sparkle lost the story thread. Please try that choice again."
          ),
        });
        return;
      }

      appendSuggestedContinuation(baseStory, generated, requestState);
    } catch (error) {
      if (
        !isCurrent() ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      setInlineGeneration({
        status: "error",
        kind: "suggested",
        ...requestState,
        message:
          "Sparkle lost the story thread. Please check your connection and try that choice again.",
      });
    } finally {
      if (isCurrent()) abortRef.current = null;
    }
  }

  function appendSuggestedContinuation(
    baseStory: BranchingStory,
    generated: ContinuationGenerationResult,
    requestState: {
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
    }
  ) {
    const childNodeId = newId();
    const linked = linkSuggestedContinuation(baseStory, {
      parentNodeId: requestState.parentNodeId,
      choiceId: requestState.choiceId,
      childNodeId,
      childChoiceIds: [newId(), newId()],
      scene: generated.scene,
      now: new Date().toISOString(),
    });
    if (!linked.ok) {
      setInlineGeneration({
        status: "error",
        kind: "suggested",
        ...requestState,
        message:
          "That part of the story changed before Sparkle finished. Please choose again.",
      });
      return;
    }

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, linked.story)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(linked.story);
    setStorageWarning(storageWarningFor(saveResult));
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce(`New scene added: ${generated.scene.mapLabel}.`);
    setNewSceneId(childNodeId);
    setNavigatedSceneId(null);
  }

  async function generateCustomContinuation(
    parentNodeId: string,
    rawLabel: string
  ) {
    if (
      !story ||
      inlineGeneration.status === "pending" ||
      rewriteGeneration.status === "pending"
    ) {
      return;
    }

    const baseStory = story;
    const parent = baseStory.nodes[parentNodeId];
    const activePath = getActivePath(baseStory, parentNodeId);
    const limitStatus = getGenerationLimitStatus(baseStory, parentNodeId);
    const label = rawLabel.trim();
    if (
      !parent ||
      parent.isEnding ||
      baseStory.currentNodeId !== parentNodeId ||
      !activePath ||
      !limitStatus?.canContinue ||
      label.length === 0 ||
      label.length > 160
    ) {
      return;
    }

    const runId = ++runIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const isCurrent = () =>
      runIdRef.current === runId &&
      inMemoryStoryIdRef.current === baseStory.id;
    const choiceId = newId();
    const requestState = {
      parentNodeId,
      choiceId,
      choiceLabel: label,
    };

    announce(`Sparkle is writing the next scene after your idea: ${label}.`);
    setNewSceneId(null);
    setInlineGeneration({ status: "pending", kind: "custom", ...requestState });

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: baseStory.category,
          operation: "continuation",
          answers: baseStory.answers,
          activePath: activePath.map((scene) => ({
            text: scene.text,
            mapLabel: scene.mapLabel,
            normalizedDecision: scene.incomingDecision,
            isEnding: scene.isEnding,
          })),
          selectedChoice: {
            label,
            source: "custom",
          },
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json();
      if (!isCurrent()) return;

      const generated = response.ok
        ? parseContinuationGenerationResult(payload)
        : null;
      if (!generated) {
        const isSafetyRejection = !response.ok && isSafetyRejectionPayload(payload);
        setInlineGeneration({
          status: "error",
          kind: "custom",
          isSafetyRejection,
          ...requestState,
          message: generationErrorMessage(
            payload,
            "Sparkle lost the story thread. Please try that idea again."
          ),
        });
        return;
      }

      appendCustomContinuation(baseStory, generated, requestState);
    } catch (error) {
      if (
        !isCurrent() ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      setInlineGeneration({
        status: "error",
        kind: "custom",
        isSafetyRejection: false,
        ...requestState,
        message:
          "Sparkle lost the story thread. Please check your connection and try that idea again.",
      });
    } finally {
      if (isCurrent()) abortRef.current = null;
    }
  }

  function appendCustomContinuation(
    baseStory: BranchingStory,
    generated: ContinuationGenerationResult,
    requestState: {
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
    }
  ) {
    const childNodeId = newId();
    const linked = linkCustomContinuation(baseStory, {
      parentNodeId: requestState.parentNodeId,
      choiceId: requestState.choiceId,
      childNodeId,
      childChoiceIds: [newId(), newId()],
      scene: generated.scene,
      now: new Date().toISOString(),
    });
    if (!linked.ok) {
      setInlineGeneration({
        status: "error",
        kind: "custom",
        isSafetyRejection: false,
        ...requestState,
        message:
          "That part of the story changed before Sparkle finished. Please choose again.",
      });
      return;
    }

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, linked.story)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(linked.story);
    setStorageWarning(storageWarningFor(saveResult));
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce(`New scene added: ${generated.scene.mapLabel}.`);
    setNewSceneId(childNodeId);
    setNavigatedSceneId(null);
  }

  async function generateConclusion(parentNodeId: string) {
    if (
      !story ||
      inlineGeneration.status === "pending" ||
      rewriteGeneration.status === "pending"
    ) {
      return;
    }

    const baseStory = story;
    const parent = baseStory.nodes[parentNodeId];
    const activePath = getActivePath(baseStory, parentNodeId);
    const limitStatus = getGenerationLimitStatus(baseStory, parentNodeId);
    if (
      !parent ||
      parent.isEnding ||
      baseStory.currentNodeId !== parentNodeId ||
      !activePath ||
      !limitStatus?.canFinish ||
      parent.choices.some((choice) => choice.source === "finish")
    ) {
      return;
    }

    const runId = ++runIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const isCurrent = () =>
      runIdRef.current === runId &&
      inMemoryStoryIdRef.current === baseStory.id;
    const choiceId = newId();
    const requestState = {
      parentNodeId,
      choiceId,
      choiceLabel: "Finish this adventure",
    };

    announce("Sparkle is writing the ending.");
    setNewSceneId(null);
    setInlineGeneration({ status: "pending", kind: "finish", ...requestState });

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: baseStory.category,
          operation: "conclusion",
          answers: baseStory.answers,
          activePath: activePath.map((scene) => ({
            text: scene.text,
            mapLabel: scene.mapLabel,
            normalizedDecision: scene.incomingDecision,
            isEnding: scene.isEnding,
          })),
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json();
      if (!isCurrent()) return;

      const generated = response.ok
        ? parseConclusionGenerationResult(payload)
        : null;
      if (!generated) {
        setInlineGeneration({
          status: "error",
          kind: "finish",
          ...requestState,
          message: generationErrorMessage(
            payload,
            "Sparkle lost the story thread. Please try finishing again."
          ),
        });
        return;
      }

      appendConclusion(baseStory, generated, requestState);
    } catch (error) {
      if (
        !isCurrent() ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      setInlineGeneration({
        status: "error",
        kind: "finish",
        ...requestState,
        message:
          "Sparkle lost the story thread. Please check your connection and try finishing again.",
      });
    } finally {
      if (isCurrent()) abortRef.current = null;
    }
  }

  function appendConclusion(
    baseStory: BranchingStory,
    generated: ConclusionGenerationResult,
    requestState: {
      parentNodeId: string;
      choiceId: string;
      choiceLabel: string;
    }
  ) {
    const childNodeId = newId();
    const linked = linkConclusion(baseStory, {
      parentNodeId: requestState.parentNodeId,
      choiceId: requestState.choiceId,
      childNodeId,
      scene: generated.scene,
      now: new Date().toISOString(),
    });
    if (!linked.ok) {
      setInlineGeneration({
        status: "error",
        kind: "finish",
        ...requestState,
        message:
          "That part of the story changed before Sparkle finished. Please try again.",
      });
      return;
    }

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, linked.story)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(linked.story);
    setStorageWarning(storageWarningFor(saveResult));
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce(`Your adventure reached an ending: ${generated.scene.mapLabel}.`);
    setNewSceneId(childNodeId);
    setNavigatedSceneId(null);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!reducedMotion) setCelebrate(true);
  }

  async function generateRewrite(nodeId: string) {
    if (
      !story ||
      inlineGeneration.status === "pending" ||
      rewriteGeneration.status === "pending"
    ) {
      return;
    }

    const baseStory = story;
    const node = baseStory.nodes[nodeId];
    const activePath = getActivePath(baseStory, nodeId);
    const limitStatus = getGenerationLimitStatus(baseStory, nodeId);
    if (
      !node ||
      node.isEnding ||
      node.choices.some((choice) => choice.childId) ||
      !activePath ||
      !limitStatus?.canRewrite
    ) {
      return;
    }

    const runId = ++runIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const isCurrent = () =>
      runIdRef.current === runId &&
      inMemoryStoryIdRef.current === baseStory.id;

    announce("Sparkle is rewriting this scene.");
    setNewSceneId(null);
    setRewriteGeneration({ status: "pending", nodeId });

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: baseStory.category,
          operation: "rewrite",
          answers: baseStory.answers,
          activePath: activePath.map((scene) => ({
            text: scene.text,
            mapLabel: scene.mapLabel,
            normalizedDecision: scene.incomingDecision,
            isEnding: scene.isEnding,
          })),
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json();
      if (!isCurrent()) return;

      const generated = response.ok
        ? parseRewriteGenerationResult(payload)
        : null;
      if (!generated) {
        setRewriteGeneration({
          status: "error",
          nodeId,
          message: generationErrorMessage(
            payload,
            "Sparkle lost the story thread. Please try rewriting again."
          ),
        });
        return;
      }

      appendRewrite(baseStory, nodeId, generated);
    } catch (error) {
      if (
        !isCurrent() ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      setRewriteGeneration({
        status: "error",
        nodeId,
        message:
          "Sparkle lost the story thread. Please check your connection and try rewriting again.",
      });
    } finally {
      if (isCurrent()) abortRef.current = null;
    }
  }

  function appendRewrite(
    baseStory: BranchingStory,
    nodeId: string,
    generated: RewriteGenerationResult
  ) {
    const rewritten = rewriteLeafScene(baseStory, {
      nodeId,
      choiceIds: [newId(), newId()],
      scene: generated.scene,
      now: new Date().toISOString(),
    });
    if (!rewritten.ok) {
      setRewriteGeneration({
        status: "error",
        nodeId,
        message:
          "That scene changed before Sparkle finished. Please try again.",
      });
      return;
    }

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, rewritten.story)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(rewritten.story);
    setStorageWarning(storageWarningFor(saveResult));
    setRewriteGeneration({ status: "idle" });
    announce(`Scene rewritten: ${generated.scene.mapLabel}.`);
  }

  function retryRewrite() {
    if (rewriteGeneration.status !== "error") return;
    void generateRewrite(rewriteGeneration.nodeId);
  }

  function cancelInlineGeneration() {
    if (inlineGeneration.status !== "pending") return;
    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setInlineGeneration({ status: "idle" });
    announce("Generation cancelled. You can choose again.");
  }

  function cancelRewrite() {
    if (rewriteGeneration.status !== "pending") return;
    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setRewriteGeneration({ status: "idle" });
    announce("Rewrite cancelled. The original scene is unchanged.");
  }

  function chooseSuggestion(choice: StoryChoice) {
    if (!story) return;
    if (choice.childId) {
      navigateStory(choice.childId);
      return;
    }
    void generateContinuation(story.currentNodeId, choice.id);
  }

  function submitCustomChoice(label: string) {
    if (!story) return;
    void generateCustomContinuation(story.currentNodeId, label);
  }

  function finishAdventure() {
    if (!story) return;
    const currentNode = story.nodes[story.currentNodeId];
    const existingFinish = currentNode?.choices.find(
      (choice) => choice.source === "finish"
    );
    if (existingFinish?.childId) {
      navigateStory(existingFinish.childId);
      return;
    }
    void generateConclusion(story.currentNodeId);
  }

  function removeStoryPath(nodeId: string) {
    if (!story) return;

    const removedLabel = story.nodes[nodeId]?.mapLabel;
    const removed = deleteBranch(story, nodeId, new Date().toISOString());
    if (!removed.ok) return;

    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, removed.story)
      : ({ ok: false, reason: "write-failed" } as const);

    const destination = removed.story.nodes[removed.story.currentNodeId];

    // Hold the pre-removal snapshot so the child can bring the path straight
    // back; the story tree is a plain object, so restoring is just swapping
    // state and storage back to it. Cleared on the next remove/restore/nav.
    preRemovalStoryRef.current = story;
    setRemovedPathLabel(removedLabel ?? null);
    setStory(removed.story);
    setStorageWarning(storageWarningFor(saveResult));
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce(
      removed.story.currentNodeId !== story.currentNodeId
        ? `Path removed. Now reading: ${destination?.mapLabel ?? ""}.`
        : "Path removed."
    );
    setNewSceneId(null);
    setNavigatedSceneId(
      removed.story.currentNodeId !== story.currentNodeId
        ? removed.story.currentNodeId
        : null
    );
  }

  function restoreStoryPath() {
    const previous = preRemovalStoryRef.current;
    if (!previous) return;

    preRemovalStoryRef.current = null;
    setRemovedPathLabel(null);

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, previous)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(previous);
    setStorageWarning(storageWarningFor(saveResult));
    announce("Path restored.");
  }

  function navigateStory(nodeId: string) {
    if (!story) return;
    const destination = story.nodes[nodeId];
    if (!destination) return;

    const navigated = navigateToNode(story, nodeId, new Date().toISOString());
    if (!navigated.ok) {
      if (navigated.reason === "already-current") {
        announce(`You are at ${destination.mapLabel}.`);
      }
      return;
    }

    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, navigated.story)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(navigated.story);
    setStorageWarning(storageWarningFor(saveResult));
    setInlineGeneration({ status: "idle" });
    setRewriteGeneration({ status: "idle" });
    announce(`Now reading: ${destination.mapLabel}.`);
    setNewSceneId(null);
    setNavigatedSceneId(nodeId);
    // Undo only makes sense against the story as it was right after the
    // removal; once the child navigates elsewhere, drop the offer.
    preRemovalStoryRef.current = null;
    setRemovedPathLabel(null);
  }

  function retryContinuation() {
    if (inlineGeneration.status !== "error") return;
    if (inlineGeneration.kind === "custom") {
      void generateCustomContinuation(
        inlineGeneration.parentNodeId,
        inlineGeneration.choiceLabel
      );
      return;
    }
    void generateContinuation(
      inlineGeneration.parentNodeId,
      inlineGeneration.choiceId
    );
  }

  function retryFinish() {
    if (inlineGeneration.status !== "error" || inlineGeneration.kind !== "finish") {
      return;
    }
    void generateConclusion(inlineGeneration.parentNodeId);
  }

  function nextQuestion() {
    if (!canContinue) return;
    if (step === questions.length - 1) {
      void generateOpening();
    } else {
      setStep((current) => current + 1);
    }
  }

  function skipQuestion() {
    if (!question.skippable) return;
    // Leave the answer blank; normalizedAnswers already defaults a missing
    // answer to "", and the generator is instructed to invent something
    // fitting for any blank field rather than leaving a gap in the story.
    // Pass the updated answers explicitly to generateOpening rather than
    // relying on setAnswers to land before this render's closure reads it.
    const withSkip = { ...answers, [question.id]: "" };
    setAnswers(withSkip);
    if (step === questions.length - 1) {
      void generateOpening(withSkip);
    } else {
      setStep((current) => current + 1);
    }
  }

  if (phase === "restoring") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="text-center">
          <Image
            src="/illustrations/mascot.svg"
            alt=""
            width={104}
            height={104}
            className="sf-float mx-auto"
          />
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="mt-6 font-display text-2xl font-bold text-indigo-950 outline-none"
          >
            Opening your saved story...
          </h1>
          <p aria-live="polite" aria-busy="true" className="sr-only">
            Opening your saved story.
          </p>
        </main>
      </div>
    );
  }

  if (phase === "writing") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="text-center">
          <Image
            src="/illustrations/mascot.svg"
            alt=""
            width={120}
            height={120}
            className="sf-float mx-auto"
          />
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="mt-6 font-display text-2xl font-bold text-indigo-950 outline-none"
          >
            <span key={writingMessage} className="sf-pop-in inline-block">
              {writingMessages[writingMessage]}
            </span>
          </h1>
          <p aria-live="polite" aria-busy="true" className="sr-only">
            Sparkle is writing your story.
          </p>
          <div aria-hidden="true" className="mt-6 flex justify-center gap-2">
            {writingMessages.map((_, index) => (
              <span
                key={index}
                className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                  index === writingMessage ? "bg-amber-400" : "bg-indigo-200"
                }`}
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (phase === "generation-error") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="w-full max-w-lg text-center">
          <Image
            src="/illustrations/mascot.svg"
            alt=""
            width={104}
            height={104}
            className="mx-auto"
          />
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="mt-5 font-display text-3xl font-bold text-indigo-950 outline-none"
          >
            The story page needs another try
          </h1>
          <p role="alert" className="mt-3 text-lg text-slate-600">
            {generationError}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void generateOpening()}
              className="rounded-full bg-amber-400 px-7 py-3 font-bold text-indigo-950 shadow-md transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={returnToQuestions}
              className="rounded-full border-2 border-indigo-300 px-7 py-3 font-bold text-indigo-800 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Change my answers
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "recovery") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="w-full max-w-lg text-center">
          <Image
            src="/illustrations/mascot.svg"
            alt=""
            width={104}
            height={104}
            className="mx-auto"
          />
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="mt-5 font-display text-3xl font-bold text-indigo-950 outline-none"
          >
            We could not open that story
          </h1>
          <p className="mt-3 text-lg text-slate-600">{recoveryMessage}</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/stories"
              className="rounded-full bg-amber-400 px-7 py-3 font-bold text-indigo-950 shadow-md transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              My Stories
            </Link>
            <button
              type="button"
              onClick={resetToQuestions}
              className="rounded-full border-2 border-indigo-300 px-7 py-3 font-bold text-indigo-800 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Start a new story
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "library-full") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="w-full max-w-lg text-center">
          <Image
            src="/illustrations/mascot.svg"
            alt=""
            width={104}
            height={104}
            className="mx-auto"
          />
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="mt-5 font-display text-3xl font-bold text-indigo-950 outline-none"
          >
            My Stories is full
          </h1>
          <p role="alert" className="mt-3 text-lg text-slate-600">
            You already have {STORY_LIBRARY_LIMIT} saved stories. Delete one
            in My Stories before starting a new adventure.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/stories"
              className="rounded-full bg-amber-400 px-7 py-3 font-bold text-indigo-950 shadow-md transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              My Stories
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "story" && story) {
    const path =
      getActivePath(story) ?? [story.nodes[story.rootNodeId]].filter(Boolean);
    const currentNode = path[path.length - 1];
    const pending =
      inlineGeneration.status === "pending" &&
      inlineGeneration.parentNodeId === currentNode.id;
    const isCurrentNodeError =
      inlineGeneration.status === "error" &&
      inlineGeneration.parentNodeId === currentNode.id;
    const inlineError =
      isCurrentNodeError &&
      inlineGeneration.status === "error" &&
      inlineGeneration.kind === "suggested"
        ? inlineGeneration.message
        : null;
    const customChoiceError =
      isCurrentNodeError &&
      inlineGeneration.status === "error" &&
      inlineGeneration.kind === "custom"
        ? inlineGeneration.message
        : null;
    const finishError =
      isCurrentNodeError &&
      inlineGeneration.status === "error" &&
      inlineGeneration.kind === "finish"
        ? inlineGeneration.message
        : null;
    const canRewriteCurrentNode = !currentNode.choices.some(
      (choice) => choice.childId
    );
    const isCurrentNodeRewritePending =
      rewriteGeneration.status === "pending" &&
      rewriteGeneration.nodeId === currentNode.id;
    const currentNodeRewriteError =
      rewriteGeneration.status === "error" &&
      rewriteGeneration.nodeId === currentNode.id
        ? rewriteGeneration.message
        : null;
    const limitStatus = getGenerationLimitStatus(story, currentNode.id);
    const canGenerateContinuation = limitStatus?.canContinue ?? false;
    const canGenerateEnding = limitStatus?.canFinish ?? false;
    const limitMessage = !limitStatus
      ? null
      : limitStatus.treeLimitReached
        ? `This story has reached its limit of ${TREE_NODE_LIMIT} scenes. Existing branches remain readable, but no more scenes can be added.`
        : limitStatus.pathLimitReached
          ? `This path has reached its limit of ${PATH_SCENE_LIMIT} scenes. Existing branches remain readable, but no more scenes can be added here.`
          : !canGenerateContinuation
            ? "This path is almost full. Finish this adventure to give it a satisfying ending."
            : null;

    return (
      <div className="flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {celebrate && <Confetti />}
        <main className="mx-auto w-full max-w-6xl">
          <p aria-live="polite" className="sr-only">
            <span key={storyStatus.key}>{storyStatus.text}</span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/stories"
              className="font-bold text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              My Stories
            </Link>
            <button
              type="button"
              onClick={resetToQuestions}
              className="rounded-full border-2 border-indigo-300 px-5 py-2 font-bold text-indigo-800 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              Start a new story
            </button>
          </div>

          {storageWarning && (
            <p
              role="status"
              className="mt-5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 font-semibold text-amber-900"
            >
              {storageWarning}
            </p>
          )}

          <p className="mt-8 text-center font-display text-base font-bold uppercase text-indigo-600">
            <span aria-hidden="true">{category.emoji}</span> {category.title}
          </p>
          <h1 className="mt-2 [overflow-wrap:anywhere] text-center font-display text-3xl font-bold text-indigo-950 sm:text-5xl">
            {story.title}
          </h1>
          <p className="mt-3 text-center text-slate-600">
            A story starring {story.answers.name}
          </p>

          <div className="mt-9 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0">
              <div className="space-y-8">
                {path.map((scene, index) => {
                  const illustration = getStoryIllustration(
                    category,
                    scene.isEnding
                      ? "ending"
                      : index === 0
                        ? "opening"
                        : "intermediate",
                    index
                  );
                  const headingId = `scene-heading-${scene.id}`;

                  return (
                    <div key={scene.id}>
                      {scene.incomingDecision && (
                        <div className="mb-4 flex items-center gap-3 px-2">
                          <span
                            aria-hidden="true"
                            className="h-px flex-1 bg-indigo-200"
                          />
                          <p className="max-w-[80%] [overflow-wrap:anywhere] text-center text-sm font-bold text-indigo-700">
                            You chose: {scene.incomingDecision}
                          </p>
                          <span
                            aria-hidden="true"
                            className="h-px flex-1 bg-indigo-200"
                          />
                        </div>
                      )}
                      <article
                        ref={
                          scene.id === newSceneId
                            ? newSceneRef
                            : scene.id === navigatedSceneId
                              ? navigatedSceneRef
                              : undefined
                        }
                        tabIndex={
                          scene.id === newSceneId ||
                          scene.id === navigatedSceneId
                            ? -1
                            : undefined
                        }
                        aria-labelledby={headingId}
                        className="scroll-mt-24 overflow-hidden rounded-lg bg-white shadow-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700"
                      >
                        <div className="flex justify-center bg-sky-50 p-5 sm:p-7">
                          <Image
                            src={illustration.src}
                            alt={illustration.alt}
                            width={560}
                            height={320}
                            priority={index === 0}
                            className="h-auto max-h-72 w-auto max-w-full"
                          />
                        </div>
                        <div className="p-6 sm:p-9">
                          <div className="mb-4 flex flex-wrap items-center gap-3">
                            <h2
                              id={headingId}
                              className="font-display text-sm font-bold uppercase text-indigo-600"
                            >
                              {scene.mapLabel}
                            </h2>
                            {scene.isEnding && (
                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-700">
                                The End
                              </span>
                            )}
                          </div>
                          <StoryText
                            text={scene.text}
                            answers={story.answers}
                          />
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>

              {pending && (
                <PendingScene
                  choiceLabel={inlineGeneration.choiceLabel}
                  onCancel={cancelInlineGeneration}
                />
              )}

              {currentNode.isEnding ? (
                <div className="mt-8 rounded-lg border-2 border-emerald-200 bg-emerald-50 p-6 text-center">
                  <p className="font-display text-xl font-bold text-emerald-800">
                    This path has reached its ending!
                  </p>
                  <p className="mt-2 text-emerald-700">
                    Explore Story Paths to revisit an earlier decision and
                    discover another ending.
                  </p>
                </div>
              ) : (
                <StoryChoices
                  key={currentNode.id}
                  node={currentNode}
                  pending={pending}
                  error={inlineError}
                  customChoiceError={customChoiceError}
                  finishError={finishError}
                  canRewrite={canRewriteCurrentNode}
                  rewritePending={isCurrentNodeRewritePending}
                  rewriteError={currentNodeRewriteError}
                  canGenerateContinuation={canGenerateContinuation}
                  canGenerateEnding={canGenerateEnding}
                  limitMessage={limitMessage}
                  onChoose={chooseSuggestion}
                  onRetry={retryContinuation}
                  onSubmitCustomChoice={submitCustomChoice}
                  onFinish={finishAdventure}
                  onRetryFinish={retryFinish}
                  onRewrite={() => void generateRewrite(currentNode.id)}
                  onRetryRewrite={retryRewrite}
                  onCancelRewrite={cancelRewrite}
                />
              )}
            </div>

            <StoryPaths
              story={story}
              removedPathLabel={removedPathLabel}
              onNavigate={navigateStory}
              onRemovePath={removeStoryPath}
              onRestorePath={restoreStoryPath}
            />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1 px-4 py-10 sm:px-6">
      <main className="mx-auto w-full max-w-xl">
        <Link
          href="/"
          className="text-sm font-bold text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          All adventures
        </Link>

        <div className="mt-4 flex items-center gap-3">
          <span aria-hidden="true" className="text-4xl">
            {category.emoji}
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-indigo-950">
              {category.title}
            </h1>
            <p className="text-sm text-slate-600">
              Question {step + 1} of {questions.length}
            </p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Questionnaire progress"
          aria-valuemin={1}
          aria-valuemax={questions.length}
          aria-valuenow={step + 1}
          aria-valuetext={`Question ${step + 1} of ${questions.length}`}
          className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white shadow-inner"
        >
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
            alt=""
            width={72}
            height={72}
            className="sf-float hidden shrink-0 sm:block"
          />
          <div className="relative rounded-lg bg-indigo-100 px-4 py-2 text-sm font-semibold text-indigo-900">
            <span key={step} className="sf-pop-in inline-block">
              {cheers[step % cheers.length]}
            </span>
            <span className="absolute -left-2 bottom-3 hidden h-0 w-0 border-y-8 border-r-8 border-y-transparent border-r-indigo-100 sm:block" />
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            nextQuestion();
          }}
          className="mt-4 rounded-lg bg-white p-6 shadow-lg sm:p-8"
        >
          <div key={question.id} className="sf-pop-in">
            <label
              htmlFor="answer"
              className="block font-display text-xl font-bold text-indigo-950"
            >
              {question.prompt}
            </label>

            {question.chips && question.chips.length > 0 && (
              <div
                role="group"
                aria-label={`Quick answers for: ${question.prompt}`}
                className="mt-3 flex flex-wrap gap-2"
              >
                {question.chips.map((chip) => {
                  const isSelected = currentAnswer === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setAnswers((current) => ({
                          ...current,
                          [question.id]: chip,
                        }))
                      }
                      className={`rounded-full border-2 px-4 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
                        isSelected
                          ? "border-amber-400 bg-amber-50 text-indigo-950"
                          : "border-indigo-200 text-indigo-700 hover:border-indigo-400 hover:bg-indigo-50"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            )}

            {question.chips && question.chips.length > 0 && (
              <p className="mt-3 text-sm font-semibold text-slate-600">
                Or type your own:
              </p>
            )}
            <input
              id="answer"
              type={question.type ?? "text"}
              min={question.type === "number" ? 1 : undefined}
              max={question.type === "number" ? 17 : undefined}
              maxLength={question.type === "number" ? 2 : 160}
              autoFocus
              autoComplete="off"
              value={currentAnswer}
              onChange={(event) =>
                setAnswers((current) => ({
                  ...current,
                  [question.id]: event.target.value,
                }))
              }
              placeholder={question.placeholder}
              className="mt-2 w-full rounded-lg border-2 border-indigo-200 bg-indigo-50 px-4 py-3 text-lg text-indigo-950 outline-none transition-[border-color,box-shadow,transform] duration-200 ease-out placeholder:text-slate-600 focus:scale-[1.01] focus:border-amber-400 focus:shadow-[0_0_0_4px_rgba(251,191,36,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              disabled={step === 0}
              className="rounded-full px-5 py-2 font-bold text-slate-600 transition-colors enabled:hover:bg-slate-100 enabled:active:scale-95 disabled:opacity-40"
            >
              Back
            </button>
            <div className="flex items-center gap-3">
              {question.skippable && (
                <button
                  type="button"
                  onClick={skipQuestion}
                  className="rounded-full px-5 py-2 font-bold text-slate-600 transition-colors hover:bg-slate-100 active:scale-95"
                >
                  Sparkle will pick one
                </button>
              )}
              <button
                type="submit"
                disabled={!canContinue}
                className="rounded-full bg-amber-400 px-6 py-3 text-base font-bold text-indigo-950 shadow-md transition-[transform,background-color,box-shadow] duration-200 ease-out enabled:hover:-translate-y-0.5 enabled:hover:bg-amber-300 enabled:hover:shadow-lg enabled:active:translate-y-0 enabled:active:scale-95 disabled:opacity-40 sm:px-8 sm:text-lg"
              >
                {step === questions.length - 1 ? "Make my story!" : "Next"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
