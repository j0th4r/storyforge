# Plan: Gemini-Generated Stories — Magical Kingdom

> Source PRD: `docs/prd-gemini-story-generation.md`

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: One server route handler at `POST /api/story` (standard `route.ts` convention per the bundled Next.js 16.2.10 docs). It accepts `{ category, answers }` and returns either a complete story or a use-fallback signal. No other AI-related endpoints.
- **Story shape**: `{ title: string, scenes: [string, string, string] }` — exactly three scene texts, paired by position with the existing static illustrations (castle intro → perilous journey → triumphant arrival). Both generated and template stories resolve to this shape; the UI has a single rendering path.
- **Key modules**:
  - *Story generator* (server-only, deep module): encapsulates the Gemini client, prompt construction, JSON-schema-constrained output, safety settings, and the ~15s timeout. Returns the story shape or a typed failure — Gemini SDK types never escape it.
  - *Template fallback renderer* (pure): existing template scenes + answers → story shape.
  - *Answer highlighter* (pure, client-side): scans scene text for verbatim answers and wraps them in the existing amber highlight; degrades gracefully to plain text.
- **Model & key**: model name `gemini-2.5-flash` as a single configurable constant; `GEMINI_API_KEY` read server-side only from env.
- **Failure policy**: timeout, API error, malformed response, or safety block → silently render the template story from the child's answers. The child never sees an error state.
- **Scope guard**: only Magical Kingdom; the other four categories stay coming-soon and untouched.

---

## Phase 1: Unified story shape + template renderer

**User stories**: 9, 17

### What to build

Introduce the story shape and a pure template-fallback renderer that converts the existing Magical Kingdom template scenes plus the child's answers into that shape. Rework the finished screen to render from a story object — title, three scenes, each with its existing illustration paired by position — instead of interpolating template parts inline. No AI involved yet; the app behaves exactly as today, but through the single rendering path every later phase will use.

### Acceptance criteria

- [ ] A story-shape type of `{ title, scenes: [text × 3] }` exists and is the only input the finished screen renders from
- [ ] A pure function converts template scenes + answers into that shape
- [ ] Playing Magical Kingdom end-to-end shows the same story text, title, and illustrations as before the change
- [ ] Other categories remain coming-soon and unaffected

---

## Phase 2: Gemini generation end-to-end

**User stories**: 1, 7, 8, 10, 12, 13, 15, 16, 18, 19

### What to build

The real generative path: a server-only story generator module wrapping the Gemini client (model constant, JSON-schema-constrained `{ title, scenes × 3 }` output, strict safety settings), a thin `POST /api/story` route invoking it, and the client calling that route after the final question and rendering the result through the Phase 1 path. The prompt uses all twelve answers verbatim, adapts vocabulary and sentence complexity to the child's age, targets ~100–180 words per scene in a warm read-aloud fairytale tone, keeps content strictly age-appropriate ("mildly spooky" ceiling), and softens or routes around inappropriate answers rather than echoing them. A minimal "writing your story…" placeholder covers the wait (branded version comes in Phase 4).

### Acceptance criteria

- [ ] Finishing the questionnaire produces a Gemini-written story with a unique title starring the child, rendered with the three existing illustrations
- [ ] The story visibly uses the child's answers and reads age-appropriately for the stated age
- [ ] `GEMINI_API_KEY` and all Gemini SDK usage exist only in server code; nothing AI-related ships to the browser
- [ ] The model name is a single configurable constant
- [ ] Callers of the generator module see only the story shape or a typed failure, never SDK types

---

## Phase 3: Fallback + timeout hardening

**User stories**: 11, 14

### What to build

Make the generative path unbreakable from the child's perspective. The generator enforces a ~15-second timeout and returns a typed failure on timeout, API error, malformed/incomplete response, or safety block. The client treats any failure — including network errors reaching the route — by silently rendering the Phase 1 template story from the child's answers. No error UI exists anywhere on this path.

### Acceptance criteria

- [ ] With the API key removed, finishing the questionnaire still yields the complete template story with no visible error
- [ ] Generation never leaves the child waiting more than ~15 seconds before a story (generated or template) appears
- [ ] Malformed or safety-blocked responses fall back identically to API errors

---

## Phase 4: Sparkle loading screen

**User stories**: 3, 4

### What to build

Replace the placeholder wait state with a Sparkle-branded loading screen: the mascot plus cycling playful messages ("Sparkle is writing your story… ✨") shown from the moment the final question is submitted until the story (generated or fallback) renders. Matches the app's existing animation and visual style.

### Acceptance criteria

- [ ] Submitting the final answer immediately shows the Sparkle loading screen with cycling messages
- [ ] The loading screen is replaced by the story as soon as it arrives, on both the generated and fallback paths
- [ ] No flash of blank or broken UI between questionnaire, loading, and story

---

## Phase 5: Answer highlighting

**User stories**: 2

### What to build

A pure client-side highlighter that scans generated scene text for verbatim occurrences of the child's answers and wraps them in the existing amber highlight style. No model-emitted markers; paraphrased answers simply render unhighlighted. Applied on the single rendering path so template-fallback stories keep their highlights too.

### Acceptance criteria

- [ ] The child's exact words appear amber-highlighted within generated story text
- [ ] Text with no verbatim matches renders normally with no errors or artifacts
- [ ] Template-fallback stories retain highlighting equivalent to today's behavior

---

## Phase 6: "Tell it again!"

**User stories**: 5, 6

### What to build

A "✨ Tell it again!" button on the finished screen that regenerates a completely different story from the same answers — re-entering the loading screen and rendering the new result (with fallback behavior intact) — alongside the existing "🔄 Play again" button, which continues to restart the questionnaire.

### Acceptance criteria

- [ ] "Tell it again!" produces a noticeably different story from the same answers, via the loading screen
- [ ] "Play again" still clears answers and restarts the questionnaire
- [ ] "Tell it again!" falls back to the template story silently if generation fails
