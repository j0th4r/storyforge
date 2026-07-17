import { parseFrame, type StoryFrame } from "./story-stream";

// Client-side reader for the NDJSON story stream. Consumes a response body,
// buffers across chunk boundaries, and yields each complete frame as it parses.
// Malformed or partial lines are silently skipped by the codec, so a caller only
// ever sees well-formed, typed frames.
export async function* readFrames(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<StoryFrame> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        const frame = parseFrame(line);
        if (frame) yield frame;
      }
    }
    // Flush any trailing bytes and a final unterminated line.
    buffer += decoder.decode();
    const frame = parseFrame(buffer);
    if (frame) yield frame;
  } finally {
    reader.releaseLock();
  }
}
