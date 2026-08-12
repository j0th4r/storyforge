import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `story-generator.ts` imports "server-only", whose default entry throws when
// loaded outside a React Server Component. Neutralise it so the module can be
// exercised in the node test environment.
vi.mock("server-only", () => ({}));

import type { OpeningGenerationRequest } from "../story-generation";
import { generateStoryScene } from "./story-generator";

function openingRequest(category: string): OpeningGenerationRequest {
  return {
    category,
    operation: "opening",
    answers: {
      name: "Mina",
      age: "7",
      heroType: "detective",
      sidekick: "Oakley",
      animal: "owl",
      color: "golden",
      power: "tracking",
      food: "tacos",
      fear: "darkness",
      dreamPlace: "secret clearing",
      item: "magnifying glass",
      quality: "kindness",
    },
    activePath: [],
  };
}

describe("generateStoryScene category gate", () => {
  const originalKey = process.env.GROQ_API_KEY;

  beforeEach(() => {
    // Unset the key so a category that clears the gate stops at "missing-key",
    // proving it passed the gate without making a network call.
    delete process.env.GROQ_API_KEY;
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
  });

  it("rejects an unknown category", async () => {
    const result = await generateStoryScene(openingRequest("no-such-place"));
    expect(result).toEqual({ ok: false, reason: "unsupported-category" });
  });

  it("rejects a coming-soon category", async () => {
    const result = await generateStoryScene(openingRequest("ocean-quest"));
    expect(result).toEqual({ ok: false, reason: "unsupported-category" });
  });

  it("lets the playable forest-mystery category through the gate", async () => {
    const result = await generateStoryScene(openingRequest("forest-mystery"));
    expect(result).toEqual({ ok: false, reason: "missing-key" });
  });

  it("lets the playable superhero-city category through the gate", async () => {
    const result = await generateStoryScene(openingRequest("superhero-city"));
    
  it("lets the playable ocean-quest category through the gate", async () => {
    const result = await generateStoryScene(openingRequest("ocean-quest"));
    
  it("lets the playable space-adventure category through the gate", async () => {
    const result = await generateStoryScene(openingRequest("space-adventure"));
    expect(result).toEqual({ ok: false, reason: "missing-key" });
  });

  it("still lets magical-kingdom through the gate", async () => {
    const result = await generateStoryScene(openingRequest("magical-kingdom"));
    expect(result).toEqual({ ok: false, reason: "missing-key" });
  });
});
