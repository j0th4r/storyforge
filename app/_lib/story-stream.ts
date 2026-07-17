import type { Story } from "./story";

// The wire protocol for POST /api/story. The response is NDJSON — one JSON
// object (frame) per line. This module is the single, shared definition of that
// protocol: a pure codec with no I/O and no React coupling, so the server and
// the client agree on exactly one encoding.

// The text frame carries the generated story, or a fallback signal (mirroring
// today's `{ fallback: true }`) telling the client to render the template story.
export type TextFrame =
  | { type: "text"; story: Story }
  | { type: "text"; fallback: true };

// Image frames arrive later (Phase 2+): each scene's bespoke illustration as a
// base64 data URI, keyed by scene index. Defined here now so both sides share
// one protocol even while only the text frame is emitted.
export type ImageFrame = { type: "image"; index: number; dataUri: string };

export type StoryFrame = TextFrame | ImageFrame;

// Encode a frame to a single NDJSON line (JSON object + newline terminator).
export function encodeFrame(frame: StoryFrame): string {
  return JSON.stringify(frame) + "\n";
}

// Parse one NDJSON line into a typed frame. Returns null for anything that does
// not parse or does not match a known frame shape — blank lines, partial lines,
// and malformed JSON are all tolerated without throwing, so a garbled line can
// never spoil the stream.
export function parseFrame(line: string): StoryFrame | null {
  const trimmed = line.trim();
  if (trimmed.length === 0) return null;

  let value: unknown;
  try {
    value = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;

  const frame = value as Record<string, unknown>;
  switch (frame.type) {
    case "text":
      if (frame.fallback === true) return { type: "text", fallback: true };
      if (isStory(frame.story)) return { type: "text", story: frame.story };
      return null;
    case "image":
      if (
        (frame.index === 0 || frame.index === 1 || frame.index === 2) &&
        typeof frame.dataUri === "string"
      ) {
        return { type: "image", index: frame.index, dataUri: frame.dataUri };
      }
      return null;
    default:
      return null;
  }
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
