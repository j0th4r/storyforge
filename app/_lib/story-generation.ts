export const SCENE_MIN_WORDS = 90;
export const SCENE_MAX_WORDS = 140;
export const CUSTOM_CHOICE_MAX_LENGTH = 160;

export type StoryGenerationOperation =
  | "opening"
  | "continuation"
  | "rewrite"
  | "conclusion";

export type StoryPathScene = {
  text: string;
  mapLabel: string;
  normalizedDecision: string | null;
  isEnding: false;
};

export type SelectedStoryChoice =
  | {
      label: string;
      source: "suggested";
    }
  | {
      label: string;
      source: "custom";
    };

export type OpeningGenerationRequest = {
  category: string;
  operation: "opening";
  answers: Record<string, string>;
  activePath: [];
};

export type ContinuationGenerationRequest = {
  category: string;
  operation: "continuation";
  answers: Record<string, string>;
  activePath: StoryPathScene[];
  selectedChoice: SelectedStoryChoice;
};

export type ConclusionGenerationRequest = {
  category: string;
  operation: "conclusion";
  answers: Record<string, string>;
  activePath: StoryPathScene[];
};

export type RewriteGenerationRequest = {
  category: string;
  operation: "rewrite";
  answers: Record<string, string>;
  activePath: StoryPathScene[];
};

export type StoryGenerationRequest =
  | OpeningGenerationRequest
  | ContinuationGenerationRequest
  | ConclusionGenerationRequest
  | RewriteGenerationRequest;

export type OpeningGenerationResult = {
  operation: "opening";
  title: string;
  scene: {
    text: string;
    mapLabel: string;
    normalizedDecision: null;
    isEnding: false;
    suggestions: [string, string];
  };
};

export type ContinuationGenerationResult = {
  operation: "continuation";
  scene: {
    text: string;
    mapLabel: string;
    normalizedDecision: string;
    isEnding: false;
    suggestions: [string, string];
  };
};

export type ConclusionGenerationResult = {
  operation: "conclusion";
  scene: {
    text: string;
    mapLabel: string;
    normalizedDecision: string;
    isEnding: true;
  };
};

export type RewriteGenerationResult = {
  operation: "rewrite";
  scene: {
    text: string;
    mapLabel: string;
    normalizedDecision: null;
    isEnding: false;
    suggestions: [string, string];
  };
};

export type StoryGenerationResult =
  | OpeningGenerationResult
  | ContinuationGenerationResult
  | ConclusionGenerationResult
  | RewriteGenerationResult;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeBoundedString(
  value: unknown,
  minLength: number,
  maxLength: number
): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (normalized.length < minLength || normalized.length > maxLength) {
    return null;
  }
  return normalized;
}

export function countWords(text: string): number {
  const normalized = text.trim();
  return normalized ? normalized.split(/\s+/u).length : 0;
}

function parseAnswers(
  value: unknown,
  requiredAnswerIds: readonly string[],
  optionalAnswerIds: readonly string[] = []
): Record<string, string> | null {
  if (!isRecord(value)) return null;

  const answerKeys = Object.keys(value);
  if (
    answerKeys.length !== requiredAnswerIds.length ||
    !requiredAnswerIds.every((id) => answerKeys.includes(id))
  ) {
    return null;
  }

  // Questions marked skippable in the category may arrive blank, because
  // "Sparkle will pick one" deliberately submits an empty answer and the
  // generator invents that detail instead. Every other answer must be filled.
  const optional = new Set(optionalAnswerIds);
  const answers: Record<string, string> = {};
  for (const id of requiredAnswerIds) {
    if (optional.has(id)) {
      const blankable = normalizeBoundedString(value[id], 0, 160);
      if (blankable === null) return null;
      answers[id] = blankable;
      continue;
    }
    const answer = normalizeBoundedString(value[id], 1, 160);
    if (!answer) return null;
    answers[id] = answer;
  }

  const age = Number(answers.age);
  if ("age" in answers && (!Number.isInteger(age) || age < 1 || age > 17)) {
    return null;
  }

  return answers;
}

function parseStoryPath(value: unknown): StoryPathScene[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 12) {
    return null;
  }

  const path: StoryPathScene[] = [];
  for (const [index, rawScene] of value.entries()) {
    if (!isRecord(rawScene) || rawScene.isEnding !== false) return null;

    const text = normalizeBoundedString(rawScene.text, 1, 10_000);
    const mapLabel = normalizeBoundedString(rawScene.mapLabel, 1, 60);
    const normalizedDecision =
      rawScene.normalizedDecision === null
        ? null
        : normalizeBoundedString(rawScene.normalizedDecision, 1, 120);
    if (
      !text ||
      !mapLabel ||
      countWords(mapLabel) > 8 ||
      (index === 0
        ? normalizedDecision !== null
        : normalizedDecision === null)
    ) {
      return null;
    }

    path.push({
      text,
      mapLabel,
      normalizedDecision,
      isEnding: false,
    });
  }
  return path;
}

