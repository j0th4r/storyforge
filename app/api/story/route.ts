import { generateStory } from "../../_lib/server/story-generator";
import { generateSceneImage } from "../../_lib/server/image-generator";
import { encodeFrame, type StoryFrame } from "../../_lib/story-stream";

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
  const { category, answers } = parsed;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (frame: StoryFrame) =>
        controller.enqueue(encoder.encode(encodeFrame(frame)));

      // Text first: the story frame carries the generated story, or a fallback
      // signal telling the client to render the template story — exactly the
      // two outcomes of today's JSON response, now as NDJSON frames.
      const result = await generateStory(category, answers);
      if (!result.ok) {
        // No generated text → no bespoke art; the client renders the template
        // story and its static SVGs exactly as today. This also gates images to
        // magical-kingdom for free, since only that category returns ok text.
        write({ type: "text", fallback: true });
        controller.close();
        return;
      }

      write({ type: "text", story: result.story });

      // Fan out the three scene images in parallel, each conditioned on its own
      // scene text. Emit an image frame per scene as it resolves; a scene that
      // fails simply never emits and the child keeps its static SVG.
      await Promise.all(
        result.story.scenes.map(async (sceneText, index) => {
          const image = await generateSceneImage(sceneText);
          if (image.ok) {
            write({ type: "image", index, dataUri: image.dataUri });
          }
        })
      );

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
