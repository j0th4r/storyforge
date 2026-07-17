# PRD: Dynamic Story Images — Magical Kingdom

> Companion to `prd-gemini-story-generation.md`. Where that feature made the
> *text* bespoke per child, this makes the *illustrations* bespoke too.

## Problem Statement

When a child finishes Magical Kingdom, Gemini writes them a one-of-a-kind
story — their name, their sidekick, their fear, their dream place, all woven in.
But the three pictures beside that story are the same three static SVGs every
single time, for every child. A five-year-old who just told us they're a purple
dragon rider with a sidekick named Sparky sees a generic red dragon and a
castle that has nothing to do with them. The words say "this is your story"; the
pictures say "this is everyone's story." The magic breaks at exactly the moment
it should peak.

## Solution

Generate the three scene illustrations dynamically from the child's actual
story, so the pictures star the same hero the words do. Each finished story
shows bespoke art that reflects that child's specific scene — their fear in
scene two, their dream place in scene three — with a hero who looks consistent
across all three pictures. The art streams in gently while the child is already
reading, and if anything is slow or fails, the existing hand-made SVGs are
already on screen, so the child never waits on a spinner and never sees a broken
slot. The experience only ever gets *more* magical, never less.

## User Stories

1. As a child playing Magical Kingdom, I want the pictures to show *my* hero, so that the story feels like it's truly about me.
2. As a child, I want the same hero to look like the same person in all three pictures, so that the story feels like one continuous adventure and not three unrelated drawings.
3. As a child, I want the picture for each scene to match what actually happens in that scene's words, so that seeing my specific fear or dream place makes the story feel real.
4. As a child, I want my sidekick, my favorite animal, my color, and my special item to show up in the art, so that the details I chose are honored visually.
5. As a child, I want to start reading my story right away, so that I'm not stuck staring at a loading screen waiting for pictures.
6. As a child, I want each picture to appear gently while I read, so that watching the classic art transform into *me* is a little moment of delight.
7. As a child, I never want to see an error, a broken image, or an empty box, so that nothing spoils story time.
8. As a child, when a picture is slow or can't be made, I want a beautiful illustration there anyway, so that my story always looks complete.
9. As a child re-rolling with "Tell it again!", I want fresh pictures that match the fresh story, so that the new telling looks as bespoke as the first.
10. As a parent, I want the generated art to stay in a soft, friendly storybook style, so that it's clearly wholesome and age-appropriate.
11. As a parent, I want the pictures to look like they belong to the same picture book as the hand-drawn ones, so that the app feels crafted, not bolted-together.
12. As a parent, I want images involving my child's described hero to be stylized illustrations rather than realistic depictions, so that I'm comfortable with what's generated.
13. As the developer, I want the image pipeline gated to Magical Kingdom only, so that the four coming-soon categories stay untouched and the blast radius is tiny.
14. As the developer, I want the hero-consistency mechanism to add the least possible latency, so that pictures arrive while the child is still on the first scene.
15. As the developer, I want image generation to be a deep, server-only module with a simple typed interface, so that the Nano Banana SDK never leaks into the rest of the app.
16. As the developer, I want every image-failure mode (timeout, missing key, safety block, malformed output, anchor failure) to degrade to the existing static SVGs, so that the "child never sees an error" ethos holds exactly as it does for text.
17. As the developer, I want image delivery to require no database or object storage, so that the feature fits the current stateless architecture.
18. As the developer, I want the visual style codified as a single shared constant, so that tuning the whole look is a one-line change.
19. As the developer, I want the pipeline written cleanly enough to generalize to future categories, even though it's gated to one today, so that later categories get bespoke art without a rewrite.
20. As the developer, I want text rendering to stay exactly as reliable as today, so that adding images never regresses the story itself.

## Implementation Decisions

### Model & consistency
- Image model: **`gemini-2.5-flash-image` ("Nano Banana")**, via the existing `@google/genai` client and `GEMINI_API_KEY` (server-only). Introduced as a single configurable model-name constant, mirroring `GEMINI_MODEL`.
- **Anchor-then-fan-out** consistency: first generate one internal **hero-anchor** portrait from the child's answers (name, heroType, animal, color, item), then generate all three scene images **in parallel**, each conditioned on that shared anchor image. Consistency comes from the shared anchor, not a sequential chain — this keeps the worst-case latency to roughly two generations deep instead of three stacked.
- The anchor is **internal only**: used purely as a conditioning reference, never streamed to the client and never displayed. It is not a fourth picture.

