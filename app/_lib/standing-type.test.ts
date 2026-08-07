import { describe, expect, it } from "vitest";
import { standingTypeLayers, STANDING_TYPE_LAYER_COUNT } from "./standing-type";

describe("standingTypeLayers", () => {
  it("puts the back of the stack on the paper and the face at full depth", () => {
    const layers = standingTypeLayers({ count: 10, depth: 12 });

    expect(layers).toHaveLength(10);
    expect(layers[0]).toEqual({ z: 0, face: 0 });
    expect(layers[9]).toEqual({ z: 12, face: 100 });
  });

  it("renders the face in undiluted terracotta, never a mix", () => {
    // The One Terracotta Rule: the letter the child reads is the brand color
    // exactly. Only the cut edge behind it is allowed to fade into paper.
    const { face } = standingTypeLayers().at(-1)!;

    expect(face).toBe(100);
  });

  it("steps evenly, so the cut edge reads as one solid slab", () => {
    const layers = standingTypeLayers({ count: 5, depth: 12 });

    expect(layers.map((l) => l.z)).toEqual([0, 3, 6, 9, 12]);
    expect(layers.map((l) => l.face)).toEqual([0, 25, 50, 75, 100]);
  });

  it("keeps the gap under the banding threshold at the default count", () => {
    const layers = standingTypeLayers();
    const gaps = layers.slice(1).map((l, i) => l.z - layers[i].z);

    // Above ~1.5px the individual sheets separate and the slab reads as
    // stripes rather than as one cut edge.
    expect(Math.max(...gaps)).toBeLessThanOrEqual(1.5);
  });

  it("halves to a shallower slab without changing the ramp", () => {
    const shallow = standingTypeLayers({ depth: 6 });

    expect(shallow.at(-1)!.z).toBe(6);
    expect(shallow.map((l) => l.face)).toEqual(
      standingTypeLayers({ depth: 12 }).map((l) => l.face)
    );
  });

  it("collapses a single layer onto the face rather than dividing by zero", () => {
    expect(standingTypeLayers({ count: 1, depth: 12 })).toEqual([
      { z: 12, face: 100 },
    ]);
  });

  it("has no stack to draw below one layer", () => {
    expect(standingTypeLayers({ count: 0 })).toEqual([]);
    expect(standingTypeLayers({ count: -3 })).toEqual([]);
  });

  it("defaults to the documented layer count", () => {
    expect(standingTypeLayers()).toHaveLength(STANDING_TYPE_LAYER_COUNT);
  });
});
