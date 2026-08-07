"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  createOpeningStory,
  getActivePath,
  getGenerationLimitStatus,
  linkConclusion,
  linkCustomContinuation,
  linkSuggestedContinuation,
  PATH_SCENE_LIMIT,
  type BranchingStory,
  type StoryChoice,
} from "../_lib/branching-story";
import { getCategory } from "../_lib/categories";
import { resolveChoicesSlot } from "../_lib/choices-slot";
import type { LeafLayout } from "../_lib/leaf-book";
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
  type ConclusionGenerationResult,
  type ContinuationGenerationResult,
  type OpeningGenerationResult,
} from "../_lib/story-generation";
import Confetti from "./Confetti";
import SceneBeingWritten from "./SceneBeingWritten";
import StoryBook from "./StoryBook";
import StoryChoices from "./StoryChoices";
import StoryPaths from "./StoryPaths";
import Button from "./ui/Button";
import Card from "./ui/Card";
import ChoiceButton from "./ui/ChoiceButton";
import Eyebrow from "./ui/Eyebrow";
import LinkAction from "./ui/LinkAction";
import ProgressTrail from "./ui/ProgressTrail";
import TextInput from "./ui/TextInput";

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

const cheers = [
  "A few questions first, then the story starts.",
  "Good. That goes straight onto the first page.",
  "Every answer changes what happens next.",
  "There is no wrong answer here.",
  "Keep going. The story is listening.",
  "That will make a fine beginning.",
  "Nobody has read this story before.",
  "Not far now.",
  "Every hero is afraid of something.",
  "Almost there.",
  "That is a good one to choose.",
  "Last question, and then the first page.",
];

const writingMessages = [
  "The first page is being written",
  "The ink is going onto the paper",
  "The opening scene is taking shape",
  "The castle towers are being drawn",
  "The dragons are waking up",
  "Almost ready to read",
];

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

