# Plan: Branching Stories - Magical Kingdom

> Source PRD: `docs/prd-branching-stories.md`

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**:
  - `/play/magical-kingdom` starts a new questionnaire and story.
  - `/play/magical-kingdom?story=<uuid>` resumes a locally saved story.
  - `/stories` is the client-side My Stories library.
  - `POST /api/story` remains the only generation endpoint.
- **Generation protocol**: The endpoint accepts a structured request containing
  the category, operation (`opening`, `continuation`, `rewrite`, or
  `conclusion`), immutable questionnaire answers, the active ancestor path, and
  the selected choice when applicable. It returns one validated JSON result for
  one scene. It does not stream images or receive the full story tree.
- **Story schema**: A versioned `BranchingStory` contains a browser-generated
  identifier, category, stable title, immutable questionnaire answers, root and
  current node identifiers, a node collection, and created/updated timestamps.
  A `SceneNode` contains a stable identifier, parent identifier, prose, short
  map label, normalized incoming decision, ending status, and choices. A
  `StoryChoice` contains an identifier, display label, source kind
  (`suggested`, `custom`, or `finish`), and an optional child identifier.
- **Tree ownership**: The browser is the sole owner of story identifiers,
  branching state, current navigation position, and limit enforcement. It uses
  collision-resistant browser UUIDs. The server is stateless and never assigns
  or persists story-tree identifiers.
- **Domain boundary**: All path reconstruction, navigation, child linking,
  rewrite eligibility, ending detection, subtree deletion, current-node repair,
  depth and node counting, and generation-limit decisions live in a pure domain
  module. UI code requests typed operations instead of directly editing node
  collections.
- **Persistence**: Stories are stored only in `localStorage` behind a versioned,
  validated library interface. Valid records remain usable when another record
  is malformed. Storage failures do not discard the current in-memory session.
  No account, authentication, cloud profile, database, or cross-tab
  synchronization is introduced.
- **Autosave**: Every successful state change is persisted, including opening
  creation, generated branches, navigation, rewrites, endings, branch deletion,
  rename, and current-node repair. A failed, cancelled, stale, or rejected
  operation does not alter saved state.
- **Provider boundary**: Gemini remains server-only behind one generator
  interface that owns prompts, structured schemas, safety settings, timeout
  behavior, response validation, and typed failures. Gemini SDK types do not
  escape this boundary.
- **Safety**: Generated prose and decisions are age-appropriate. Raw custom
  input is sent only for validation and generation, is never persisted, and is
  replaced by a safe normalized decision label in successful results.
- **Limits**: A path contains at most 12 scenes, including its ending. A story
  contains at most 30 generated nodes. At depth 11 or node count 29, remaining
  generation capacity is reserved for finishing the active path. The local
  library contains at most 10 stories and never evicts one automatically.
- **Illustrations**: Branching scenes use deterministic static category
  illustrations selected by opening, intermediate, or ending role. The existing
  dynamic image-generation pipeline remains in the repository but is not called
  or redesigned.
- **Category scope**: Domain and UI contracts are category-configurable, but
  only Magical Kingdom is enabled. All coming-soon categories remain unchanged.
- **Testing**: Introduce Vitest for deterministic unit tests of the public
  contracts of the tree domain, local library, and generation-result validator.
  UI verification remains behavior-focused and manual. Lint and production
  build are mandatory release checks.
- **Accessibility and responsiveness**: Keyboard access, screen-reader status
  announcements, narrow-screen layouts, focus management, text overflow, and
  reduced-motion behavior are acceptance criteria in every phase that adds an
  interaction. They are not deferred to a final UI-only phase.

---

## Phase 1: Persisted opening story

**User stories**: 1-2, 6-8, 30, 32-34, 43, 45-47, 55-56, 69-74, 76-80

### What to build

Replace the fixed three-scene result with the first complete branching-story
path. After the existing questionnaire, Sparkle generates one validated opening
scene, a stable title, a short map label, and exactly two suggestions. The
browser creates the root tree, saves it as a distinct local story, locks the
questionnaire answers, and updates navigation to the story's resume URL.

