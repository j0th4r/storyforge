import "server-only";
import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  Type,
  type Schema,
  type SafetySetting,
} from "@google/genai";
import {
  parseOpeningGenerationResult,
  type OpeningGenerationRequest,
  type OpeningGenerationResult,
} from "../story-generation";

export const GEMINI_MODEL = "gemini-2.5-flash";
export const TIMEOUT_MS = 15_000;

export type StoryGenerationFailure = {
  ok: false;
  reason:
    | "unsupported-category"
    | "unsupported-operation"
    | "missing-key"
    | "api-error"
    | "timeout"
    | "safety"
    | "malformed";
};

export type StoryGenerationResult =
  | { ok: true; result: OpeningGenerationResult }
  | StoryGenerationFailure;

const openingSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "A stable storybook title for the complete branching story",
    },
    text: {
      type: Type.STRING,
      description: "The opening scene, between 90 and 140 words",
    },
    mapLabel: {
      type: Type.STRING,
      description: "A concise label of no more than eight words",
    },
    suggestions: {
      type: Type.ARRAY,
      description: "Exactly two distinct next decisions for the hero",
      items: { type: Type.STRING },
      minItems: "2",
      maxItems: "2",
    },
  },
  required: ["title", "text", "mapLabel", "suggestions"],
  propertyOrdering: ["title", "text", "mapLabel", "suggestions"],
};

const safetySettings: SafetySetting[] = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({
  category,
  threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
}));

const answerLabels: Record<string, string> = {
  name: "The child's name",
  age: "The child's age in years",
  heroType: "The type of hero they are",
  sidekick: "Their trusty sidekick's name",
  animal: "Their favorite animal",
  color: "Their favorite color",
  power: "Their special power or skill",
  food: "Their favorite food",
  fear: "One thing that scares them",
  dreamPlace: "Their dream place to visit",
  item: "The special item they carry",
  quality: "Their best quality",
};

function describeReadingLevel(age: number): string {
  if (age <= 5) {
    return "Use very familiar words, short sentences, and clear repetition.";
  }
  if (age <= 8) {
    return "Use clear everyday vocabulary and mostly short sentences.";
  }
  if (age <= 12) {
    return "Use varied vocabulary and a mix of short and medium sentences.";
  }
  return "Use richer vocabulary and more layered sentences while remaining easy to read aloud.";
}

function buildOpeningPrompt(answers: Record<string, string>): string {
  const answerLines = Object.entries(answerLabels)
    .map(
      ([id, label]) =>
        `- ${label}: ${JSON.stringify(answers[id]?.trim() ?? "")}`
    )
    .join("\n");
  const age = Number(answers.age);

  return `You are Sparkle, a warm and playful dragon who writes safe interactive stories for children. Write only the opening scene of a brand-new adventure set in a magical kingdom.

The child's questionnaire answers:
${answerLines}

Opening requirements:
- Write 90 to 140 words.
- Establish ${answers.name} as the ${answers.heroType}, introduce ${answers.sidekick} as the sidekick, and end with a clear call to adventure.
- Use a few other questionnaire details naturally, but do not force every answer into this first scene.
- ${describeReadingLevel(age)}
- Keep the story strictly child-safe: no violence, cruelty, romance, adult themes, dangerous instructions, or horror. Mild storybook suspense is acceptable.
- Never repeat an answer that is rude, violent, sexual, hateful, or otherwise unsuitable. Quietly omit or soften it.
- Give the overall story one exciting title that can remain stable as the adventure branches.
- Give the scene a concise map label of no more than eight words.
- Suggest exactly two distinct, concrete, age-appropriate decisions that could meaningfully change the next scene.
- Keep each suggestion short and written as an action the hero can choose.
- Return only the requested JSON fields.`;
}

function parseProviderResult(value: unknown): OpeningGenerationResult | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const { title, text, mapLabel, suggestions } = value as {
    title?: unknown;
    text?: unknown;
    mapLabel?: unknown;
    suggestions?: unknown;
  };
  return parseOpeningGenerationResult({
    operation: "opening",
    title,
    scene: {
      text,
      mapLabel,
      normalizedDecision: null,
      isEnding: false,
      suggestions,
    },
  });
}

export async function generateStoryScene(
  request: OpeningGenerationRequest
): Promise<StoryGenerationResult> {
  if (request.category !== "magical-kingdom") {
    return { ok: false, reason: "unsupported-category" };
  }
  if (request.operation !== "opening") {
    return { ok: false, reason: "unsupported-operation" };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ok: false, reason: "missing-key" };
  }

  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let text: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildOpeningPrompt(request.answers),
      config: {
        responseMimeType: "application/json",
        responseSchema: openingSchema,
        safetySettings,
        abortSignal: controller.signal,
      },
    });
    if (response.promptFeedback?.blockReason) {
      return { ok: false, reason: "safety" };
    }
    text = response.text;
  } catch {
    return {
      ok: false,
      reason: controller.signal.aborted ? "timeout" : "api-error",
    };
  } finally {
    clearTimeout(timer);
  }

  if (!text) {
    return { ok: false, reason: "safety" };
  }

  try {
    const result = parseProviderResult(JSON.parse(text));
    return result
      ? { ok: true, result }
      : { ok: false, reason: "malformed" };
  } catch {
    return { ok: false, reason: "malformed" };
  }
}
