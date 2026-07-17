# Plan: Dynamic Story Images — Magical Kingdom

> Source PRD: `docs/prd-dynamic-story-images.md` (companion to `prd-gemini-story-generation.md`)

## Architectural decisions

Durable decisions that apply across all phases:

- **Route**: The existing `POST /api/story` changes from a single JSON body to a **streaming NDJSON response** (one JSON object per line). No new endpoints; the streaming route-handler API must be checked against the bundled Next.js 16.2.10 docs (`node_modules/next/dist/docs/`) before implementing.
- **Wire protocol (NDJSON frames)**:
  - One **text frame**: `{ "type": "text", "story": { "title", "scenes": [text × 3] } }`, or a fallback signal exactly as today when text generation fails.
  - Up to three **image frames**: `{ "type": "image", "index": 0 | 1 | 2, "dataUri": "data:image/...;base64,..." }`, each emitted as that scene's image resolves.
  - Images travel as **base64 data URIs inside the stream** — no database, no object storage, no URLs. The feature stays fully stateless; the anchor never leaves the server within a request.
- **Consistency model — anchor-then-fan-out**: one internal **hero-anchor** portrait is generated from the child's answers (name, heroType, animal, color, item), then all three scene images are generated **in parallel**, each conditioned on that shared anchor plus its scene text. Consistency comes from the shared anchor, not a sequential chain (worst-case latency ≈ two generations deep, not three). The anchor is **internal only** — never streamed, never displayed, not a fourth picture.
- **What conditions each image**: each scene image is conditioned on the **generated scene text** (so art tracks the details Gemini invented) plus the shared anchor. Anchor and story text both depend only on the answers, so they are kicked off **in parallel** the instant the child finishes the questions; scene images start once text is available, masked by the child reading scene one.
- **Key modules**:
  - *Image generator* (server-only, deep module): encapsulates the Nano Banana client, anchor generation, scene-image generation, the style constant, per-call timeouts, safety handling, and typed failures. SDK types never escape it. Shaped like the existing `story-generator` module.
  - *Stream orchestration* (server, inside the `/api/story` handler): fires anchor + text in parallel, fans out the three scene images once text is ready, writes NDJSON frames as each resolves.
  - *NDJSON frame codec* (pure, shared server + client): encode a frame → NDJSON line; parse a line → typed frame. No I/O, no React coupling.
  - *Client stream reader* (client helper + `StoryGame`): reads the NDJSON stream, renders text on the text frame (falling back to the template story as today), swaps each scene slot on its image frame.
  - *Scene image slot* (UI component): SVG-first, crossfade-to-bespoke rendering of a single scene's illustration.
- **Model & key**: image model `gemini-2.5-flash-image` ("Nano Banana") as a single configurable model-name constant (mirroring `GEMINI_MODEL`), via the existing `@google/genai` client and `GEMINI_API_KEY`, read server-side only.
- **Visual style**: a single shared **style constant** appended to every image prompt (anchor and scenes), derived from the existing Magical Kingdom SVGs (`magical-kingdom.svg`, `scene-dragon.svg`, `cloud-castle.svg`): flat storybook vector illustration, soft pastel palette, rounded friendly shapes, gentle shading, children's picture-book register. Stylized/illustrated, never photoreal.
- **Failure policy**: per-scene independent fallback (a scene resolves to its bespoke image or stays its existing static SVG); anchor failure is all-or-nothing for bespoke art (no scenes attempted). Every failure mode (timeout, missing key, API error, safety block, malformed output, anchor failure) degrades to the static-SVG path. Because the SVG renders first and bespoke art only crossfades *over* it, failure is a literal no-op — identical to the pre-feature experience.
- **Timeout budgets**: anchor ~12s (tight — it gates all three scenes); each scene image ~20s (generous — runs concurrently with the child reading, blocks nothing).
- **Scope guard**: the image pipeline is gated to **`magical-kingdom` only**, mirroring `generateStory`'s `unsupported-category` guard. The four coming-soon categories stay untouched. Written to generalize later, but not exercised for any other category now.
- **Out of scope**: automated tests/test harness; the four coming-soon categories; persisting/caching/storing/sharing images; displaying the anchor; photoreal or painterly styles; rate limiting / cost guardrails; partial re-roll (a re-roll gets a fresh anchor and fresh scenes).

---

## Phase 1: NDJSON streaming transport (text only, no images)

**User stories**: 17, 20 (foundation for 5)

### What to build

Convert `POST /api/story` from a single JSON body to a streaming NDJSON response that carries exactly one frame today: the text frame (`{ type: "text", story }`) on success, or the same fallback signal as today when generation fails. Introduce the pure NDJSON frame codec (encode a frame → line, parse a line → typed frame) shared by server and client, and a client stream reader that consumes the stream, renders text on the text frame, and falls back to the template story exactly as it does today. From the child's point of view nothing changes — this slice exists purely to de-risk the transport swap while text stays byte-for-byte as reliable as before.

### Acceptance criteria

