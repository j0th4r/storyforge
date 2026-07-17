import "server-only";
import {
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  type SafetySetting,
} from "@google/genai";

// The Nano Banana image model, mirroring GEMINI_MODEL as a single tunable knob.
export const IMAGE_MODEL = "gemini-2.5-flash-image";

// Generous per-scene budget: scene images run concurrently with the child
// reading scene one and block nothing, so a slow one simply never swaps in.
export const SCENE_IMAGE_TIMEOUT_MS = 20_000;

// The single knob for the whole look. Derived from the existing Magical Kingdom
// SVGs (magical-kingdom.svg, scene-dragon.svg, cloud-castle.svg): flat storybook
// vector art, soft pastels of sky blue, warm cream, sunset orange, rose pink and
// golden yellow, rounded friendly shapes, gentle shading, picture-book register.
// Appended to every image prompt so tuning the aesthetic is a one-line change.
export const STYLE_PROMPT =
  "Art style: a flat storybook vector illustration for a young children's picture book. " +
  "Soft pastel palette of sky blue, warm cream, sunset orange, rose pink, and golden yellow. " +
  "Rounded, friendly shapes with clean simple outlines and gentle, soft shading — no harsh gradients, no photographic detail. " +
  "Whimsical, warm, and wholesome, in the same picture-book register as classic hand-drawn fairytale illustrations. " +
  "A single centered scene with plenty of open space. Do NOT include any text, letters, words, numbers, or captions. " +
  "Stylized and illustrated, never photorealistic.";

export type ImageFailure = {
  ok: false;
  reason: "missing-key" | "api-error" | "timeout" | "safety" | "malformed";
};

export type ImageResult = { ok: true; dataUri: string } | ImageFailure;

const safetySettings: SafetySetting[] = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({
  category,
  threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
}));

function buildScenePrompt(sceneText: string): string {
  return `Illustrate this single scene from a children's fairytale set in a magical kingdom. Draw one warm, wholesome picture that captures the moment, the hero, and the characters described:

"""
${sceneText}
"""

${STYLE_PROMPT}`;
}

// Generate one bespoke illustration for a scene, conditioned on that scene's
// generated text plus the shared style. Returns a base64 data URI on success or
// a typed failure on any degradation — SDK types never escape this module.
export async function generateSceneImage(
  sceneText: string
): Promise<ImageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ok: false, reason: "missing-key" };
  }

  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SCENE_IMAGE_TIMEOUT_MS);
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: buildScenePrompt(sceneText),
      config: {
        responseModalities: ["IMAGE"],
        safetySettings,
        abortSignal: controller.signal,
      },
    });
    if (response.promptFeedback?.blockReason) {
      return { ok: false, reason: "safety" };
    }
    const dataUri = extractImage(response.candidates?.[0]?.content?.parts);
    return dataUri
      ? { ok: true, dataUri }
      : { ok: false, reason: "malformed" };
  } catch {
    return {
      ok: false,
      reason: controller.signal.aborted ? "timeout" : "api-error",
    };
  } finally {
    clearTimeout(timer);
  }
}

// Pull the first inline image part out of the response and shape it as a data
// URI. The SDK's Part type stays contained here; callers only ever see strings.
function extractImage(
  parts: { inlineData?: { data?: string; mimeType?: string } }[] | undefined
): string | null {
  if (!parts) return null;
  for (const part of parts) {
    const data = part.inlineData?.data;
    const mimeType = part.inlineData?.mimeType;
    if (data && mimeType?.startsWith("image/")) {
      return `data:${mimeType};base64,${data}`;
    }
  }
  return null;
}
