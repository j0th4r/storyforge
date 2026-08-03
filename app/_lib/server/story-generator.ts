import "server-only";
import Groq from "groq-sdk";
import {
  parseConclusionGenerationResult,
  parseContinuationGenerationResult,
  parseOpeningGenerationResult,
  parseRewriteGenerationResult,
  type StoryGenerationRequest,
  type StoryGenerationResult as GeneratedStoryScene,
} from "../story-generation";

// gpt-oss-120b is one of the few Groq models supporting `strict: true`
// structured outputs, which guarantees the response matches the schema below
// via constrained decoding. That keeps the strict parsers downstream honest.
export const GROQ_MODEL = "openai/gpt-oss-120b";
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

// Groq strict structured outputs require every property to appear in
// `required` and `additionalProperties: false` on each object, so genuinely
// optional fields are modelled as nullable unions instead. Count constraints
// like minItems fall outside the supported schema subset, so the exact-two
// rule lives in the description and is enforced by the parsers in
// story-generation.ts.
type JsonSchema = Record<string, unknown>;

const describedString = (description: string): JsonSchema => ({
  type: "string",
  description,
});

const suggestionsSchema: JsonSchema = {
  type: "array",
  description:
    "Exactly two distinct next decisions for the hero, each a short action",
  items: { type: "string" },
};

const nullable = (schema: JsonSchema): JsonSchema => ({
  anyOf: [schema, { type: "null" }],
});

const openingSchema: JsonSchema = {
  type: "object",
  properties: {
    title: describedString(
      "A stable storybook title for the complete branching story"
    ),
    text: describedString("The opening scene, between 90 and 140 words"),
    mapLabel: describedString("A concise label of no more than eight words"),
    suggestions: suggestionsSchema,
  },
  required: ["title", "text", "mapLabel", "suggestions"],
  additionalProperties: false,
};

const continuationSchema: JsonSchema = {
  type: "object",
  properties: {
    unsafe: {
      type: "boolean",
      description:
        "True only if the creator's decision cannot be safely continued, in which case every other field must be null. False otherwise.",
    },
    text: nullable(
      describedString("One continuation scene, between 90 and 140 words")
    ),
    mapLabel: nullable(
      describedString("A concise label of no more than eight words")
    ),
    normalizedDecision: nullable(
      describedString(
        "A short, child-safe label that restates the selected decision"
      )
    ),
    suggestions: nullable(suggestionsSchema),
  },
  required: ["unsafe", "text", "mapLabel", "normalizedDecision", "suggestions"],
  additionalProperties: false,
};

const rewriteSchema: JsonSchema = {
  type: "object",
  properties: {
    text: describedString("The replacement scene, between 90 and 140 words"),
    mapLabel: describedString("A concise label of no more than eight words"),
    suggestions: suggestionsSchema,
  },
  required: ["text", "mapLabel", "suggestions"],
  additionalProperties: false,
};

const conclusionSchema: JsonSchema = {
  type: "object",
  properties: {
    text: describedString("The concluding scene, between 90 and 140 words"),
    mapLabel: describedString("A concise label of no more than eight words"),
    normalizedDecision: describedString(
      "A short, child-safe label that restates the decision to finish the adventure"
    ),
  },
  required: ["text", "mapLabel", "normalizedDecision"],
  additionalProperties: false,
};

// Groq has no provider-side safety filter equivalent to Gemini's
// safetySettings/promptFeedback, so child-safety rests entirely on the
// instructions in each prompt plus the `unsafe` flag the model returns for
// creator-typed decisions. A model refusal surfaces as an empty/blank
// completion, which is mapped to the same "safety" failure the UI already
// handles.
const SAFETY_SYSTEM_PROMPT =
  "You are Sparkle, a warm and playful dragon who writes safe interactive stories for young children. You never produce violence, cruelty, romance, adult themes, dangerous instructions, hateful content, or horror. Mild storybook suspense is acceptable. You always reply with a single JSON object matching the requested schema and nothing else.";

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

// `answerLabels` spans every field any category might ask. A category whose
// questionnaire covers only a subset leaves the rest absent from `answers`, so
// those ids are labelled "(left blank...)" for the model to invent. Fields the
// child was actually asked are always filled — the questionnaire requires them.
function buildAnswerLines(answers: Record<string, string>): string {
  return Object.entries(answerLabels)
    .map(([id, label]) => {
      const answer = answers[id]?.trim() ?? "";
      return `- ${label}: ${
        answer.length === 0
          ? "(left blank - invent something fitting and age-appropriate)"
          : JSON.stringify(answer)
      }`;
    })
    .join("\n");
}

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
  const answerLines = buildAnswerLines(answers);
  const age = Number(answers.age);

  return `You are Sparkle, a warm and playful dragon who writes safe interactive stories for children. Write only the opening scene of a brand-new adventure set in a magical kingdom.

The child's questionnaire answers:
${answerLines}

Opening requirements:
- Write 90 to 140 words.
- Establish ${answers.name} as the hero and end with a clear call to adventure.
- Some answers above may be blank because the child chose to skip them. For any blank answer, invent something fitting and age-appropriate yourself (a hero type, a sidekick name, a favorite thing) rather than leaving a gap in the story.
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
  const answerLines = buildAnswerLines(request.answers);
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
  const answerLines = buildAnswerLines(request.answers);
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
  const answerLines = buildAnswerLines(request.answers);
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

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return { ok: false, reason: "missing-key" };
  }

  const groq = new Groq({ apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let text: string | null | undefined;
  try {
    const completion = await groq.chat.completions.create(
      {
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: SAFETY_SYSTEM_PROMPT },
          {
            role: "user",
            content:
              request.operation === "opening"
                ? buildOpeningPrompt(request.answers)
                : request.operation === "conclusion"
                  ? buildConclusionPrompt(request)
                  : request.operation === "rewrite"
                    ? buildRewritePrompt(request)
                    : buildContinuationPrompt(request),
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: `story_${request.operation}`,
            strict: true,
            schema:
              request.operation === "opening"
                ? openingSchema
                : request.operation === "conclusion"
                  ? conclusionSchema
                  : request.operation === "rewrite"
                    ? rewriteSchema
                    : continuationSchema,
          },
        },
      },
      { signal: controller.signal }
    );
    text = completion.choices[0]?.message?.content;
  } catch {
    return {
      ok: false,
      reason: controller.signal.aborted ? "timeout" : "api-error",
    };
  } finally {
    clearTimeout(timer);
  }

  // An empty completion is how a refusal reaches us without a provider-side
  // block reason, so it is treated as a safety stop rather than a transport
  // fault.
  if (!text || text.trim().length === 0) {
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