export default function StoryGame({
  slug,
  initialStoryId,
}: {
  slug: string;
  initialStoryId?: string | null;
}) {
  const router = useRouter();
  const category = getCategory(slug)!;
  // Told by StoryBook once it measures its own container (`use-book-layout.ts`)
  // — a real measurement can only be taken from one DOM node, so this must
  // consume StoryBook's value rather than deriving its own.
  const [layout, setLayout] = useState<LeafLayout>("spread");
  // Told by StoryBook whenever the displayed Spread's Scene changes — the
  // page the child is actually reading, which can differ from
  // `story.currentNodeId` while they've flipped back through the book. Fed
  // to StoryPaths so its marker follows the page on display, never a second,
  // independently-derived guess at where the child is.
  const [readingScenePosition, setReadingScenePosition] = useState<
    number | null
  >(null);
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
  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const inMemoryStoryIdRef = useRef<string | null>(null);
  const phaseHeadingRef = useRef<HTMLHeadingElement>(null);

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
      // `preventScroll`: the heading is focused so a screen reader announces
      // the new phase, not to move the child's view — they are already looking
      // at the book they just acted on.
      phaseHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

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
    announce("");
    setNewSceneId(null);
    setNavigatedSceneId(null);
    router.replace(`/play/${slug}`, { scroll: false });
    window.scrollTo({ top: 0 });
    setPhase(isLibraryFull(getStorage()) ? "library-full" : "questions");
  }

  function returnToQuestions() {
    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setGenerationError("");
    setInlineGeneration({ status: "idle" });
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
            "The story lost its thread. Please try again."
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
        "The story lost its thread. Please check your connection and try again."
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
      inlineGeneration.status === "pending"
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

    announce(`The next scene is being written after: ${choice.label}.`);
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
            "The story lost its thread. Please try that choice again."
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
          "The story lost its thread. Please check your connection and try that choice again.",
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
          "That part of the story changed before the scene was finished. Please choose again.",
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
      inlineGeneration.status === "pending"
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

    announce(`The next scene is being written after your idea: ${label}.`);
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
            "The story lost its thread. Please try that idea again."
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
          "The story lost its thread. Please check your connection and try that idea again.",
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
          "That part of the story changed before the scene was finished. Please choose again.",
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
    announce(`New scene added: ${generated.scene.mapLabel}.`);
    setNewSceneId(childNodeId);
    setNavigatedSceneId(null);
  }

  async function generateConclusion(parentNodeId: string) {
    if (
      !story ||
      inlineGeneration.status === "pending"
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

    announce("The ending is being written.");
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
            "The story lost its thread. Please try finishing again."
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
          "The story lost its thread. Please check your connection and try finishing again.",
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
          "That part of the story changed before the scene was finished. Please try again.",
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
    announce(`Your adventure reached an ending: ${generated.scene.mapLabel}.`);
    setNewSceneId(childNodeId);
    setNavigatedSceneId(null);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!reducedMotion) setCelebrate(true);
  }

  function cancelInlineGeneration() {
    if (inlineGeneration.status !== "pending") return;
    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    setInlineGeneration({ status: "idle" });
    announce("Generation cancelled. You can choose again.");
  }

  // Reading is forward-only: there is no control left that lets a child step
  // back to an earlier scene and choose again. This only fires when a choice
  // already carries a `childId`, which happens for a story saved before that
  // was true (branching-story.ts) — its currentNodeId may still sit at an
  // old fork point. Moving onto the already-generated child needs no fresh
  // generation, just advancing the story's position.
  function openLinkedScene(nodeId: string) {
    if (!story) return;
    const destination = story.nodes[nodeId];
    if (!destination) return;

    runIdRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;

    const nextStory: BranchingStory = {
      ...story,
      currentNodeId: nodeId,
      updatedAt: new Date().toISOString(),
    };

    const storage = getStorage();
    const saveResult = storage
      ? replaceStory(storage, nextStory)
      : ({ ok: false, reason: "write-failed" } as const);

    setStory(nextStory);
    setStorageWarning(storageWarningFor(saveResult));
    setInlineGeneration({ status: "idle" });
    announce(`Now reading: ${destination.mapLabel}.`);
    setNewSceneId(null);
    setNavigatedSceneId(nodeId);
  }

  function chooseSuggestion(choice: StoryChoice) {
    if (!story) return;
    if (choice.childId) {
      openLinkedScene(choice.childId);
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
      openLinkedScene(existingFinish.childId);
      return;
    }
    void generateConclusion(story.currentNodeId);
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

  if (phase === "restoring") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-16">
        <main className="text-center">
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="m-0 font-display text-2xl leading-snug font-semibold tracking-display text-terracotta-3 outline-none"
          >
            Opening your saved story
          </h1>
          <p aria-hidden="true" className="sf-breathe mt-3 font-story text-2xl leading-none text-ink-3">
            …
          </p>
          <p aria-live="polite" aria-busy="true" className="sr-only">
            Opening your saved story.
          </p>
        </main>
      </div>
    );
  }

  if (phase === "writing") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-16">
        <main className="text-center">
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="m-0 font-display text-2xl leading-snug font-semibold tracking-display text-terracotta-3 outline-none"
          >
            <span key={writingMessage} className="sf-drift-in inline-block">
              {writingMessages[writingMessage]}
            </span>
          </h1>
          <p aria-hidden="true" className="sf-breathe mt-3 font-story text-2xl leading-none text-ink-3">
            …
          </p>
          <p aria-live="polite" aria-busy="true" className="sr-only">
            Your story is being written.
          </p>
          <div aria-hidden="true" className="mt-8 flex justify-center gap-2">
            {writingMessages.map((_, index) => (
              <span
                key={index}
                className={`rounded-pill transition-all duration-200 ease-out-soft ${
                  index === writingMessage
                    ? "size-3 bg-terracotta-3"
                    : index < writingMessage
                      ? "size-2 bg-olive-2"
                      : "size-2 bg-paper-4"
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
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="m-0 font-display text-2xl leading-snug font-semibold tracking-display text-terracotta-3 outline-none"
          >
            The story page needs another try
          </h1>
          <p role="alert" className="mt-4 text-md leading-body text-ink-2">
            {generationError}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button type="button" onClick={() => void generateOpening()}>
              Try again
            </Button>
            <Button type="button" variant="outline" onClick={returnToQuestions}>
              Change my answers
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "recovery") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="w-full max-w-lg text-center">
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="m-0 font-display text-2xl leading-snug font-semibold tracking-display text-terracotta-3 outline-none"
          >
            We could not open that story
          </h1>
          <p className="mt-4 text-md leading-body text-ink-2">
            {recoveryMessage}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button as={Link} href="/stories">
              My Shelf
            </Button>
            <Button type="button" variant="outline" onClick={resetToQuestions}>
              Start a new story
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "library-full") {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="w-full max-w-lg text-center">
          <h1
            ref={phaseHeadingRef}
            tabIndex={-1}
            className="m-0 font-display text-2xl leading-snug font-semibold tracking-display text-terracotta-3 outline-none"
          >
            Your shelf is full
          </h1>
          <p role="alert" className="mt-4 text-md leading-body text-ink-2">
            You already have {STORY_LIBRARY_LIMIT} stories on the shelf. Take
            one off before starting a new adventure.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button as={Link} href="/stories">
              My Shelf
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (phase === "story" && story) {
    const path =
      getActivePath(story) ?? [story.nodes[story.rootNodeId]].filter(Boolean);
    const currentNode = path[path.length - 1];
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
    const limitStatus = getGenerationLimitStatus(story, currentNode.id);
    const canGenerateContinuation = limitStatus?.canContinue ?? false;
    const canGenerateEnding = limitStatus?.canFinish ?? false;
    const limitMessage = !limitStatus
      ? null
      : limitStatus.pathLimitReached
        ? `This path has reached its limit of ${PATH_SCENE_LIMIT} scenes. Existing branches remain readable, but no more scenes can be added here.`
        : !canGenerateContinuation && canGenerateEnding
          ? "This path is almost full. Finish this adventure to give it a satisfying ending."
            : null;

    // One slot, one occupant: while a Scene is being written the Choices give
    // way to that state rather than sitting above it, so a child can never tap
    // a Choice that no longer applies (`app/_lib/choices-slot.ts`).
    const slot = resolveChoicesSlot({
      currentNodeId: currentNode.id,
      currentNodeIsEnding: currentNode.isEnding,
      sceneWriting: inlineGeneration,
    });

    const choicesContent =
      slot.kind === "writing" ? (
        <SceneBeingWritten
          // The book's own page in `spread`, the app's canvas in `single`.
          surface={layout === "spread" ? "paper" : "app"}
          choiceLabel={slot.choiceLabel}
          onCancel={cancelInlineGeneration}
        />
      ) : slot.kind === "ending" ? (
        <div className="mt-8 rounded-md border border-paper-4 bg-paper-2 p-6 text-center">
          <p className="m-0 font-display text-xl leading-snug font-semibold tracking-display text-terracotta-3">
            This path has reached its ending
          </p>
          <p className="mt-3 text-base leading-body text-ink-2">
            Turn back through the book to read an earlier decision again.
          </p>
        </div>
      ) : (
        <StoryChoices
          key={currentNode.id}
          node={currentNode}
          error={inlineError}
          customChoiceError={customChoiceError}
          finishError={finishError}
          canGenerateContinuation={canGenerateContinuation}
          canGenerateEnding={canGenerateEnding}
          limitMessage={limitMessage}
          onChoose={chooseSuggestion}
          onRetry={retryContinuation}
          onSubmitCustomChoice={submitCustomChoice}
          onFinish={finishAdventure}
          onRetryFinish={retryFinish}
        />
      );

    return (
      <div className="flex-1 px-6 py-10 sm:px-8">
        {celebrate && <Confetti />}
        <main className="mx-auto w-full max-w-(--content-width)">
          <p aria-live="polite" className="sr-only">
            <span key={storyStatus.key}>{storyStatus.text}</span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LinkAction href="/stories">← My Shelf</LinkAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetToQuestions}
            >
              Start a new story
            </Button>
          </div>

          {storageWarning && (
            <p
              role="status"
              className="mt-5 rounded-md border border-paper-4 bg-paper-2 px-4 py-3 text-base leading-body font-bold text-ink-1"
            >
              {storageWarning}
            </p>
          )}

          <p className="mt-8 text-center">
            <Eyebrow>{category.title}</Eyebrow>
          </p>
          <h1 className="mt-3 [overflow-wrap:anywhere] text-center font-display text-2xl leading-tight font-bold tracking-display text-terracotta-3 text-pretty sm:text-3xl">
            {story.title}
          </h1>
          <p className="mt-3 text-center text-base leading-body text-ink-3">
            A story starring {story.answers.name}
          </p>

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0">
              <StoryBook
                key={story.id}
                story={story}
                newSceneId={newSceneId}
                navigatedSceneId={navigatedSceneId}
                choicesContent={choicesContent}
                onLayoutChange={setLayout}
                onReadingScenePositionChange={setReadingScenePosition}
              />

              {/* Above the tablet breakpoint the current scene's Choices
                  Page carries this content instead (StoryBook, via
                  `choicesContent`) — a child's controls must not be buried
                  behind a page turn on a phone, so they stay below the book
                  only in `single` layout (plans/page-flip-book.md). */}
              {layout === "single" && choicesContent}
            </div>

            <StoryPaths
              story={story}
              readingScenePosition={readingScenePosition}
            />
          </div>
        </main>
      </div>
    );
  }

  const isLastQuestion = step === questions.length - 1;

  return (
    <div className="flex-1 px-6 py-12 sm:px-8">
      <main className="mx-auto w-full max-w-[720px]">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <LinkAction href="/">← All Adventures</LinkAction>
          <div
            role="progressbar"
            aria-label="Questionnaire progress"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={step + 1}
            aria-valuetext={`Question ${step + 1} of ${questions.length}`}
          >
            <ProgressTrail
              total={questions.length}
              current={step + 1}
              label={`Question ${step + 1} of ${questions.length}`}
            />
          </div>
        </div>

        <div key={question.id} className="sf-drift-in mt-10 text-center">
          <Eyebrow>{category.title}</Eyebrow>
          <h1 className="mt-4 font-display text-2xl leading-tight font-bold tracking-display text-terracotta-3 text-pretty sm:text-3xl">
            {question.prompt}
          </h1>
          <p className="mx-auto mt-4 max-w-(--measure-prose) text-md leading-body text-ink-3">
            {cheers[step % cheers.length]}
          </p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            nextQuestion();
          }}
        >
          {question.chips && question.chips.length > 0 && (
            <div
              role="group"
              aria-label={`Quick answers for: ${question.prompt}`}
              className="mt-12 grid gap-4"
            >
              {question.chips.map((chip, index) => (
                <ChoiceButton
                  key={chip}
                  index={index + 1}
                  selected={currentAnswer === chip}
                  onClick={() =>
                    setAnswers((current) => ({
                      ...current,
                      [question.id]: chip,
                    }))
                  }
                >
                  {chip}
                </ChoiceButton>
              ))}
            </div>
          )}

          <Card className="mt-10 p-8">
            <label
              htmlFor="answer"
              className="block font-display text-xl leading-snug font-semibold tracking-display text-terracotta-3"
            >
              {question.chips && question.chips.length > 0
                ? "Or write your own"
                : "Your answer"}
            </label>
            <p className="mt-2 mb-5 text-base leading-body text-ink-3">
              {question.chips && question.chips.length > 0
                ? "Anything at all. You can change it later."
                : "There is no wrong answer. You can change it later."}
            </p>
            <TextInput
              id="answer"
              inputSize="lg"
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
            />
          </Card>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              disabled={step === 0}
            >
              Back
            </Button>
            <Button type="submit" size="lg" disabled={!canContinue}>
              {isLastQuestion ? "Write my story" : "Next question"}
            </Button>
          </div>
        </form>

        <p className="mt-16 text-center text-xs leading-snug text-ink-3">
          Answers are kept in this browser, on this device only.
        </p>
      </main>
    </div>
  );
}
