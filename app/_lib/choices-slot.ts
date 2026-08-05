/**
 * What the current scene's Choices Page is showing.
 *
 * One slot, one occupant: while Sparkle is writing the next Scene the Choices
 * give way to that state rather than sitting beside it, so a child can never
 * tap a Choice that no longer applies. The same three outcomes drive both
 * layouts — the Choices Page in `spread`, the block below the book in
 * `single` — because where it renders is a layout question and what it shows
 * is not.
 */
export type ChoicesSlot =
  | { kind: "writing"; choiceLabel: string }
  | { kind: "ending" }
  | { kind: "choices" };

/**
 * The part of StoryGame's inline generation state this decision needs: whether
 * a Scene is on its way, and which Scene it will follow. The kind of Choice
 * that started it — suggested, the child's own, or "Finish this adventure" —
 * deliberately plays no part, since all three are the same wait to a child.
 */
export type SceneWritingState =
  | { status: "idle" }
  | { status: "pending"; parentNodeId: string; choiceLabel: string }
  | { status: "error"; parentNodeId: string };

export function resolveChoicesSlot({
  currentNodeId,
  currentNodeIsEnding,
  sceneWriting,
}: {
  currentNodeId: string;
  currentNodeIsEnding: boolean;
  sceneWriting: SceneWritingState;
}): ChoicesSlot {
  // Only a write that follows the scene on display takes the slot. A child who
  // turns back to an earlier scene mid-write keeps that scene's Choices.
  if (
    sceneWriting.status === "pending" &&
    sceneWriting.parentNodeId === currentNodeId
  ) {
    return { kind: "writing", choiceLabel: sceneWriting.choiceLabel };
  }
  // A failure hands the slot back to the Choices, which carry the gentle
  // phrasing and the offer of another go.
  if (currentNodeIsEnding) return { kind: "ending" };
  return { kind: "choices" };
}
