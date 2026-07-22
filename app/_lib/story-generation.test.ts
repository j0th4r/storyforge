import { describe, expect, it } from "vitest";
import {
  parseOpeningGenerationResult,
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
});
