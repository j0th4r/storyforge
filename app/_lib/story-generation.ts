export const SCENE_MIN_WORDS = 90;
export const SCENE_MAX_WORDS = 140;

export type StoryGenerationOperation =
  | "opening"
  | "continuation"
  | "rewrite"
  | "conclusion";

export type OpeningGenerationRequest = {
  category: string;
  operation: "opening";
  answers: Record<string, string>;
  activePath: [];
};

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

export function parseStoryGenerationRequest(
  value: unknown,
  requiredAnswerIds: readonly string[]
): OpeningGenerationRequest | null {
  if (
    !isRecord(value) ||
    typeof value.category !== "string" ||
    value.category.trim().length === 0 ||
    value.operation !== "opening" ||
    !isRecord(value.answers) ||
    !Array.isArray(value.activePath) ||
    value.activePath.length !== 0
  ) {
    return null;
  }

  const answerKeys = Object.keys(value.answers);
  if (
    answerKeys.length !== requiredAnswerIds.length ||
    !requiredAnswerIds.every((id) => answerKeys.includes(id))
  ) {
    return null;
  }

  const answers: Record<string, string> = {};
  for (const id of requiredAnswerIds) {
    const answer = normalizeBoundedString(value.answers[id], 1, 160);
    if (!answer) return null;
    answers[id] = answer;
  }

  const age = Number(answers.age);
  if (
    "age" in answers &&
    (!Number.isInteger(age) || age < 1 || age > 17)
  ) {
    return null;
  }

  return {
    category: value.category.trim(),
    operation: "opening",
    answers,
    activePath: [],
  };
}

export function parseOpeningGenerationResult(
  value: unknown
): OpeningGenerationResult | null {
  if (!isRecord(value) || value.operation !== "opening") return null;
  const title = normalizeBoundedString(value.title, 1, 100);
  if (!title || !isRecord(value.scene)) return null;

  const { scene } = value;
  const text = normalizeBoundedString(scene.text, 1, 10_000);
  const mapLabel = normalizeBoundedString(scene.mapLabel, 1, 60);
  if (
    !text ||
    !mapLabel ||
    countWords(text) < SCENE_MIN_WORDS ||
    countWords(text) > SCENE_MAX_WORDS ||
    countWords(mapLabel) > 8 ||
    scene.normalizedDecision !== null ||
    scene.isEnding !== false ||
    !Array.isArray(scene.suggestions) ||
    scene.suggestions.length !== 2
  ) {
    return null;
  }

  const firstSuggestion = normalizeBoundedString(scene.suggestions[0], 3, 120);
  const secondSuggestion = normalizeBoundedString(scene.suggestions[1], 3, 120);
  if (
    !firstSuggestion ||
    !secondSuggestion ||
    firstSuggestion.localeCompare(secondSuggestion, undefined, {
      sensitivity: "base",
    }) === 0
  ) {
    return null;
  }

  return {
    operation: "opening",
    title,
    scene: {
      text,
      mapLabel,
      normalizedDecision: null,
      isEnding: false,
      suggestions: [firstSuggestion, secondSuggestion],
    },
  };
}