export function parseStoryGenerationRequest(
  value: unknown,
  requiredAnswerIds: readonly string[],
  optionalAnswerIds: readonly string[] = []
): StoryGenerationRequest | null {
  if (
    !isRecord(value) ||
    typeof value.category !== "string" ||
    value.category.trim().length === 0 ||
    (value.operation !== "opening" &&
      value.operation !== "continuation" &&
      value.operation !== "rewrite" &&
      value.operation !== "conclusion")
  ) {
    return null;
  }

  const answers = parseAnswers(
    value.answers,
    requiredAnswerIds,
    optionalAnswerIds
  );
  if (!answers) return null;

  const category = value.category.trim();
  if (value.operation === "opening") {
    if (!Array.isArray(value.activePath) || value.activePath.length !== 0) {
      return null;
    }
    return { category, operation: "opening", answers, activePath: [] };
  }

  if (value.operation === "conclusion") {
    const activePath = parseStoryPath(value.activePath);
    if (!activePath) return null;
    return { category, operation: "conclusion", answers, activePath };
  }

  if (value.operation === "rewrite") {
    const activePath = parseStoryPath(value.activePath);
    if (!activePath) return null;
    return { category, operation: "rewrite", answers, activePath };
  }

  const activePath = parseStoryPath(value.activePath);
  if (!activePath || !isRecord(value.selectedChoice)) {
    return null;
  }
  const source = value.selectedChoice.source;
  if (source !== "suggested" && source !== "custom") return null;

  const label =
    source === "suggested"
      ? normalizeBoundedString(value.selectedChoice.label, 3, 120)
      : normalizeBoundedString(value.selectedChoice.label, 1, CUSTOM_CHOICE_MAX_LENGTH);
  if (!label) return null;

  return {
    category,
    operation: "continuation",
    answers,
    activePath,
    selectedChoice: { label, source },
  };
}

function parseNonEndingScene(value: unknown): {
  text: string;
  mapLabel: string;
  normalizedDecision: string | null;
  isEnding: false;
  suggestions: [string, string];
} | null {
  if (!isRecord(value)) return null;
  const text = normalizeBoundedString(value.text, 1, 10_000);
  const mapLabel = normalizeBoundedString(value.mapLabel, 1, 60);
  if (
    !text ||
    !mapLabel ||
    countWords(text) < SCENE_MIN_WORDS ||
    countWords(text) > SCENE_MAX_WORDS ||
    countWords(mapLabel) > 8 ||
    value.isEnding !== false ||
    !Array.isArray(value.suggestions) ||
    value.suggestions.length !== 2
  ) {
    return null;
  }

  const firstSuggestion = normalizeBoundedString(value.suggestions[0], 3, 120);
  const secondSuggestion = normalizeBoundedString(value.suggestions[1], 3, 120);
  if (
    !firstSuggestion ||
    !secondSuggestion ||
    firstSuggestion.localeCompare(secondSuggestion, undefined, {
      sensitivity: "base",
    }) === 0
  ) {
    return null;
  }

  const normalizedDecision =
    value.normalizedDecision === null
      ? null
      : normalizeBoundedString(value.normalizedDecision, 1, 120);
  if (value.normalizedDecision !== null && normalizedDecision === null) {
    return null;
  }

  return {
    text,
    mapLabel,
    normalizedDecision,
    isEnding: false,
    suggestions: [firstSuggestion, secondSuggestion],
  };
}

export function parseOpeningGenerationResult(
  value: unknown
): OpeningGenerationResult | null {
  if (!isRecord(value) || value.operation !== "opening") return null;
  const title = normalizeBoundedString(value.title, 1, 100);
  const scene = parseNonEndingScene(value.scene);
  if (!title || !scene || scene.normalizedDecision !== null) return null;

  return {
    operation: "opening",
    title,
    scene: { ...scene, normalizedDecision: null },
  };
}

export function parseContinuationGenerationResult(
  value: unknown
): ContinuationGenerationResult | null {
  if (!isRecord(value) || value.operation !== "continuation") return null;
  const scene = parseNonEndingScene(value.scene);
  if (!scene || scene.normalizedDecision === null) return null;

  return {
    operation: "continuation",
    scene: { ...scene, normalizedDecision: scene.normalizedDecision },
  };
}

export function parseRewriteGenerationResult(
  value: unknown
): RewriteGenerationResult | null {
  if (!isRecord(value) || value.operation !== "rewrite") return null;
  const scene = parseNonEndingScene(value.scene);
  if (!scene || scene.normalizedDecision !== null) return null;

  return {
    operation: "rewrite",
    scene: { ...scene, normalizedDecision: null },
  };
}

function parseEndingScene(value: unknown): {
  text: string;
  mapLabel: string;
  normalizedDecision: string;
} | null {
  if (!isRecord(value)) return null;
  const text = normalizeBoundedString(value.text, 1, 10_000);
  const mapLabel = normalizeBoundedString(value.mapLabel, 1, 60);
  if (
    !text ||
    !mapLabel ||
    countWords(text) < SCENE_MIN_WORDS ||
    countWords(text) > SCENE_MAX_WORDS ||
    countWords(mapLabel) > 8 ||
    value.isEnding !== true ||
    ("suggestions" in value && value.suggestions !== undefined)
  ) {
    return null;
  }

  const normalizedDecision = normalizeBoundedString(
    value.normalizedDecision,
    1,
    120
  );
  if (!normalizedDecision) return null;

  return { text, mapLabel, normalizedDecision };
}

export function parseConclusionGenerationResult(
  value: unknown
): ConclusionGenerationResult | null {
  if (!isRecord(value) || value.operation !== "conclusion") return null;
  const scene = parseEndingScene(value.scene);
  if (!scene) return null;

  return {
    operation: "conclusion",
    scene: { ...scene, isEnding: true },
  };
}
