# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are children aged 5-10 who are learning to read or building a
reading habit, typically with a parent or caregiver nearby (and often on a
shared tablet, phone, or family laptop). Their job is to get through a story
they actually want to finish, where their own ideas are visibly part of it.

Parents are the secondary audience. They do not use the app themselves, but they
decide whether it is allowed. Their job is to confirm at a glance that the
content is gentle, age-appropriate, and safe to leave a child with unsupervised.

## Product Purpose

StoryForge turns reading into something a child does rather than something done
to them. A child picks an adventure, answers a short questionnaire about
themselves, and an AI writes a story starring them. From the opening scene
onward the child makes decisions that branch the story, and each decision
generates the next scene.

The purpose is to encourage kids to read more by gamifying it: the child keeps
reading because they want to know what their next choice does, and the reward
for reading is authorship. Success is a child who chooses to continue, comes
back to explore a branch they did not take, and finishes more story than they
would have in a fixed book.

## Positioning

The reading material is generated around the specific child and then steered by
them in real time. A published children's book cannot star this child; a static
choose-your-own-adventure cannot invent a branch this child typed in themselves;
a generic AI chatbot has no picture-book shape, no age calibration, and no
safety posture a parent would accept unsupervised. StoryForge is the combination:
personalized authorship, branching agency, and a children's-publishing register.

Commercial status: pre-launch. This is intended to ship as a real product once a
market and customers are identified. Nothing about pricing, plans, distribution,
or monetization has been decided, and future work must not imply otherwise.

## Operating Context

- A session starts on the home page, where the child picks an adventure
  category. Magical Kingdom is the only live one; Forest Mystery, Space
  Adventure, Ocean Quest, and Superhero City are marked coming soon.
- The child answers a twelve-question questionnaire (name, age, hero type,
  sidekick, favorite animal, color, power, food, a fear, dream place, special
  item, best quality). Those answers are locked once the opening scene exists.
- Reading is one continuous vertical path: the current scene plus every scene
  that led to it. Under each open scene are two suggested choices, a custom
  choice input, and an option to finish the adventure.
- A Story Paths view shows the branching tree with short labels, the current
  position, and completed endings, and lets the child jump to any existing scene.
- Stories autosave to the current device and are listed in a My Stories
  library. There is no account and no cloud copy; a story lives in one browser.
- Reading often happens in short sittings, so resuming an adventure days later
  is a normal path, not an edge case.
- Waiting is part of the experience: Sparkle "writes" the opening on a
  full-screen loading state, and later scenes generate inline beneath what the
  child is already reading.

## Capabilities and Constraints

Capabilities

- AI-generated opening scene, title, and two suggested next paths per open scene.
- Child-authored custom choices, normalized before being stored.
- A persistent story tree: revisiting an earlier decision never destroys an
  existing branch, and already-generated branches open instantly.
- Path-specific endings, so one story can hold several finished paths.
- Rewriting a scene that has no generated children.
- Verbatim highlighting of the child's questionnaire answers where they appear
  in generated prose.
- Static category illustrations beside scenes.
- Local My Stories library: list, continue, rename, delete.

Constraints

- Next.js 16.2.10 with the App Router, React 19, Tailwind CSS v4, TypeScript.
  This Next.js version has breaking changes from earlier releases; its bundled
  docs are the source of truth.
- Generation is Gemini, server-only, behind a single generator module. The API
  key never reaches the browser. Requests are subject to a timeout and strict
  child-safety settings, and any failure must degrade gracefully rather than
  show a child an error.
- The route handler is stateless. The browser owns the story tree.
- Persistence is `localStorage` only: no database, no accounts, no cross-device
  sync, no cross-tab live sync.
- Product guardrails: at most 12 scenes on a path, 30 generated scenes per
  story, 10 stories per device, 160 characters per custom choice. Stories are
  never silently evicted; the child is asked to delete one instead.
- A dynamic AI image pipeline exists in the codebase but is dormant. The
  branching flow ships with static artwork by design.
- Only Magical Kingdom is enabled. The branching model is written to generalize
  to other categories without a rewrite.

Undecided

- Business model, pricing, and go-to-market.
- Whether accounts, cloud sync, or sharing are ever added. Today's local-only
  design is a current architectural fact, not a stated permanent commitment.
- When the four coming-soon categories arrive, and whether dynamic images are
  revived.
- Any formal children's-privacy compliance standard (COPPA or similar) has not
  yet been assessed.

## Brand Commitments

- Product name: StoryForge.
- Narrator: Sparkle, the voice of story generation ("Sparkle is writing your
  story…"). A name in copy only, carried by the generation states, the failure
  messages and the story-generator system prompts. There is no visual mascot:
  Sparkle is never drawn on any surface, and `public/illustrations/mascot.svg`
  is retained but unused. See `DESIGN.md` → Provenance and substitutions.
- Voice: warm read-aloud fairytale register, addressed to a child, never
  technical. Failures are phrased gently and never as errors.
- The child is always the hero and the author. Copy frames the story as theirs
  ("starring you", "your very own storybook").
- Terminology used with children: adventure, scene, choice, path, ending, My
  Stories, Story Paths.

## Evidence on Hand

- Three PRDs in `docs/`: Gemini story generation, dynamic story images, and
  branching stories. `docs/prd-branching-stories.md` is the most current
  statement of product shape.
- Matching implementation plans in `plans/`.
- Working implementation: home page, category questionnaire and play route,
  story game and choices, story tree domain module, local story library,
  server-only story and image generators, stream codec, with unit tests for the
  pure domain, library, and generation modules.
- Artwork in `public/illustrations/`: hand-made SVGs for all five categories
  plus scene art, and one supplied painted raster, `hero-image.webp`, for the
  home page. See `DESIGN.md` → Provenance and substitutions.
- No real users, no usage data, no testimonials, no press, no benchmarks, no
  pricing, no customers. Future work must not invent any of these.

## Product Principles

1. **Reading is the reward loop.** Every design decision should make the child
   want to read one more scene. Agency, not decoration, is what earns that.
2. **The child is the author.** Their words, choices, and details must be
   visibly present in the result. Personalization that the child cannot see does
   not count.
3. **Never break story time.** No error screens, no dead ends, no lost work.
   Failures degrade into something readable and complete.
4. **Safe enough to leave alone.** Age-appropriate output is a hard constraint,
   not a setting. Unsafe input is softened or refused gently, never echoed.
5. **Exploring is never destructive.** Trying another path, renaming, or
   starting over must never erase what the child already made.

## Accessibility & Inclusion

- Emerging readers are the primary audience, so vocabulary, sentence length, and
  complexity adapt to the child's stated age, and scene length stays short
  enough to reach the next decision quickly.
- Every choice, navigation, rename, delete, cancel, and finish action must be
  reachable by keyboard.
- Story status, generation progress, errors, and the current path must be
  announced clearly to screen readers.
- Reduced-motion preferences are respected, including celebration effects.
- Layout must work on narrow phone and tablet screens without losing
  functionality, since shared mobile devices are a common reading context.
