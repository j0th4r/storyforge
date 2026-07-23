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
  parseConclusionGenerationResult,
  parseContinuationGenerationResult,
  parseOpeningGenerationResult,
  parseRewriteGenerationResult,
  type StoryGenerationRequest,
  type StoryGenerationResult as GeneratedStoryScene,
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
  | { ok: true; result: GeneratedStoryScene }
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

const continuationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    unsafe: {
      type: Type.BOOLEAN,
      description:
        "True only if the creator's decision cannot be safely continued and every other field should be ignored. False otherwise.",
    },
    text: {
      type: Type.STRING,
      description: "One continuation scene, between 90 and 140 words",
    },
    mapLabel: {
      type: Type.STRING,
      description: "A concise label of no more than eight words",
    },
    normalizedDecision: {
      type: Type.STRING,
      description:
        "A short, child-safe label that restates the selected decision",
    },
    suggestions: {
      type: Type.ARRAY,
      description: "Exactly two distinct next decisions for the hero",
      items: { type: Type.STRING },
      minItems: "2",
      maxItems: "2",
    },
  },
  required: ["unsafe"],
  propertyOrdering: [
    "unsafe",
    "text",
    "mapLabel",
    "normalizedDecision",
    "suggestions",
  ],
};

const rewriteSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description: "The replacement scene, between 90 and 140 words",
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
  required: ["text", "mapLabel", "suggestions"],
  propertyOrdering: ["text", "mapLabel", "suggestions"],
};

const conclusionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description: "The concluding scene, between 90 and 140 words",
    },
    mapLabel: {
      type: Type.STRING,
      description: "A concise label of no more than eight words",
    },
    normalizedDecision: {
      type: Type.STRING,
      description:
        "A short, child-safe label that restates the decision to finish the adventure",
    },
  },
  required: ["text", "mapLabel", "normalizedDecision"],
  propertyOrdering: ["text", "mapLabel", "normalizedDecision"],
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

function buildContinuationPrompt(
  request: Extract<StoryGenerationRequest, { operation: "continuation" }>
): string {
  const answerLines = Object.entries(answerLabels)
    .map(
      ([id, label]) =>
        `- ${label}: ${JSON.stringify(request.answers[id]?.trim() ?? "")}`
    )
    .join("\n");
  const pathLines = request.activePath
    .map(
      (scene, index) => `Scene ${index + 1}: ${JSON.stringify(scene.text)}
Scene label: ${JSON.stringify(scene.mapLabel)}
Decision leading here: ${
        scene.normalizedDecision === null
          ? "Opening scene"
          : JSON.stringify(scene.normalizedDecision)
      }`
    )
    .join("\n\n");
  const age = Number(request.answers.age);
  const isCustomChoice = request.selectedChoice.source === "custom";

  const decisionInstructions = isCustomChoice
    ? `The creator typed their own idea for what happens next, instead of picking one of Sparkle's suggestions:
${JSON.stringify(request.selectedChoice.label)}

This idea comes directly from a child and has not been checked yet. Before continuing:
- If the idea is a safe, reasonable, story-appropriate action a storybook hero could take, set "unsafe" to false and continue the adventure with it.
- If the idea is unsafe, unkind, violent, scary beyond mild storybook suspense, sexual, hateful, or otherwise unsuitable for children, or is nonsensical/unrelated to the story, set "unsafe" to true and leave every other field empty.
- Never soften, sanitize, or partially honor an unsafe idea by writing around it. Reject it outright by setting "unsafe" to true instead.`
    : `The creator selected this suggested decision, which is already known to be safe, so set "unsafe" to false:
${JSON.stringify(request.selectedChoice.label)}`;

  return `You are Sparkle, a warm and playful dragon who writes safe interactive stories for children. Continue the active path of a story set in a magical kingdom.

The child's immutable questionnaire answers:
${answerLines}

The active story path:
${pathLines}

${decisionInstructions}

Continuation requirements:
- Write exactly one new scene of 90 to 140 words.
- Make the events follow the selected decision clearly and consequentially.
- Continue the existing characters, facts, tone, and unresolved action without recapping the whole path.
- Use questionnaire details naturally when they fit, without forcing all of them into the scene.
- ${describeReadingLevel(age)}
- Keep the story strictly child-safe: no violence, cruelty, romance, adult themes, dangerous instructions, or horror. Mild storybook suspense is acceptable.
- Return a concise normalizedDecision that restates the selected decision in child-friendly language.
- Give the scene a concise map label of no more than eight words.
- End at a fresh decision point and suggest exactly two distinct, concrete, age-appropriate actions.
- Do not conclude the adventure.
- Return only the requested JSON fields.`;
}

function buildConclusionPrompt(
  request: Extract<StoryGenerationRequest, { operation: "conclusion" }>
): string {
  const answerLines = Object.entries(answerLabels)
    .map(
      ([id, label]) =>
        `- ${label}: ${JSON.stringify(request.answers[id]?.trim() ?? "")}`
    )
    .join("\n");
  const pathLines = request.activePath
    .map(
      (scene, index) => `Scene ${index + 1}: ${JSON.stringify(scene.text)}
Scene label: ${JSON.stringify(scene.mapLabel)}
Decision leading here: ${
        scene.normalizedDecision === null
          ? "Opening scene"
          : JSON.stringify(scene.normalizedDecision)
      }`
    )
    .join("\n\n");
  const age = Number(request.answers.age);

  return `You are Sparkle, a warm and playful dragon who writes safe interactive stories for children. Write the final, concluding scene of the active path of a story set in a magical kingdom. The creator has chosen to finish this adventure now.

The child's immutable questionnaire answers:
${answerLines}

The active story path:
${pathLines}

Conclusion requirements:
- Write exactly one final scene of 90 to 140 words that resolves the active path with a satisfying, happy ending.
- Continue the existing characters, facts, tone, and unresolved action without recapping the whole path.
- Use questionnaire details naturally when they fit, without forcing all of them into the scene.
- ${describeReadingLevel(age)}
- Keep the story strictly child-safe: no violence, cruelty, romance, adult themes, dangerous instructions, or horror. Mild storybook suspense is acceptable.
- Return a concise normalizedDecision that restates the decision to finish the adventure in child-friendly language, such as a short phrase describing how the story wraps up.
- Give the scene a concise map label of no more than eight words.
- Do not present any further choices, decisions, or suggestions. The adventure ends here.
- Return only the requested JSON fields.`;
}