The saved opening can be restored after refresh without contacting Gemini.
Answer highlighting and static picture-book artwork remain visible. The legacy
whole-story shape, template fallback, dynamic-image calls, and "Tell it again!"
flow no longer participate in Magical Kingdom.

### Acceptance criteria

- [ ] Completing the questionnaire generates one 90-140 word opening scene, one
      stable title, one concise map label, and exactly two distinct suggestions
- [ ] Vocabulary and sentence structure adapt to the child's stated age, and
      generated content follows the strict child-safety policy
- [ ] The opening establishes the hero, sidekick, and call to adventure without
      forcing every questionnaire answer into the first scene
- [ ] Exact questionnaire answers are highlighted when they appear verbatim in
      the generated prose
- [ ] A successful opening creates a valid root tree with browser-generated
      identifiers and immutable questionnaire answers
- [ ] The new story is autosaved as a distinct local record and the URL carries
      its identifier
- [ ] Refreshing the resume URL restores the same title, opening, suggestions,
      answers, and current node without making a generation request
- [ ] A missing or invalid local story identifier shows a recoverable state
      with actions for My Stories and starting a new story
- [ ] Invalid saved records do not crash the story experience or prevent other
      valid records from loading
- [ ] Opening generation uses the existing full-screen Sparkle writing
      experience and provides a child-friendly retry state on failure
- [ ] The opening uses deterministic static artwork with accurate alternative
      text and makes no dynamic image-generation request
- [ ] The fixed three-scene result, template fallback, whole-story reroll, and
      legacy result controls are absent from the Magical Kingdom flow
- [ ] The initial tree, storage, and generation-response contracts have focused
      unit coverage
- [ ] The questionnaire, loading state, recovery state, and opening are usable
      by keyboard and screen reader at mobile and desktop widths
- [ ] Coming-soon categories remain unchanged

---

## Phase 2: First suggested continuation

**User stories**: 2, 4-11, 15, 35, 38-40, 46, 71-75

### What to build

Let the creator select either suggestion beneath the opening and receive one
consequential continuation scene. The active story remains visible while an
inline pending scene is shown. A successful result is linked to the selected
choice, appended to the continuous reading path, scrolled into view, and
autosaved with two new suggestions. The unselected opening suggestion remains
available.

Only the active ancestor path and selected choice are sent to the stateless
generator. Errors leave the saved tree unchanged and expose a retry for the
same operation.

### Acceptance criteria

- [ ] Each open endpoint presents exactly two suggested choices and a finish
      action
- [ ] Selecting a suggestion generates exactly one 90-140 word child scene whose
      events meaningfully follow the selected decision
- [ ] The continuation returns a short map label, normalized incoming decision,
      and exactly two new suggestions
- [ ] The opening and continuation render together as one continuous vertical
      story
- [ ] The pending scene appears inline beneath the current endpoint while all
      existing prose remains readable
- [ ] A successful scene is appended and brought into view without replacing
      any earlier scene
- [ ] The selected choice is linked to one child and the unselected suggestion
      remains attached to its parent
- [ ] The updated tree and current node are autosaved only after the response is
      fully validated and linked
- [ ] Only one generation operation can be active within the story experience
- [ ] A timeout, safety rejection, malformed result, provider error, or network
      failure creates no node and offers a retry against the unchanged tree
- [ ] The generation request contains the immutable answers and active path but
      no unrelated branches or browser-owned identifiers
- [ ] Domain tests cover active-path reconstruction, suggested-choice linking,
      and immutable updates
- [ ] Response tests cover valid continuation output, exact suggestion counts,
      scene bounds, and typed failure mapping
- [ ] Choice, retry, and generation-status controls are keyboard accessible and
      announced clearly

---

## Phase 3: Alternate branches and Story Paths

**User stories**: 12-15, 17-19, 21-22, 46, 75

### What to build

Add the compact Story Paths view and make branching observable. The creator can
return to an earlier scene, select its unused suggestion to generate a second
branch, navigate to any existing node, and reopen generated branches instantly.
The main reading surface always reconstructs the selected node and its shared
ancestors rather than displaying disconnected scenes.

