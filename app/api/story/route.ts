import { generateStory } from "../../_lib/server/story-generator";

function parseBody(
  body: unknown
): { category: string; answers: Record<string, string> } | null {
  if (typeof body !== "object" || body === null) return null;
  const { category, answers } = body as { category?: unknown; answers?: unknown };
  if (typeof category !== "string") return null;
  if (typeof answers !== "object" || answers === null) return null;
  if (!Object.values(answers).every((v) => typeof v === "string")) return null;
  return { category, answers: answers as Record<string, string> };
}

export async function POST(request: Request) {
  let parsed: ReturnType<typeof parseBody>;
  try {
    parsed = parseBody(await request.json());
  } catch {
    parsed = null;
  }
  if (!parsed) {
    return Response.json({ error: "invalid request" }, { status: 400 });
  }

  const result = await generateStory(parsed.category, parsed.answers);
  if (result.ok) {
    return Response.json({ story: result.story });
  }
  return Response.json({ fallback: true });
}