- [ ] `/api/story` responds as NDJSON (one JSON object per line) rather than a single JSON body
- [ ] A pure codec encodes and parses text and image frames with a single shared definition, and tolerates malformed/partial lines without throwing
- [ ] The client reads the stream, renders the generated story on the text frame, and renders the template story on the fallback signal — matching today's behavior exactly
- [ ] With the API key removed, the child still gets the complete template story with no visible error
- [ ] No database, object storage, or URLs are introduced; the response stays stateless
- [ ] Other categories remain coming-soon and unaffected

---

## Phase 2: Bespoke scene images end-to-end (no anchor yet)

**User stories**: 3, 6, 7 (partial), 10, 11, 12, 13, 15, 18, 19

### What to build

The first bespoke art. Add the server-only image generator module wrapping the Nano Banana client (single configurable model-name constant, the shared style constant derived from the existing SVGs, a per-call timeout, typed failures — SDK types never escape). Once the text frame's scenes are ready, the route fans out three scene-image generations in parallel, each conditioned on its scene text plus the style constant (no anchor yet), and writes an image frame per scene as it resolves. Add the scene image slot: every slot paints its existing static SVG immediately on first paint, then gently crossfades to the bespoke image when that scene's frame arrives. A scene that fails or times out simply never swaps — the SVG was already there. Gated to `magical-kingdom` only.

### Acceptance criteria

- [ ] Finishing Magical Kingdom shows the story text first, then scene illustrations that crossfade in from the static SVGs as they arrive
- [ ] Each scene's generated picture reflects that scene's specific words
- [ ] Every scene slot shows its static SVG immediately — no spinner, skeleton, empty box, or broken image at any point
- [ ] Generated art is flat storybook-vector, soft-pastel, stylized (never photoreal), visibly of the same picture book as the SVGs; the whole look is tunable via one shared style constant
- [ ] The Nano Banana SDK and `GEMINI_API_KEY` exist only in server code; the generator's callers see only typed results, never SDK types
- [ ] The pipeline runs only for `magical-kingdom`; the four coming-soon categories are untouched

---

## Phase 3: Hero-anchor consistency (anchor-then-fan-out)

**User stories**: 1, 2, 4, 14

### What to build

Make the hero the same person in all three pictures. Add hero-anchor generation to the image generator: one internal portrait built from the child's answers (name, heroType, animal, color, item) plus the style constant. The route now kicks off the anchor **in parallel with** the text generation the instant the child finishes the questions; once text is ready, the three scene images fan out in parallel, each conditioned on the shared anchor **and** its scene text. The anchor is used purely as a conditioning reference — never streamed to the client, never displayed, not a fourth picture. This is what turns "my hero per scene" into "the same hero across the whole adventure," while keeping worst-case latency to roughly two generations deep.

### Acceptance criteria

- [ ] The hero looks like the same character across all three scene pictures
- [ ] The child's sidekick, favorite animal, color, and special item are honored in the art
- [ ] The anchor is never sent to the browser and never rendered; there is no fourth image
- [ ] Anchor and text generation start in parallel; scene images start as soon as text is available
- [ ] Consistency comes from the shared anchor (parallel fan-out), not a sequential three-image chain

---

## Phase 4: Failure & timeout hardening

**User stories**: 7, 8, 16, 20

### What to build

Make every image-failure mode degrade silently to the static SVGs with the same discipline the text path already has. Map each failure — missing key, API error, safety block, malformed output, timeout, anchor failure — to the typed-failure surface in the image generator. Enforce the tuned timeout budgets: anchor ~12s (it gates all three scenes), each scene image ~20s (it runs concurrently with reading and blocks nothing). Apply the two fallback rules precisely: **per-scene independent** — one scene failing leaves the other two unaffected, so a mix of bespoke and classic art in one story is expected and fine; and **anchor all-or-nothing** — if the anchor fails or times out, no scene images are attempted and all three slots stay their static SVGs. Text reliability is unchanged: if text generation fails, the client renders the template story exactly as today and the SVGs stand in for the scene beats.

### Acceptance criteria

- [ ] Timeout, missing key, API error, safety block, and malformed output each surface as the correct typed failure and degrade to the static SVG
- [ ] A single scene failing or timing out leaves the other two scenes' bespoke images intact (independent per-scene fallback)
- [ ] Anchor failure or timeout results in all three slots staying their static SVGs, with no scene generations attempted
- [ ] Anchor is bounded to ~12s and each scene image to ~20s
- [ ] The child never sees an error, broken image, or empty slot on any failure path
- [ ] Text generation reliability is unchanged from before the images feature

---

## Phase 5: Fresh images on "Tell it again!"

**User stories**: 9

### What to build

Make a re-roll look as bespoke as the first telling. "✨ Tell it again!" already regenerates the story text; extend it so each scene slot resets to its static SVG and a fresh anchor + fresh scene images are generated for the new story, crossfading in over the SVGs just as on first play. A re-roll is a genuinely new story — new text, new anchor, new scenes — with no reuse of the previous anchor or images, and the same per-slot fallback behavior intact.

### Acceptance criteria

- [ ] "Tell it again!" produces a fresh story whose three pictures match the new text and star the same (newly anchored) hero
- [ ] Each scene slot resets to its static SVG at the start of a re-roll — no stale image from the previous telling lingers or flashes
- [ ] Re-roll art crossfades in exactly as on first play, with per-scene and anchor fallback behavior unchanged
- [ ] "Play again" still clears answers and restarts the questionnaire
