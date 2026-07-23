import { describe, expect, it } from "vitest";
import {
  parseConclusionGenerationResult,
  parseContinuationGenerationResult,
  parseOpeningGenerationResult,
  parseRewriteGenerationResult,
  parseStoryGenerationRequest,
} from "./story-generation";

const openingText = Array.from(
  { length: 100 },
  (_, index) => `word${index + 1}`
).join(" ");

describe("parseOpeningGenerationResult", () => {
  it("accepts one bounded opening scene with exactly two distinct suggestions", () => {
    expect(
      parseOpeningGenerationResult({
        operation: "opening",
        title: "Mina and the Moonlit Gate",
        scene: {
          text: openingText,
          mapLabel: "Moonlit Gate",
          normalizedDecision: null,
          isEnding: false,
          suggestions: ["Open the silver gate", "Follow the singing fox"],
        },
      })
    ).toEqual({
      operation: "opening",
      title: "Mina and the Moonlit Gate",
      scene: {
        text: openingText,
        mapLabel: "Moonlit Gate",
        normalizedDecision: null,
        isEnding: false,
        suggestions: ["Open the silver gate", "Follow the singing fox"],
      },
    });
  });

  it("rejects out-of-bounds prose, duplicate suggestions, and ending-shaped output", () => {
    const valid = {
      operation: "opening",
      title: "Mina and the Moonlit Gate",
      scene: {
        text: openingText,
        mapLabel: "Moonlit Gate",
        normalizedDecision: null,
        isEnding: false,
        suggestions: ["Open the silver gate", "Follow the singing fox"],
      },
    };

    expect(
      parseOpeningGenerationResult({
        ...valid,
        scene: {
          ...valid.scene,
          text: Array.from({ length: 89 }, () => "word").join(" "),
        },
      })
    ).toBeNull();
    expect(
      parseOpeningGenerationResult({
        ...valid,
        scene: {
          ...valid.scene,
          suggestions: ["Open the silver gate", "open the silver gate"],
        },
      })
    ).toBeNull();
    expect(
      parseOpeningGenerationResult({
        ...valid,
        scene: { ...valid.scene, isEnding: true },
      })
    ).toBeNull();
  });
});

describe("parseStoryGenerationRequest", () => {
  it("accepts an opening request only when every questionnaire answer is present", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "opening",
          answers: { name: "Mina", age: "8" },
          activePath: [],
        },
        ["name", "age"]
      )
    ).toEqual({
      category: "magical-kingdom",
      operation: "opening",
      answers: { name: "Mina", age: "8" },
      activePath: [],
    });

    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "opening",
          answers: { name: "Mina" },
          activePath: [],
        },
        ["name", "age"]
      )
    ).toBeNull();
  });

  const validPathScene = {
    text: "Mina and Pip discovered a moonlit gate beside the castle.",
    mapLabel: "Moonlit Gate",
    normalizedDecision: null,
    isEnding: false,
  };

  it("accepts a continuation request with a custom choice within the length limit", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "continuation",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
          selectedChoice: {
            label: "Sneak past the sleepy dragon",
            source: "custom",
          },
        },
        ["name", "age"]
      )
    ).toEqual({
      category: "magical-kingdom",
      operation: "continuation",
      answers: { name: "Mina", age: "8" },
      activePath: [validPathScene],
      selectedChoice: {
        label: "Sneak past the sleepy dragon",
        source: "custom",
      },
    });
  });

  it("trims custom choice whitespace and rejects empty or overlong custom input", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "continuation",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
          selectedChoice: { label: "  Sneak past the dragon  ", source: "custom" },
        },
        ["name", "age"]
      )
    ).toEqual(
      expect.objectContaining({
        selectedChoice: { label: "Sneak past the dragon", source: "custom" },
      })
    );

    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "continuation",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
          selectedChoice: { label: "   ", source: "custom" },
        },
        ["name", "age"]
      )
    ).toBeNull();

    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "continuation",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
          selectedChoice: {
            label: "a".repeat(161),
            source: "custom",
          },
        },
        ["name", "age"]
      )
    ).toBeNull();
  });

  it("rejects a selected choice with an unknown source", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "continuation",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
          selectedChoice: { label: "Sneak past the dragon", source: "finish" },
        },
        ["name", "age"]
      )
    ).toBeNull();
  });
});

describe("parseContinuationGenerationResult", () => {
  const continuationText = Array.from(
    { length: 100 },
    (_, index) => `word${index + 1}`
  ).join(" ");

  it("accepts a valid continuation scene with a normalized decision", () => {
    expect(
      parseContinuationGenerationResult({
        operation: "continuation",
        scene: {
          text: continuationText,
          mapLabel: "Rosebush Path",
          normalizedDecision: "Tiptoe to the humming rosebush",
          isEnding: false,
          suggestions: ["Smell the roses", "Listen closer"],
        },
      })
    ).toEqual({
      operation: "continuation",
      scene: {
        text: continuationText,
        mapLabel: "Rosebush Path",
        normalizedDecision: "Tiptoe to the humming rosebush",
        isEnding: false,
        suggestions: ["Smell the roses", "Listen closer"],
      },
    });
  });

  it("rejects a continuation scene missing a normalized decision", () => {
    expect(
      parseContinuationGenerationResult({
        operation: "continuation",
        scene: {
          text: continuationText,
          mapLabel: "Rosebush Path",
          normalizedDecision: null,
          isEnding: false,
          suggestions: ["Smell the roses", "Listen closer"],
        },
      })
    ).toBeNull();
  });
});

