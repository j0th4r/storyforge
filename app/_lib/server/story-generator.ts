import "server-only";
import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  Type,
  type Schema,
  type SafetySetting,
} from "@google/genai";
import type { Story } from "../story";

export const GEMINI_MODEL = "gemini-2.5-flash";

// The single knob balancing "AI story" vs. "child left waiting". If generation
// exceeds this, we abandon it and serve the template story instead.
export const TIMEOUT_MS = 15_000;

export type StoryFailure = {
  ok: false;
  reason:
    | "unsupported-category"
    | "missing-key"
    | "api-error"
    | "timeout"
    | "safety"
    | "malformed";
};

export type StoryResult = { ok: true; story: Story } | StoryFailure;

const storySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "An exciting storybook title starring the child by name",
    },
    scenes: {
      type: Type.ARRAY,
      description: "Exactly three scene texts, in story order",
      items: { type: Type.STRING },
      minItems: "3",
      maxItems: "3",
    },
  },
  required: ["title", "scenes"],
  propertyOrdering: ["title", "scenes"],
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

function buildPrompt(answers: Record<string, string>): string {
  const answerLines = Object.entries(answerLabels)
    .map(([id, label]) => `- ${label}: ${JSON.stringify(answers[id]?.trim() ?? "")}`)
    .join("\n");

  return `You are Sparkle, a warm and playful dragon who tells bedtime stories to young children. Write a brand-new, one-of-a-kind fairytale adventure in exactly three scenes, set in a magical kingdom, starring the child described below.

The child's answers (their own words):
${answerLines}

Scene beats (they must match, in this order, because each scene is illustrated):
1. The story opens in and around a fairytale castle in the magical kingdom, introducing the hero, their sidekick, and the call to adventure.
2. A perilous journey: the hero encounters the thing that scares them and finds a way past it using what makes them special.
3. A triumphant arrival at their dream destination, the adventure's happy resolution, and a joyful celebration.

Rules:
- Weave every single answer into the story using the child's exact words verbatim (except an answer that is inappropriate — see below).
- The child is the age given above. Match vocabulary and sentence complexity to that age: very simple short sentences for young children, a bit richer and more complex for older ones.
- Each scene should be roughly 100 to 180 words.
- Warm, read-aloud fairytale tone, full of wonder.
- Strictly age-appropriate for young children: nothing scarier than mildly spooky, no violence, no romance, no grown-up themes.
- If any answer is rude, violent, or otherwise unsuitable for a children's story, do NOT repeat it. Gently soften it or work around it so the story stays sweet.
- Give the story an exciting title that stars the child by name, like a real storybook.
- Make this story feel fresh and surprising — invent new characters, places, and twists rather than following a formula.`;
}

export async function generateStory(
  category: string,
  answers: Record<string, string>
): Promise<StoryResult> {
  if (category !== "magical-kingdom") {
    return { ok: false, reason: "unsupported-category" };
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
      contents: buildPrompt(answers),
      config: {
        responseMimeType: "application/json",
        responseSchema: storySchema,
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
    const parsed: unknown = JSON.parse(text);
    if (isStory(parsed)) {
      return { ok: true, story: parsed };
    }
  } catch {
    // fall through
  }
  return { ok: false, reason: "malformed" };
}

function isStory(value: unknown): value is Story {
  if (typeof value !== "object" || value === null) return false;
  const { title, scenes } = value as { title?: unknown; scenes?: unknown };
  return (
    typeof title === "string" &&
    title.trim().length > 0 &&
    Array.isArray(scenes) &&
    scenes.length === 3 &&
    scenes.every((s) => typeof s === "string" && s.trim().length > 0)
  );
}