### Acceptance criteria

- [ ] Story Paths displays the root, generated descendants, branch decisions,
      short scene labels, and the current-node marker
- [ ] Selecting any existing node updates the active reading endpoint without a
      generation request
- [ ] The reading surface shows the selected node and every ancestor in order,
      preserving shared context when branches change
- [ ] Returning to an earlier scene exposes all unused suggested choices
- [ ] Selecting a choice that already has a child navigates to that child
      immediately and cannot create a duplicate
- [ ] Selecting an unused choice generates a new sibling branch without
      altering the original branch
- [ ] Every navigation and newly generated branch is autosaved
- [ ] A result started for one story and parent cannot be attached after the
      creator has navigated to an incompatible state
- [ ] Story Paths is a compact secondary panel on wide screens and an equally
      functional narrow-screen view on phones and tablets
- [ ] Tree navigation and panel controls have visible focus, meaningful labels,
      and current-location announcements
- [ ] Domain tests cover path reconstruction, navigation, existing-child
      lookup, duplicate prevention, and branch preservation

---

## Phase 4: Safe custom branches

**User stories**: 3-4, 16, 41-44, 46, 71-74

### What to build

Add "Make my own choice" beneath every eligible open scene. A short custom
decision can create a branch through the same continuation path as a suggestion.
The server either returns a child-safe normalized decision and scene or a typed
safety failure. Successful normalized labels become scannable tree decisions;
raw input never enters saved story data.

Story Paths makes it possible to return to the same scene and create multiple
custom branches, subject to the story limits.

### Acceptance criteria

- [ ] The custom-choice input trims surrounding whitespace, rejects empty input,
      and enforces a maximum of 160 characters
- [ ] Submitting a suitable custom choice generates one consequential scene with
      the same length, age, suggestion, and autosave rules as a suggested branch
- [ ] A successful result provides an age-appropriate normalized decision label
      suitable for the reading view and Story Paths
- [ ] Only the normalized label is stored in the choice and child node; the raw
      custom input is absent from persisted story data
- [ ] An unsuitable custom choice produces a gentle prompt to try a kinder idea
      and creates no choice, node, or autosave mutation
- [ ] The creator can return to the same scene and add multiple distinct custom
      branches
- [ ] Suggested choices remain available when custom branches are added
- [ ] Custom input disclosure, character feedback, submission, errors, and
      focus return work by keyboard and at narrow widths
- [ ] Domain tests cover custom-choice linking and multiple children from one
      decision point
- [ ] Validator tests prove that raw custom input is not returned or persisted
      and that safety failures are typed

---

## Phase 5: Path-specific endings

**User stories**: 20, 23-26, 38, 46, 68, 71-74

### What to build

Let the creator finish any open endpoint. Finishing generates one concluding
child scene with no suggestions, preserves all other branches, and marks the new
ending in Story Paths. A restrained celebration runs only when a new ending is
created and respects reduced-motion preferences.

### Acceptance criteria

- [ ] "Finish this adventure" is available after any eligible non-ending scene
- [ ] Finishing generates exactly one concluding child scene that resolves the
      active path rather than stopping abruptly
- [ ] The ending contains no next suggestions and cannot generate a further
      continuation
- [ ] The ending is linked through a finish choice, becomes current, and is
      autosaved atomically
- [ ] Story Paths clearly distinguishes ending nodes from open nodes
- [ ] Finishing one path leaves every other branch readable, navigable, and
      eligible for its own ending
- [ ] Two different branches can hold two distinct endings in the same story
- [ ] Reopening an existing ending is instant and does not replay generation
- [ ] A newly created ending triggers the existing restrained celebration;
      reduced-motion users receive a non-motion completion treatment
- [ ] Conclusion failures preserve the open endpoint and offer retry without
      creating a partial ending
- [ ] Domain and validator tests cover finish linking, ending detection, absence
      of suggestions, and multiple endings
- [ ] Finish controls and ending status are keyboard and screen-reader
      accessible