describe("parseConclusionGenerationResult", () => {
  const endingText = Array.from(
    { length: 100 },
    (_, index) => `word${index + 1}`
  ).join(" ");

  it("accepts a valid ending scene with no suggestions", () => {
    expect(
      parseConclusionGenerationResult({
        operation: "conclusion",
        scene: {
          text: endingText,
          mapLabel: "A Happy Return",
          normalizedDecision: "Finish the adventure here",
          isEnding: true,
        },
      })
    ).toEqual({
      operation: "conclusion",
      scene: {
        text: endingText,
        mapLabel: "A Happy Return",
        normalizedDecision: "Finish the adventure here",
        isEnding: true,
      },
    });
  });

  it("rejects an ending scene that also includes suggestions", () => {
    expect(
      parseConclusionGenerationResult({
        operation: "conclusion",
        scene: {
          text: endingText,
          mapLabel: "A Happy Return",
          normalizedDecision: "Finish the adventure here",
          isEnding: true,
          suggestions: ["Smell the roses", "Listen closer"],
        },
      })
    ).toBeNull();
  });

  it("rejects an ending scene shaped as non-ending or out of length bounds", () => {
    expect(
      parseConclusionGenerationResult({
        operation: "conclusion",
        scene: {
          text: endingText,
          mapLabel: "A Happy Return",
          normalizedDecision: "Finish the adventure here",
          isEnding: false,
        },
      })
    ).toBeNull();

    expect(
      parseConclusionGenerationResult({
        operation: "conclusion",
        scene: {
          text: Array.from({ length: 89 }, () => "word").join(" "),
          mapLabel: "A Happy Return",
          normalizedDecision: "Finish the adventure here",
          isEnding: true,
        },
      })
    ).toBeNull();
  });

  it("rejects an ending scene missing a normalized decision", () => {
    expect(
      parseConclusionGenerationResult({
        operation: "conclusion",
        scene: {
          text: endingText,
          mapLabel: "A Happy Return",
          normalizedDecision: "",
          isEnding: true,
        },
      })
    ).toBeNull();
  });
});

describe("parseRewriteGenerationResult", () => {
  const rewriteText = Array.from(
    { length: 100 },
    (_, index) => `word${index + 1}`
  ).join(" ");

  it("accepts a valid rewrite scene with exactly two distinct suggestions", () => {
    expect(
      parseRewriteGenerationResult({
        operation: "rewrite",
        scene: {
          text: rewriteText,
          mapLabel: "Shimmering Path",
          normalizedDecision: null,
          isEnding: false,
          suggestions: ["Follow the shimmer", "Call out to the woods"],
        },
      })
    ).toEqual({
      operation: "rewrite",
      scene: {
        text: rewriteText,
        mapLabel: "Shimmering Path",
        normalizedDecision: null,
        isEnding: false,
        suggestions: ["Follow the shimmer", "Call out to the woods"],
      },
    });
  });

  it("rejects an ending-shaped or incorrectly sized rewrite result", () => {
    const valid = {
      operation: "rewrite",
      scene: {
        text: rewriteText,
        mapLabel: "Shimmering Path",
        normalizedDecision: null,
        isEnding: false,
        suggestions: ["Follow the shimmer", "Call out to the woods"],
      },
    };

    expect(
      parseRewriteGenerationResult({
        ...valid,
        scene: { ...valid.scene, isEnding: true },
      })
    ).toBeNull();
    expect(
      parseRewriteGenerationResult({
        ...valid,
        scene: {
          ...valid.scene,
          text: Array.from({ length: 89 }, () => "word").join(" "),
        },
      })
    ).toBeNull();
    expect(
      parseRewriteGenerationResult({
        ...valid,
        scene: {
          ...valid.scene,
          suggestions: ["Follow the shimmer", "follow the shimmer"],
        },
      })
    ).toBeNull();
  });
});

describe("parseStoryGenerationRequest rewrite operation", () => {
  const validPathScene = {
    text: "Mina and Pip discovered a moonlit gate beside the castle.",
    mapLabel: "Moonlit Gate",
    normalizedDecision: null,
    isEnding: false,
  };

  it("accepts a rewrite request with an active path and no selected choice", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "rewrite",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
        },
        ["name", "age"]
      )
    ).toEqual({
      category: "magical-kingdom",
      operation: "rewrite",
      answers: { name: "Mina", age: "8" },
      activePath: [validPathScene],
    });
  });

  it("rejects a rewrite request with an empty active path", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "rewrite",
          answers: { name: "Mina", age: "8" },
          activePath: [],
        },
        ["name", "age"]
      )
    ).toBeNull();
  });
});

describe("parseStoryGenerationRequest conclusion operation", () => {
  const validPathScene = {
    text: "Mina and Pip discovered a moonlit gate beside the castle.",
    mapLabel: "Moonlit Gate",
    normalizedDecision: null,
    isEnding: false,
  };

  it("accepts a conclusion request with an active path and no selected choice", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "conclusion",
          answers: { name: "Mina", age: "8" },
          activePath: [validPathScene],
        },
        ["name", "age"]
      )
    ).toEqual({
      category: "magical-kingdom",
      operation: "conclusion",
      answers: { name: "Mina", age: "8" },
      activePath: [validPathScene],
    });
  });

  it("rejects a conclusion request with an empty active path", () => {
    expect(
      parseStoryGenerationRequest(
        {
          category: "magical-kingdom",
          operation: "conclusion",
          answers: { name: "Mina", age: "8" },
          activePath: [],
        },
        ["name", "age"]
      )
    ).toBeNull();
  });
});
