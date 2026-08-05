import { describe, expect, it } from "vitest";
import { resolveChoicesSlot } from "./choices-slot";

const CURRENT = "scene-2";

describe("resolveChoicesSlot", () => {
  it("shows the choices while nothing is being written", () => {
    expect(
      resolveChoicesSlot({
        currentNodeId: CURRENT,
        currentNodeIsEnding: false,
        sceneWriting: { status: "idle" },
      })
    ).toEqual({ kind: "choices" });
  });

  it("shows that a scene is being written instead of the choices", () => {
    expect(
      resolveChoicesSlot({
        currentNodeId: CURRENT,
        currentNodeIsEnding: false,
        sceneWriting: {
          status: "pending",
          parentNodeId: CURRENT,
          choiceLabel: "Follow the singing river",
        },
      })
    ).toEqual({ kind: "writing", choiceLabel: "Follow the singing river" });
  });

  it("shows the same writing state whichever way the child continued", () => {
    for (const choiceLabel of [
      "Climb the beanstalk",
      "Ride the cloud home",
      "Finish this adventure",
    ]) {
      expect(
        resolveChoicesSlot({
          currentNodeId: CURRENT,
          currentNodeIsEnding: false,
          sceneWriting: {
            status: "pending",
            parentNodeId: CURRENT,
            choiceLabel,
          },
        })
      ).toEqual({ kind: "writing", choiceLabel });
    }
  });

  it("keeps the choices when the scene being written follows a different scene", () => {
    // The child turned back to an earlier scene while a write was in flight.
    expect(
      resolveChoicesSlot({
        currentNodeId: CURRENT,
        currentNodeIsEnding: false,
        sceneWriting: {
          status: "pending",
          parentNodeId: "scene-1",
          choiceLabel: "Follow the singing river",
        },
      })
    ).toEqual({ kind: "choices" });
  });

  it("brings the choices back when the write fails, so the retry is reachable", () => {
    expect(
      resolveChoicesSlot({
        currentNodeId: CURRENT,
        currentNodeIsEnding: false,
        sceneWriting: {
          status: "error",
          parentNodeId: CURRENT,
        },
      })
    ).toEqual({ kind: "choices" });
  });

  it("shows the ending rather than choices once the path is finished", () => {
    expect(
      resolveChoicesSlot({
        currentNodeId: CURRENT,
        currentNodeIsEnding: true,
        sceneWriting: { status: "idle" },
      })
    ).toEqual({ kind: "ending" });
  });
});