---

## Phase 6: Leaf scene rewrite

**User stories**: 27-30, 46, 69, 71-74

### What to build

Allow the current scene to be rewritten only while it has no generated
children. A successful rewrite replaces that node's prose, short map label, and
suggestions in place while preserving its identity, parent decision, story
title, and surrounding tree. Once any child exists, the scene is immutable.

### Acceptance criteria

- [ ] "Rewrite this scene" appears only when the current scene has no generated
      children and is not an ending
- [ ] A successful rewrite replaces the scene prose, map label, and exactly two
      suggestions without changing the node identifier
- [ ] The story title, immutable answers, parent link, and normalized incoming
      decision remain unchanged
- [ ] A scene becomes ineligible for rewrite as soon as any child is generated
- [ ] Direct attempts to rewrite an ineligible node receive a typed domain
      rejection and cannot mutate or autosave the tree
- [ ] Rewrite generation sends only the active path and uses the same age,
      safety, length, and structured-output guarantees as continuation
- [ ] A failed rewrite leaves the original scene and suggestions intact and
      offers retry
- [ ] The replacement scene and suggestions are autosaved only after successful
      validation
- [ ] Domain tests cover leaf eligibility, identity-preserving replacement, and
      rejection after child generation
- [ ] Validator tests cover valid rewrite output and rejection of ending-shaped
      or incorrectly sized results
- [ ] Rewrite, retry, and unavailable-state messaging are keyboard and
      screen-reader accessible

---

## Phase 7: My Stories library

**User stories**: 31, 45, 47-56, 70, 76

### What to build

Add the local My Stories library for finding, resuming, renaming, deleting, and
starting stories on the current device. Entries show the story title, last
updated time, category, and whether at least one ending exists. Starting a new
story always creates a distinct record, while an eleventh story is blocked until
the creator chooses an existing story to delete.

The library plainly states that the child's answers and story text are stored
only in this browser.

### Acceptance criteria

- [ ] `/stories` lists every valid local story with title, last-updated time,
      category, and in-progress or has-ending status
- [ ] Selecting an entry opens its resume URL at its saved current node
- [ ] Renaming changes the stable story title only through an explicit creator
      action and autosaves the result
- [ ] Deleting a story removes the entire local record and leaves unrelated
      stories unchanged
- [ ] Starting a new story never overwrites or reuses an existing story record
- [ ] At 10 stories, all new-story entry points explain that one existing story
      must be deleted and never evict a story automatically
- [ ] Deleting a story below the limit immediately restores the ability to
      start another
- [ ] A story with an ending remains editable and is not treated as globally
      complete
- [ ] Questionnaire answers remain immutable when a story is resumed; changing
      setup details requires starting a new story
- [ ] Malformed records are skipped or recovered individually without hiding
      valid stories
- [ ] Unknown schema versions and storage read failures produce a recoverable
      library state rather than an application crash
- [ ] Storage write failures preserve the in-memory story and warn that recent
      changes may not survive refresh
- [ ] Library tests cover versioned round trips, malformed-record isolation,
      unknown versions, CRUD behavior, immutable answers, limit enforcement, and
      storage failures
- [ ] Continue, rename, delete, and new-story controls work by keyboard, have
      clear accessible names, and fit narrow screens without lost functionality

---

## Phase 8: Branch deletion

**User stories**: 57-60, 46, 69-70

### What to build

Allow a generated non-root branch to be deleted from Story Paths after explicit
confirmation. Deletion removes the selected node and every descendant, clears
invalid child references, and repairs the current node to the deleted subtree's
parent when necessary. The updated valid tree is then autosaved.

### Acceptance criteria

- [ ] Story Paths exposes branch deletion for every generated non-root node
- [ ] Confirmation identifies that the selected branch and all descendants will
      be removed
- [ ] Confirming deletion removes the complete subtree without affecting
      siblings or shared ancestors
- [ ] The parent contains no dangling child reference after deletion
- [ ] If the current node was inside the deleted subtree, the parent becomes
      current and the active reading path updates immediately
