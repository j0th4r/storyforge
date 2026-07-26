import { getCategory } from "../../_lib/categories";
import { generateStoryScene } from "../../_lib/server/story-generator";
import { parseStoryGenerationRequest } from "../../_lib/story-generation";

type ErrorCode =
  | "invalid-request"
  | "generation-unavailable"
  | "generation-timeout"
  | "safety-rejection"
  | "invalid-generation";

const failureResponses = {
  "unsupported-category": {
    status: 400,
    code: "invalid-request",
    message: "That adventure is not available yet.",
  },
  "unsupported-operation": {
    status: 400,
    code: "invalid-request",
    message: "That story action is not available yet.",
  },
  "missing-key": {
    status: 503,
    code: "generation-unavailable",
    message: "Sparkle cannot write right now. Please try again later.",
  },
  "api-error": {
    status: 502,
    code: "generation-unavailable",
    message: "Sparkle lost the story thread. Please try again.",
  },
  timeout: {
    status: 504,
    code: "generation-timeout",
    message: "Sparkle needs another moment. Please try again.",
  },
  safety: {
    status: 422,
    code: "safety-rejection",
    message: "Sparkle could not make a safe story from those answers.",
  },
  malformed: {
    status: 502,
    code: "invalid-generation",
    message: "Sparkle's story page came out jumbled. Please try again.",
  },
} as const satisfies Record<
  string,
  { status: number; code: ErrorCode; message: string }
>;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const categorySlug =
    typeof body === "object" &&
    body !== null &&
    "category" in body &&
    typeof body.category === "string"
      ? body.category
      : "";
  const category = getCategory(categorySlug);
  const parsed = category
    ? parseStoryGenerationRequest(
        body,
        category.questions.map((question) => question.id),
        category.questions
          .filter((question) => question.skippable)
          .map((question) => question.id)
      )
    : null;

  if (!parsed || category?.comingSoon) {
    return Response.json(
      {
        error: {
          code: "invalid-request" satisfies ErrorCode,
          message: "Those story details need another look.",
        },
      },
      { status: 400 }
    );
  }

  const result = await generateStoryScene(parsed);
  if (!result.ok) {
    const failure = failureResponses[result.reason];
    const isCustomChoiceSafetyRejection =
      result.reason === "safety" &&
      parsed.operation === "continuation" &&
      parsed.selectedChoice.source === "custom";
    return Response.json(
      {
        error: {
          code: failure.code,
          message: isCustomChoiceSafetyRejection
            ? "That idea can't be part of the story. Please try a kinder idea."
            : failure.message,
        },
      },
      { status: failure.status }
    );
  }

  return Response.json(result.result, {
    headers: { "Cache-Control": "no-store" },
  });
}
