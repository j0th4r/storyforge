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

// Tight budget: the anchor gates all three scenes, so it must resolve quickly.
export const ANCHOR_IMAGE_TIMEOUT_MS = 12_000;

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

// The hero-anchor: one internal portrait of the child's hero, kept as raw image
// bytes so it can be re-fed as a conditioning reference to every scene. It is
// never streamed to the client and never displayed — not a fourth picture. The
// shape is plain strings, so no SDK type ever escapes this module.
export type HeroAnchor = { data: string; mimeType: string };

export type AnchorResult = { ok: true; anchor: HeroAnchor } | ImageFailure;

const safetySettings: SafetySetting[] = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({
  category,
  threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
}));

function buildScenePrompt(sceneText: string, hasAnchor: boolean): string {
  const anchorLine = hasAnchor
    ? "A reference portrait of the hero is provided as an image. Draw the SAME character — same face, hair, outfit, colors, and companions — so the hero looks like one consistent person across the whole adventure. "
    : "";
  return `Illustrate this single scene from a children's fairytale set in a magical kingdom. Draw one warm, wholesome picture that captures the moment, the hero, and the characters described:

"""
${sceneText}
"""

${anchorLine}${STYLE_PROMPT}`;
}

const answerLabels: Record<string, string> = {
  name: "name",
  heroType: "kind of hero",
  animal: "favorite animal companion",
  color: "favorite color",
  item: "special item they carry",
  sidekick: "trusty sidekick's name",
};

function buildAnchorPrompt(answers: Record<string, string>): string {
  const details = Object.entries(answerLabels)
    .map(([id, label]) => {
      const value = answers[id]?.trim();
      return value ? `- ${label}: ${value}` : null;
    })
    .filter((line): line is string => line !== null)
    .join("\n");

  return `Draw a single character reference portrait of the hero of a children's fairytale, standing alone against a plain soft background, facing forward, full body, so this exact character can be redrawn consistently in later scenes.

The hero:
${details}

Feature their favorite color prominently in what they wear, and include their animal companion and sidekick beside them if named. One clear, friendly hero portrait — no scene, no background story, just the character.

${STYLE_PROMPT}`;
}

// Generate the internal hero-anchor portrait from the child's answers. Returns
// raw image bytes (kept in this module) on success, or a typed failure. The
// anchor is used purely as a conditioning reference for the scene images.
export async function generateHeroAnchor(
  answers: Record<string, string>
): Promise<AnchorResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ok: false, reason: "missing-key" };
  }

  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ANCHOR_IMAGE_TIMEOUT_MS);
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: buildAnchorPrompt(answers),
      config: {
        responseModalities: ["IMAGE"],
        safetySettings,
        abortSignal: controller.signal,
      },
    });
    const mapped = imageFromResponse(response);
    return mapped.ok ? { ok: true, anchor: mapped.image } : mapped;
  } catch {
    return {
      ok: false,
      reason: controller.signal.aborted ? "timeout" : "api-error",
    };
  } finally {
    clearTimeout(timer);
  }
}

// Generate one bespoke illustration for a scene, conditioned on that scene's
// generated text plus the shared style, and — when provided — the hero anchor so
// the hero stays the same character across scenes. Returns a base64 data URI on
// success or a typed failure on any degradation — SDK types never escape here.
export async function generateSceneImage(
  sceneText: string,
  anchor?: HeroAnchor
): Promise<ImageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ok: false, reason: "missing-key" };
  }

  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SCENE_IMAGE_TIMEOUT_MS);
  const prompt = buildScenePrompt(sceneText, anchor !== undefined);
  const contents = anchor
    ? [
        { text: prompt },
        { inlineData: { data: anchor.data, mimeType: anchor.mimeType } },
      ]
    : prompt;
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents,
      config: {
        responseModalities: ["IMAGE"],
        safetySettings,
        abortSignal: controller.signal,
      },
    });
    const mapped = imageFromResponse(response);
    return mapped.ok
      ? { ok: true, dataUri: `data:${mapped.image.mimeType};base64,${mapped.image.data}` }
      : mapped;
  } catch {
    return {
      ok: false,
      reason: controller.signal.aborted ? "timeout" : "api-error",
    };
  } finally {
    clearTimeout(timer);
  }
}

// A blocked image surfaces either as a prompt-level blockReason or a candidate
// finishReason — the image models report content blocks on the candidate, so
// checking only promptFeedback would mislabel a safety block as "malformed".
const SAFETY_FINISH_REASONS = new Set([
  "SAFETY",
  "IMAGE_SAFETY",
  "PROHIBITED_CONTENT",
  "IMAGE_PROHIBITED_CONTENT",
  "BLOCKLIST",
  "SPII",
]);

// Map a raw GenAI response to a typed result: safety block, malformed (no image
// came back), or the extracted image bytes. The SDK response is read through a
// minimal structural type so nothing SDK-shaped escapes the module.
function imageFromResponse(response: {
  promptFeedback?: { blockReason?: unknown };
  candidates?: {
    finishReason?: string;
    content?: {
      parts?: { inlineData?: { data?: string; mimeType?: string } }[];
    };
  }[];
}): { ok: true; image: HeroAnchor } | ImageFailure {
  if (response.promptFeedback?.blockReason) {
    return { ok: false, reason: "safety" };
  }
  const candidate = response.candidates?.[0];
  if (candidate?.finishReason && SAFETY_FINISH_REASONS.has(candidate.finishReason)) {
    return { ok: false, reason: "safety" };
  }
  const image = extractInlineImage(candidate?.content?.parts);
  return image ? { ok: true, image } : { ok: false, reason: "malformed" };
}

// Pull the first inline image part out of the response as raw bytes. The SDK's
// Part type stays contained here; callers only ever see plain strings.
function extractInlineImage(
  parts: { inlineData?: { data?: string; mimeType?: string } }[] | undefined
): HeroAnchor | null {
  if (!parts) return null;
  for (const part of parts) {
    const data = part.inlineData?.data;
    const mimeType = part.inlineData?.mimeType;
    if (data && mimeType?.startsWith("image/")) {
      return { data, mimeType };
    }
  }
  return null;
}