- [ ] If the current node was outside the subtree, its location is preserved
- [ ] The root node cannot be deleted through branch deletion in either the UI
      or domain API
- [ ] Cancelling confirmation leaves the tree and saved record unchanged
- [ ] The repaired tree is autosaved as one successful mutation
- [ ] Domain tests cover complete subtree removal, sibling preservation,
      current-node repair, dangling-link prevention, and root protection
- [ ] Delete entry points, confirmation, focus return, and deletion status are
      fully keyboard and screen-reader accessible

---

## Phase 9: Bounded story growth

**User stories**: 16, 61-64, 69, 73

### What to build

Apply the path and tree generation limits through the domain's public operation
results and reflect them in every choice surface. Near a limit, continuation,
custom choice, and rewrite actions yield to finishing so the active path can
still reach an ending. Reaching a limit never affects reading, navigation,
renaming, or branch deletion.

### Acceptance criteria

- [ ] A path can contain at most 12 scenes, including its ending
- [ ] At 11 scenes on the active path, only conclusion generation is available
      for the twelfth slot
- [ ] At 12 scenes, no additional continuation or rewrite can occur on that
      path
- [ ] A story tree can contain at most 30 generated scene nodes
- [ ] At 29 nodes, remaining generation capacity is reserved for finishing the
      active path
- [ ] At 30 nodes, continuation, custom generation, rewrite, and conclusion are
      blocked without mutating the story
- [ ] Limit messaging prioritizes a clear finish action when an ending is still
      possible
- [ ] Existing scenes and branches remain fully readable and navigable at every
      limit
- [ ] Rename, whole-story deletion, and branch deletion remain available at the
      limits
- [ ] Deleting a branch can restore generation capacity according to the same
      rules
- [ ] The server rejects invalid active-path lengths and operations before
      calling Gemini, while the browser remains responsible for total-tree
      limits
- [ ] Domain tests cover depth and node counts, reserved ending slots, exact
      boundaries, restored capacity after deletion, and typed limit rejections
- [ ] Disabled and prioritized controls communicate their state without relying
      only on color or pointer interaction

---

## Phase 10: Cancelable and race-safe generation

**User stories**: 35-40, 66, 75-76

### What to build

Complete the generation lifecycle across continuation, custom branches,
conclusion, and rewrite. Every inline request can be cancelled and is associated
with the exact story, parent, and operation that started it. Late responses from
cancelled, superseded, deleted, or navigated-away requests are ignored. Errors
remain retryable against unchanged saved state, and all status changes are
announced without blocking unrelated reading and navigation.

Finish with the full manual behavior, responsive, accessibility, and release
verification matrix from the PRD.

### Acceptance criteria

- [ ] Every inline generation operation exposes a working cancel action backed
      by request cancellation
- [ ] Cancellation restores the initiating scene controls and creates no node,
      choice link, rewrite, ending, or autosave mutation
- [ ] Only one generation operation can be active within a story experience
- [ ] Each request is bound to its originating story, parent node, and operation
- [ ] Late results from cancelled, superseded, deleted, or navigated-away
      requests cannot mutate in-memory or saved state
- [ ] Retry repeats the same operation against the unchanged valid tree and
      cannot create duplicate or partial nodes
- [ ] Generation status, cancellation, errors, successful append, current-path
      changes, and storage warnings are announced clearly to screen readers
- [ ] Controls unrelated to generation remain usable while an inline request is
      pending
- [ ] Previously saved stories remain readable and navigable when the API key is
      missing, the network is unavailable, or Gemini fails
- [ ] Invalid or outdated local data cannot crash the story or library routes
- [ ] Manual verification covers suggested and custom branching, instant branch
      reopening, two endings, rewrite eligibility, cancellation, retry, deletion
      repair, refresh/resume, rename, all three limits, invalid storage, and
      missing API credentials
- [ ] Manual verification covers complete keyboard operation, focus return,
      status announcements, mobile Story Paths, text overflow, and
      reduced-motion behavior
- [ ] No branching workflow makes a dynamic image-generation request
- [ ] The full unit suite, lint, and production build pass