### What conditions each image
- Each of the three scene images is conditioned on **the generated scene text** (anchor + that scene's prose), so the art tracks the specific details Gemini invented for that child.
- The **anchor** and the **story text** both depend only on the answers, so they are kicked off **in parallel** the instant the child finishes the questions. Scene images depend on text and start once text is available; that wait is masked by the child reading scene one.

### Delivery / transport
- `/api/story` changes from a single JSON body to a **streaming NDJSON response**. Frames:
  - one text frame: `{ "type": "text", "story": { "title", "scenes": [text×3] } }` (or a fallback signal, exactly as today, when text generation fails)
  - up to three image frames: `{ "type": "image", "index": 0|1|2, "dataUri": "data:image/...;base64,..." }`, each emitted as that scene's image resolves.
- Images travel as **base64 data URIs** inside the stream. No object storage, no database, no URLs — the feature stays fully stateless and the anchor never leaves the server within a request.
- Frame encoding/parsing is a **pure codec** (encode a frame → NDJSON line; parse a line → typed frame) with no I/O or React coupling, so both server and client share one definition of the protocol.

### Failure & timing policy (the child never sees an error)
- **Per-scene independent fallback**: each scene slot resolves to its bespoke image, or falls back to that scene's existing static SVG if its generation fails or times out. One scene failing does not affect the others — a mix of bespoke and classic art in one story is acceptable and expected.
- **Anchor failure is all-or-nothing for bespoke art**: if the anchor fails or times out, no scene images are attempted and all three slots stay their static SVGs.
- Timeouts: **anchor ~12s** (tight, because it gates all three scenes); **each scene image ~20s** (generous, because it runs concurrently with the child reading and blocks nothing).
- Missing key, API error, safety block, and malformed output all degrade to the static-SVG path — the same discipline as the existing text `StoryFailure` surface.
- Text reliability is unchanged: if text generation fails, the client renders the template story exactly as it does today, and images simply key off the template scenes' beats via their static SVGs.

### UX: SVG-first, crossfade to bespoke
- Every scene slot renders its **existing static SVG immediately** on first paint — no spinner, no empty box, no skeleton.
- When a scene's bespoke image frame arrives, the slot **gently crossfades** from the SVG to the generated image.
- On failure/timeout there is simply **no swap** — the SVG was already there. Success and failure share one code path; the fallback is a literal no-op.

### Visual style
- A single shared **style constant** is appended to every image prompt (anchor and scenes), **derived from the existing Magical Kingdom SVGs' aesthetic**: flat storybook vector illustration, soft pastel palette, rounded friendly shapes, gentle shading, children's picture-book register. The exact palette words are to be extracted from `magical-kingdom.svg`, `scene-dragon.svg`, and `cloud-castle.svg` at implementation time.
- Stylized/illustrated (never photoreal) is the deliberate, safe register for art involving a child's described hero.

### Modules
- **Image generator** (server-only, deep module): encapsulates the Nano Banana client, anchor generation, scene-image generation, the style constant, per-call timeouts, safety handling, and typed failures. SDK types never escape it. Shaped like the existing `story-generator` module.
- **Stream orchestration** (server, inside the `/api/story` handler): fires anchor + text in parallel, fans out the three scene images once text is ready, and writes NDJSON frames as each resolves.
- **NDJSON frame codec** (pure): the shared encode/parse of the text and image frames.
- **Client stream reader** (client helper + `StoryGame`): reads the NDJSON stream, renders text on the text frame (falling back to the template story on failure, as today), and swaps each scene slot on its image frame.
- **Scene image slot** (UI component): SVG-first, crossfade-to-bespoke rendering of a single scene's illustration.

### Scope guard
- The image pipeline is gated to **`magical-kingdom` only**, mirroring `generateStory`'s `unsupported-category` guard. The four coming-soon categories stay untouched. The pipeline is written to generalize later but is not exercised for any other category now.

### Next.js caveat
- This repo runs Next.js 16.2.10, which per `AGENTS.md` has breaking changes. The exact `ReadableStream` / streaming route-handler API must be checked against `node_modules/next/dist/docs/` before implementation.

## Testing Decisions

No automated tests will be written in this pass. The repository currently has no
test harness or test scripts, and standing one up is out of scope for this
feature. This is a deliberate, noted deferral rather than an oversight.

When tests are added later, good tests here will assert **external behavior, not
implementation details**, and the two strongest candidates are:

- **The NDJSON frame codec** — pure, deterministic, no I/O: round-trip a text frame and image frames, and assert graceful handling of malformed/partial lines.
- **The image generator's failure mapping** — with a mocked GenAI client, assert that timeout, missing key, safety block, and malformed output each surface as the correct typed failure, mirroring how the text `story-generator`'s `StoryFailure` surface would be tested.

Per-scene fallback resolution (absent/failed image → correct static SVG) is also
a clean behavioral target. Prior art will be whatever harness is introduced for
the text generator; the two generators should share testing conventions.

## Out of Scope

- Automated tests and standing up a test harness (deferred, noted above).
- The four coming-soon categories (`forest-mystery`, `space-adventure`, `ocean-quest`, `superhero-city`) — no images, no changes.
- Persisting, caching, storing, or sharing generated images; no database, no object storage, no URLs. Images are ephemeral base64 within one response.
- Rate limiting / cost guardrails. Every completed story fires four image generations (one anchor + three scenes), and every "Tell it again!" re-roll fires four more, currently unthrottled. This is an accepted, explicitly noted follow-up — likely a debounce on "Tell it again!" and/or a per-session cap — to be added once the feature proves out, not now.
- Displaying or exposing the hero-anchor image.
- Photoreal or richer painterly art styles; the flat storybook-vector register is fixed for coherence with the fallback SVGs.
- Regenerating only some images on re-roll (e.g. reusing the anchor across re-rolls). A re-roll is a genuinely new story with new text, so it gets a fresh anchor and fresh scenes.

## Further Notes

- **Latency is masked, not eliminated.** The entire "text first, images stream in" design exists to hide image latency behind reading. The generous 20s scene budget is only acceptable *because* nothing blocks on it and the SVG is already on screen.
- **The fallback is the feature's floor, not a separate path.** Because the SVG renders first and the bespoke image only ever crossfades *over* it, the failure experience is identical to the pre-feature experience — a complete, hand-illustrated story. Everything the pipeline adds is pure upside.
- **Cost follow-up is real.** Four image generations per completed story, multiplied by compulsive "Tell it again!" tapping, is the cost line that actually moves. Anchor-then-fan-out already minimizes calls per story; the guardrail work is deferred, not forgotten.
- This PRD deliberately mirrors the structure and ethos of `prd-gemini-story-generation.md`: one deep server-only generator, a stateless route, silent per-slot degradation, and a single Magical-Kingdom scope guard.