function buildRewritePrompt(
  request: Extract<StoryGenerationRequest, { operation: "rewrite" }>
): string {
  const answerLines = Object.entries(answerLabels)
    .map(
      ([id, label]) =>
        `- ${label}: ${JSON.stringify(request.answers[id]?.trim() ?? "")}`
    )
    .join("\n");
  const ancestorScenes = request.activePath.slice(0, -1);
  const sceneToReplace = request.activePath[request.activePath.length - 1];
  const ancestorLines = ancestorScenes
    .map(
      (scene, index) => `Scene ${index + 1}: ${JSON.stringify(scene.text)}
Scene label: ${JSON.stringify(scene.mapLabel)}
Decision leading here: ${
        scene.normalizedDecision === null
          ? "Opening scene"
          : JSON.stringify(scene.normalizedDecision)
      }`
    )
    .join("\n\n");
  const age = Number(request.answers.age);

  return `You are Sparkle, a warm and playful dragon who writes safe interactive stories for children. Rewrite one scene of a story set in a magical kingdom. The creator did not like this scene and wants a fresh version that fits in the exact same place in the story.

The child's immutable questionnaire answers:
${answerLines}

${
  ancestorScenes.length > 0
    ? `The story so far, leading up to the scene being rewritten:
${ancestorLines}

`
    : ""
}The scene to replace: ${JSON.stringify(sceneToReplace.text)}
${
  sceneToReplace.normalizedDecision === null
    ? "This is the opening scene of the whole adventure."
    : `Decision that led to this scene: ${JSON.stringify(sceneToReplace.normalizedDecision)}`
}

Rewrite requirements:
- Write exactly one new scene of 90 to 140 words that stays true to the same decision (or opening role) but tells a different version of what happens.
- Keep the same characters, established facts, tone, and place in the story; only the events and details of this one scene should change.
- Use questionnaire details naturally when they fit, without forcing all of them into the scene.
- ${describeReadingLevel(age)}
- Keep the story strictly child-safe: no violence, cruelty, romance, adult themes, dangerous instructions, or horror. Mild storybook suspense is acceptable.
- Give the scene a concise map label of no more than eight words.
- End at a fresh decision point and suggest exactly two distinct, concrete, age-appropriate actions.
- Do not conclude the adventure.
- Return only the requested JSON fields.`;
}

function parseProviderResult(
  value: unknown,
  operation: StoryGenerationRequest["operation"]
): GeneratedStoryScene | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const { title, text, mapLabel, normalizedDecision, suggestions } = value as {
    title?: unknown;
    text?: unknown;
    mapLabel?: unknown;
    normalizedDecision?: unknown;
    suggestions?: unknown;
  };
  if (operation === "opening") {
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
  if (operation === "conclusion") {
    return parseConclusionGenerationResult({
      operation: "conclusion",
      scene: {
        text,
        mapLabel,
        normalizedDecision,
        isEnding: true,
      },
    });
  }
  if (operation === "rewrite") {
    return parseRewriteGenerationResult({
      operation: "rewrite",
      scene: {
        text,
        mapLabel,
        normalizedDecision: null,
        isEnding: false,
        suggestions,
      },
    });
  }
  return parseContinuationGenerationResult({
    operation: "continuation",
    scene: {
      text,
      mapLabel,
      normalizedDecision,
      isEnding: false,
      suggestions,
    },
  });
}

export async function generateStoryScene(
  request: StoryGenerationRequest
): Promise<StoryGenerationResult> {
  if (request.category !== "magical-kingdom") {
    return { ok: false, reason: "unsupported-category" };
  }
  if (
    request.operation !== "opening" &&
    request.operation !== "continuation" &&
    request.operation !== "rewrite" &&
    request.operation !== "conclusion"
  ) {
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
      contents:
        request.operation === "opening"
          ? buildOpeningPrompt(request.answers)
          : request.operation === "conclusion"
            ? buildConclusionPrompt(request)
            : request.operation === "rewrite"
              ? buildRewritePrompt(request)
              : buildContinuationPrompt(request),
      config: {
        responseMimeType: "application/json",
        responseSchema:
          request.operation === "opening"
            ? openingSchema
            : request.operation === "conclusion"
              ? conclusionSchema
              : request.operation === "rewrite"
                ? rewriteSchema
                : continuationSchema,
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

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (
    request.operation === "continuation" &&
    typeof parsedJson === "object" &&
    parsedJson !== null &&
    (parsedJson as { unsafe?: unknown }).unsafe === true
  ) {
    return { ok: false, reason: "safety" };
  }

  const result = parseProviderResult(parsedJson, request.operation);
  return result ? { ok: true, result } : { ok: false, reason: "malformed" };
}
