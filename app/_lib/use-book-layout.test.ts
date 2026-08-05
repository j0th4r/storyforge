import { describe, expect, it } from "vitest";
import { LEAF_DIMENSIONS } from "./leaf-geometry";
import { resolveBookLayout, SPREAD_MIN_WIDTH } from "./use-book-layout";

const NATURAL_SPREAD_WIDTH = LEAF_DIMENSIONS.spread.width * 2;
const NATURAL_SINGLE_WIDTH = LEAF_DIMENSIONS.single.width;

describe("resolveBookLayout", () => {
  it("renders spread at full scale once there is room for its natural width", () => {
    expect(resolveBookLayout(NATURAL_SPREAD_WIDTH)).toEqual({
      layout: "spread",
      scale: 1,
    });
    expect(resolveBookLayout(NATURAL_SPREAD_WIDTH + 400)).toEqual({
      layout: "spread",
      scale: 1,
    });
  });

  it("shrinks spread proportionally down to its minimum width", () => {
    const { layout, scale } = resolveBookLayout(SPREAD_MIN_WIDTH);
    expect(layout).toBe("spread");
    expect(scale).toBeCloseTo(SPREAD_MIN_WIDTH / NATURAL_SPREAD_WIDTH);
  });

  it("falls back to single below the spread minimum width, rather than shrinking spread further", () => {
    // SPREAD_MIN_WIDTH is set to twice single's native width, so this much
    // room is still more than single needs — it renders at full scale.
    expect(resolveBookLayout(SPREAD_MIN_WIDTH - 1)).toEqual({
      layout: "single",
      scale: 1,
    });
  });

  it("shrinks single proportionally when the container is narrower than its native width", () => {
    const width = NATURAL_SINGLE_WIDTH - 100;
    const { layout, scale } = resolveBookLayout(width);
    expect(layout).toBe("single");
    expect(scale).toBeCloseTo(width / NATURAL_SINGLE_WIDTH);
  });
});
