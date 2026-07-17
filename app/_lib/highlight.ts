export type Segment = { text: string; highlight: boolean };

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Scans story text for verbatim occurrences of the child's answers and splits
// it into highlighted and plain segments. Pure and side-effect free; text with
// no matches degrades to a single plain segment.
export function highlightAnswers(
  text: string,
  answers: Record<string, string>
): Segment[] {
  const terms = Array.from(
    new Set(Object.values(answers).map((a) => a.trim()).filter(Boolean))
  ).sort((a, b) => b.length - a.length);

  if (terms.length === 0) return [{ text, highlight: false }];

  // Longest terms first so a longer answer wins over a shorter substring at the
  // same position; word boundaries avoid matching inside larger words.
  const pattern = terms.map(escapeRegExp).join("|");
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`,
    "giu"
  );

  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(re)) {
    const start = match.index;
    if (start > last) {
      segments.push({ text: text.slice(last, start), highlight: false });
    }
    segments.push({ text: match[0], highlight: true });
    last = start + match[0].length;
  }
  if (last < text.length) {
    segments.push({ text: text.slice(last), highlight: false });
  }
  return segments;
}
