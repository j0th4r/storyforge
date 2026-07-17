# PRD: Gemini-Generated Stories — Magical Kingdom

## Problem Statement

Every child who plays the Magical Kingdom adventure gets the exact same story. Their twelve answers are spliced into a fixed three-scene template, so replaying is pointless once you've seen it — the words change but the adventure never does. The most magical promise of the app ("your answers make the story") is only shallowly true.

## Solution

When a child finishes the twelve questions, Gemini writes a brand-new, one-of-a-kind three-scene story built around their answers — their name, sidekick, fears, and favorite things woven into a fresh adventure every time. The child's own words stay visibly highlighted in the text, the existing scene illustrations remain, and a new "Tell it again!" button spins a completely different story from the same answers. If the AI is slow or unavailable, the child seamlessly gets the classic template story instead — never an error screen.

## User Stories

1. As a child, I want a brand-new story written from my answers, so that every playthrough feels like my own unique adventure.
2. As a child, I want to see my exact words highlighted in the story, so that I can spot the parts I created.
3. As a child, I want a fun loading screen with Sparkle while my story is being written, so that the wait feels like part of the magic.
4. As a child, I want the story to arrive within a few seconds, so that I don't lose interest waiting.
5. As a child, I want a "Tell it again!" button, so that I can get a totally different story without retyping my answers.
6. As a child, I want a "Play again" button, so that I can start over with new answers.
7. As a young child, I want the story written in words I can understand, so that I can read it myself or follow along.
8. As an older child, I want the story to be a bit richer and more complex, so that it doesn't feel babyish.
9. As a child, I want each scene to have its matching picture (castle, dragon, cloud castle), so that the story feels illustrated.
10. As a child, I want the story to have its own exciting title starring me, so that it feels like a real book.
11. As a child, I want a story even when the internet or AI service is having trouble, so that I'm never stuck at a broken screen.
12. As a parent, I want the story to always be gentle and age-appropriate, so that I can trust the app unsupervised.
13. As a parent, I want inappropriate typed answers softened or worked around rather than echoed back, so that a mischievous input doesn't produce an unsuitable story.
14. As a parent, I want the AI never to take more than ~15 seconds, so that my child isn't left waiting indefinitely.
15. As the developer, I want my Gemini API key kept server-side only, so that it can never leak to the browser.
16. As the developer, I want all Gemini specifics isolated behind one story-generation module, so that swapping models or providers later touches one place.
17. As the developer, I want the fallback template story rendered through the same story shape as generated stories, so that the UI has a single rendering path.
18. As the developer, I want the model name configurable in one place, so that upgrading models is a one-line change.
19. As the developer, I want the other categories untouched and still marked coming-soon, so that this ships incrementally.

## Implementation Decisions

- **Model**: `gemini-2.5-flash` — fast enough for the loading screen and fully capable of a children's story. Model name kept as a single configurable constant.
- **API key**: `GEMINI_API_KEY` in local env config, read only on the server. All Gemini calls go through a server route; nothing AI-related runs in the browser.
- **Story generator module** (deep module, server-side): takes the category and the child's answers, returns either a complete story or a typed failure. Encapsulates the Gemini client, prompt construction, structured-output JSON schema, safety settings, and the 15-second timeout. Callers never see Gemini SDK types.
- **Structured output contract**: the model returns `{ title, scenes: [text × 3] }` via Gemini's JSON-schema-constrained output — exactly three scenes matching the existing illustration beats (castle intro → perilous journey → triumphant arrival). Scene illustrations remain the existing static images, paired by position.
- **Prompt requirements**: use all twelve answers verbatim; adapt vocabulary and sentence complexity to the child's stated age; roughly 100–180 words per scene; warm read-aloud fairytale tone; strictly age-appropriate ("mildly spooky" ceiling); soften or route around any inappropriate answer rather than repeating it. Gemini safety thresholds set strictly.
- **Fallback**: the existing hardcoded template story is retained. Timeout (~15s), API error, malformed response, or safety block all silently serve the template story rendered from the child's answers — the child always gets a story, never an error state.
- **Template fallback renderer** (pure): converts the existing template scenes plus answers into the same story shape the generator returns, giving the UI one rendering path regardless of story source.
- **Answer highlighter** (pure, client-side): scans generated scene text for verbatim occurrences of the child's answers and wraps them in the existing amber highlight style. No model-emitted markers — degrades gracefully to unhighlighted text if the model paraphrases.
- **API route** (thin): accepts the answers, invokes the story generator, returns the story or a use-fallback signal. Shape follows the conventions in this Next.js version's bundled docs (breaking changes from prior versions — consult before implementing).
- **Finished-screen actions**: "🔄 Play again" restarts the questionnaire (existing behavior); new "✨ Tell it again!" regenerates a fresh story from the same answers.
- **Loading state**: after the final question, a Sparkle-branded loading screen with cycling messages ("Sparkle is writing your story… ✨") until the story arrives.
- **No streaming**: structured JSON output arrives whole; the story renders all at once.

## Testing Decisions

No automated tests for this feature (explicit decision — the repo has no test runner and one will not be added now). The pure modules (answer highlighter, template fallback renderer) were deliberately shaped as isolated functions so tests can be added cheaply later. Verification is manual: play through Magical Kingdom end-to-end, confirm generated story with highlights, confirm "Tell it again!" produces a different story, and confirm the fallback path by removing the API key.

## Out of Scope

- The other four categories (Forest Mystery, Space Adventure, Ocean Quest, Superhero City) — they remain coming-soon.
- Streaming story text into the UI.
- A separate input-moderation pass before generation (prompt-level guardrails + safety settings only).
- AI-generated or per-story illustrations — existing static SVGs stay.
- Saving, sharing, or printing stories; user accounts; story history.
- Rate limiting, caching, or cost controls beyond the single-call-per-story design.

## Further Notes

- This Next.js version (16.2.10) has breaking changes from its predecessors; the bundled docs in the installed package are the source of truth for route/server conventions.
- The 15-second timeout is the single knob balancing "AI story" vs. "child left waiting"; tune after observing real latencies.
- "Tell it again!" is intentionally cheap to build (the generation call already takes answers as input) and is the feature that most shows off generative stories to kids.
