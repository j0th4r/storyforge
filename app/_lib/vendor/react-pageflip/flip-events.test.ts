import { describe, expect, it } from "vitest";
import { classifyFlipEvent } from "./flip-events";

describe("classifyFlipEvent", () => {
  it("reads a turn the binding commanded as settled", () => {
    expect(
      classifyFlipEvent({ pageIndex: 9, expectedPage: 9, engineReady: true })
    ).toBe("settle");
  });

  it("reads a turn nobody commanded as the child's own", () => {
    expect(
      classifyFlipEvent({ pageIndex: 4, expectedPage: null, engineReady: true })
    ).toBe("user-turn");
  });

  it("reads a turn to somewhere other than the commanded page as the child's own", () => {
    // A drag can land mid-flight while a commanded turn is still outstanding.
    expect(
      classifyFlipEvent({ pageIndex: 4, expectedPage: 9, engineReady: true })
    ).toBe("user-turn");
  });

  describe("while the engine is still taking its first seat", () => {
    // Regression: loading a page list emits a `flip` for page 0 before the
    // engine honours `startPage`. Read as a turn the child made, it told the
    // app to go to the cover — so a book opening on the newest scene showed
    // the cover, with the scene's choices left unreachable.
    it("ignores the page-0 event a page-list load emits", () => {
      expect(
        classifyFlipEvent({ pageIndex: 0, expectedPage: 9, engineReady: false })
      ).toBe("ignore");
    });

    it("still settles the seat it was actually asked for", () => {
      expect(
        classifyFlipEvent({ pageIndex: 9, expectedPage: 9, engineReady: false })
      ).toBe("settle");
    });

    it("settles rather than ignores when the seat is page 0 itself", () => {
      // A story seated on the cover expects page 0, so the load's own event
      // is the settle — it must not be swallowed as setup noise.
      expect(
        classifyFlipEvent({ pageIndex: 0, expectedPage: 0, engineReady: false })
      ).toBe("settle");
    });

    it("ignores anything else, rather than inventing a turn", () => {
      expect(
        classifyFlipEvent({
          pageIndex: 3,
          expectedPage: null,
          engineReady: false,
        })
      ).toBe("ignore");
    });
  });
});
