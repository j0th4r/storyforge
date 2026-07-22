# PRD: Branching Stories - Magical Kingdom

## Problem Statement

StoryForge currently creates one complete three-scene Magical Kingdom story after
the creator answers the questionnaire. The creator can regenerate the whole
story, but they cannot make decisions inside it, continue an adventure they
enjoy, revisit an earlier choice, or explore a different outcome without losing
the current telling.

This makes the creator's agency end before the story begins. A decision such as
"take the scary path" or "enter the crystal garden" should meaningfully change
what happens next, but the current story shape has no concept of choices,
branches, alternate paths, or endings. Stories are also not saved, so a refresh
removes the entire experience.

## Solution

Replace the fixed three-scene Magical Kingdom result with a continuous,
choice-driven story. After the questionnaire, Sparkle generates one opening
scene and two age-appropriate suggested paths. The creator can select either
suggestion, enter a short custom choice, or ask Sparkle to finish the current
adventure with a concluding scene.

Each selected choice generates one new scene and two new suggestions. Generated
scenes form a persistent tree rather than replacing one another. The creator can
read the active path as one continuous story, open a compact Story Paths view,
return to an earlier decision, and explore another branch without losing any
previously generated path.

Stories are automatically saved on the current device in a local My Stories
library. The first version uses existing static illustrations, supports multiple
path-specific endings, and remains limited to Magical Kingdom.

## User Stories

1. As a child creator, I want the story to begin with one opening scene, so that I can start making decisions before the whole adventure is decided.
2. As a child creator, I want two suggested paths after each open scene, so that I always have clear ideas for what could happen next.
3. As a child creator, I want to type my own path, so that the adventure can follow an idea Sparkle did not suggest.
4. As a child creator, I want my selected decision to meaningfully shape the next scene, so that my choices feel consequential.
5. As a child creator, I want one new scene per decision, so that choices remain frequent and the story feels interactive.
6. As a child creator, I want each scene to be a manageable reading length, so that I do not have to read a whole chapter before choosing again.
7. As a young child, I want simple vocabulary and sentence structures, so that I can understand the story.
8. As an older child, I want richer vocabulary and more detailed sentences, so that the story does not feel too young for me.
9. As a child creator, I want the current path displayed as one continuous story, so that the adventure reads like a real book rather than disconnected screens.
10. As a child creator, I want a newly generated scene appended beneath the story I have already read, so that the continuation feels natural.
11. As a child creator, I want the page to bring the new scene into view, so that I immediately know where to continue reading.
12. As a child creator, I want to revisit an earlier decision, so that I can discover what another choice would have changed.
13. As a child creator, I want my original path preserved when I explore another choice, so that trying something new never erases my work.
14. As a child creator, I want an already generated branch to open instantly, so that revisiting it does not require another AI request.
15. As a child creator, I want unselected suggested paths to remain available, so that I can return to them later.
16. As a child creator, I want to add more than one custom branch from the same scene, so that one decision point can hold several ideas.
17. As a child creator, I want a Story Paths control, so that I can understand how my adventure branches.
18. As a child creator, I want Story Paths to use short scene and decision labels, so that the tree is easy to scan.
19. As a child creator, I want my current location highlighted in Story Paths, so that I do not get lost.
20. As a child creator, I want completed endings clearly marked in Story Paths, so that I can distinguish finished adventures from open ones.
21. As a child creator, I want to select any existing scene from Story Paths, so that I can read or continue from that point.
22. As a child creator, I want shared earlier scenes to remain visible when I switch branches, so that I retain the context leading to the selected path.
23. As a child creator, I want to finish the adventure after any open scene, so that I decide when the story has reached a satisfying length.
24. As a child creator, I want finishing to generate a real concluding scene, so that the path resolves instead of stopping abruptly.
25. As a child creator, I want finishing one path to leave other paths available, so that one story can contain several endings.
26. As a child creator, I want a celebration when a new ending is created, so that completing a path feels special.
27. As a child creator, I want to rewrite a scene before I continue from it, so that I can replace a result I do not like.
28. As a child creator, I want scenes with later branches protected from rewriting, so that existing continuations never become inconsistent.
29. As a child creator, I want rewriting a leaf scene to provide new suggested choices, so that the replacement scene has coherent next steps.
30. As a child creator, I want the story title to remain stable while branches grow, so that every path still belongs to the same adventure.
31. As a child creator, I want to rename a story in My Stories, so that I can recognize several saved adventures.
32. As a child creator, I want my questionnaire answers highlighted when they appear in the prose, so that I can see how my ideas shaped the story.
33. As a child creator, I want static illustrations beside the scenes, so that the story retains its picture-book feeling without waiting for generated art.
34. As a child creator, I want the opening generation to use the existing Sparkle writing experience, so that the initial wait still feels magical.
35. As a child creator, I want later generation to happen inline beneath the story, so that I can keep reading while Sparkle continues.
36. As a child creator, I want to cancel an in-progress continuation, so that I am not trapped in a choice I changed my mind about.
37. As a child creator, I want cancellation to leave the story unchanged, so that an incomplete request never creates a broken branch.
38. As a child creator, I want only one scene generated at a time, so that controls and results remain predictable.
39. As a child creator, I want a retry action when generation fails, so that a temporary problem does not end my adventure.
40. As a child creator, I want generation failures to preserve every saved scene and choice, so that an API problem never destroys my story.
41. As a child creator, I want custom choices limited to a short sentence, so that decision labels stay readable.
42. As a child creator, I want an unsuitable custom choice handled gently, so that the experience remains friendly rather than showing a technical error.
43. As a parent, I want custom decisions and generated prose to remain age-appropriate, so that the app is safe for children.
44. As a parent, I want unsafe custom input excluded from saved story data, so that inappropriate text is not repeated in the story library.
45. As a parent, I want the child's name, age, and story data saved only on the current device, so that no account or cloud profile is required.
46. As a creator, I want my story saved automatically after every successful change, so that I do not need to remember a save action.
47. As a creator, I want to resume a story after refreshing or reopening the browser, so that a long adventure can continue over time.
48. As a creator, I want a My Stories library, so that I can find the adventures saved on this device.
49. As a creator, I want each library entry to show its title and last-updated time, so that I can identify the story I used most recently.
50. As a creator, I want the library to distinguish stories with an ending from stories still in progress, so that I know which adventures need more work.
51. As a creator, I want to keep up to ten stories on the device, so that I can create several adventures without the library becoming unwieldy.
52. As a creator, I want to be asked to delete a story before creating an eleventh, so that an existing story is never removed automatically.
53. As a creator, I want to delete an entire saved story, so that I control what remains on the device.
54. As a creator, I want starting a new story never to overwrite an existing one, so that experimentation is safe.
55. As a creator, I want my questionnaire answers fixed after the opening is generated, so that all branches keep the same hero and world details.
56. As a creator, I want to start a new story when I want different questionnaire answers, so that existing branches remain coherent.
57. As a creator, I want to delete an unwanted branch and all of its descendants, so that abandoned experiments do not consume the story limit.
58. As a creator, I want a confirmation before deleting a branch, so that I do not remove several scenes by accident.
59. As a creator, I want branch deletion to return me to its parent decision when necessary, so that I always remain at a valid location.
60. As a creator, I want the opening scene protected from branch deletion, so that a story tree always has a valid root.
61. As a creator, I want a path limited to twelve scenes, so that stories remain readable and generation costs remain bounded.
62. As a creator, I want the whole tree limited to thirty generated scenes, so that one saved story cannot grow without control.
63. As a creator near a generation limit, I want the interface to prioritize finishing the current path, so that I can still reach an ending.
64. As a creator at a generation limit, I want existing branches to remain readable and navigable, so that the limit never locks away saved work.
65. As a keyboard user, I want every choice, path, rename, delete, cancel, and finish action reachable by keyboard, so that I can use the complete experience without a pointer.
66. As a screen-reader user, I want story status, generation status, errors, and the current path announced clearly, so that state changes are understandable.
67. As a mobile user, I want the story, choices, and Story Paths view adapted to a narrow screen, so that no functionality is lost on a phone or tablet.
68. As a user who prefers reduced motion, I want transitions and celebrations to respect that setting, so that the experience remains comfortable.
69. As the developer, I want story-tree behavior isolated in a pure domain module, so that branching rules can be tested without React or browser storage.
70. As the developer, I want local persistence isolated behind a versioned library interface, so that storage changes and recovery behavior do not leak into the UI.
71. As the developer, I want Gemini integration isolated in a server-only generator, so that provider types, prompts, safety settings, and timeouts stay behind one interface.
72. As the developer, I want the generation endpoint to be thin and stateless, so that the browser remains the owner of the local story tree.
73. As the developer, I want the server to receive only the active path rather than the entire tree, so that unrelated branches are not repeatedly sent to the model.
74. As the developer, I want structured model output for scenes, summaries, normalized decisions, and suggestions, so that UI behavior does not depend on parsing prose.
75. As the developer, I want stale or cancelled requests prevented from mutating state, so that rapid navigation never attaches a scene to the wrong branch.
76. As the developer, I want invalid or outdated local data handled without crashing the app, so that one malformed save does not break StoryForge.
77. As the developer, I want the existing AI image pipeline left intact but unused, so that static art can ship now without deleting future image capabilities.
78. As the developer, I want the branching system designed around category configuration, so that future adventures can adopt it without rewriting the tree model.
79. As the developer, I want only Magical Kingdom enabled in this release, so that coming-soon categories remain unchanged.
80. As the developer, I want the current fixed-story and whole-story reroll controls removed from the Magical Kingdom flow, so that there is one clear story model.

## Implementation Decisions

### Experience and interaction

- Branching replaces the fixed three-scene Magical Kingdom result. There is no
  mode selector and no parallel legacy story experience.
- The existing twelve-question questionnaire remains the story setup. Its
  answers become immutable once the opening scene is successfully created.
- Opening generation returns one story title, one opening scene, one short map
  label, and exactly two suggested choices.
- Every non-ending continuation returns one scene, one short map label, and
  exactly two suggested choices.
- Each scene targets 90-140 words. Vocabulary, sentence length, and complexity
  adapt to the child's stated age.
- The opening establishes the hero, sidekick, and call to adventure. Across the
  early path, the generator should naturally incorporate the questionnaire
  details without mechanically repeating every answer in every scene.
- The existing answer-highlighting behavior remains. Exact questionnaire
  answers are highlighted whenever they appear verbatim in generated prose.
- Beneath the current scene, the creator sees the two fixed suggestions, a
  "Make my own choice" control, and a "Finish this adventure" action.
- The custom-choice control accepts at most 160 characters and treats leading
  and trailing whitespace as insignificant.
- Selecting a choice with an existing child navigates to that child immediately.
  Generation only occurs when the selected branch does not yet have a child.
- Unselected suggestions remain attached to their scene. A scene may also gain
  multiple custom branches, subject to the story-wide scene limit.
- Main reading remains a continuous vertical view of the selected node and all
  of its ancestors. A newly generated scene is appended and brought into view.
- Story Paths is a compact responsive tree panel, not the primary reading
  surface. It shows short labels, branch decisions, ending markers, and the
  current node.
- Selecting a node in Story Paths makes that node the endpoint of the active
  reading path. Shared ancestor scenes remain visible.
- "Finish this adventure" creates one final child scene with no suggestions.
  Endings are path-specific; other branches remain open and editable.
- Generating the first ending for a path may reuse the existing restrained
  celebration treatment, with reduced-motion behavior preserved.
- "Rewrite this scene" is available only when the current scene has no generated
  children. Rewriting replaces that scene's text, map label, and suggestions.
- Once any child has been generated from a scene, that scene becomes immutable.
  This prevents an ancestor rewrite from invalidating descendants.
- The story title is generated once with the opening and remains stable across
  branches and rewrites. The creator may rename the library entry manually.
- The current "Tell it again!" whole-story reroll is removed. Local leaf rewrite
  and starting a separate story cover the intended use cases without discarding
  a tree.
- Separate suggestion refreshing is not included. A creator can enter a custom
  choice or rewrite an eligible leaf scene.

### Story-tree domain model

- A branching story is a rooted tree owned by the browser. It contains stable
  story metadata, immutable questionnaire answers, a root node identifier, a
  current node identifier, a node collection, and created/updated timestamps.
- A scene node contains a stable identifier, parent identifier, prose, short map
  label, the normalized decision that led to it, ending status, and its choices.
- A choice contains a stable identifier, an age-appropriate display label, a
  source kind (suggested, custom, or finish), and an optional child identifier.
  A choice is only a generated branch after its child identifier is assigned.
- The domain layer is a deep, pure module. It owns path reconstruction, depth
  calculation, total-node counting, choice-to-child linking, rewrite
  eligibility, ending detection, subtree deletion, current-node repair, and
  limit enforcement.
- UI components do not mutate node collections directly. They request domain
  operations and receive a new valid story state or a typed rejection.
- Deleting a branch removes the selected node and all descendants. If the
  current node is inside that subtree, the parent becomes current. The root node
  cannot be deleted through branch deletion.
- A path contains at most 12 scenes, including its ending scene. When the active
  path contains 11 scenes, only an ending may be generated into the twelfth
  slot.
- A tree contains at most 30 generated scene nodes. When it contains 29 nodes,
  the last available generation is reserved for finishing the active path.
  At 30 nodes, the story remains fully readable and navigable but cannot
  generate or rewrite additional scenes.
- The client-generated identifiers use collision-resistant browser UUIDs. The
  server does not assign or persist story-tree identifiers.

### Local story library

- The story library is local to the browser and persists text/tree data in
  `localStorage`. Generated images are not part of the storage schema.
- The library is versioned and validated at its boundary. Invalid records are
  ignored or recovered individually rather than crashing the entire library.
- The library exposes a small interface for listing, loading, creating,
  replacing, renaming, and deleting stories. UI code does not access raw storage
  keys directly.
- Every successful domain mutation is autosaved, including navigation position,
  generated branches, rewrites, endings, branch deletion, and title changes.
- The library holds at most 10 stories. Creating an eleventh is blocked until
  the creator deletes an existing story. Stories are never silently evicted.
- Library entries show title, last-updated time, category, and whether the tree
  contains at least one ending. A story with an ending remains editable.
- Starting a new story creates a distinct record and never overwrites an
  existing story.
- Resume navigation carries a story identifier. If the identifier is missing or
  invalid locally, the creator sees a recoverable not-found state with actions
  to return to My Stories or start a new story.
- Storage write failures preserve the in-memory session and surface a concise
  warning that recent changes may not survive a refresh.

### Server-side generation

- Gemini remains server-only and uses the existing API key, model constant,
  timeout discipline, and strict child-safety settings.
- A deep branching-story generator encapsulates prompt construction, structured
  schemas, provider calls, safety handling, timeout handling, response
  validation, and typed failures. Gemini SDK types do not escape this module.
- The generator supports four operations: opening, continuation, leaf rewrite,
  and conclusion.
- Opening output contains a title plus a non-ending scene. Continuation and
  rewrite output contain a non-ending scene. Conclusion output contains an
  ending scene with no next choices.
- Every non-ending scene output contains its prose, a concise map label, and
  exactly two distinct age-appropriate suggested choices.
- Continuation and conclusion output include a normalized decision label. For a
  custom choice, only this normalized label is persisted in the tree; the raw
  custom input is never stored.
- If custom input cannot be safely normalized and continued, generation returns
  a typed safety failure and the creator is asked for a gentler choice.
- The generation request sends the immutable questionnaire answers, the active
  ancestor path, the requested operation, and the selected choice where
  applicable. Unrelated branches are not sent.
- The server validates category, operation, answer values, active-path length,
  scene text bounds, and custom-choice length before calling Gemini.
- The active path is short enough under the 12-scene cap to be sent in full.
  No lossy summarization layer is introduced in this release.
- Generated story content is returned as a standard structured JSON response.
  NDJSON image streaming is not used because this flow generates one text scene
  and uses static artwork.
- The route remains stateless. The browser validates the returned content,
  creates identifiers, attaches the child to the chosen parent, and persists the
  updated tree.
- API failures never insert partial nodes. A retry repeats the same requested
  operation against the unchanged saved tree.

### Loading, cancellation, and stale requests

- Opening generation uses the existing full-screen Sparkle writing state.
- Continuation, rewrite, and conclusion generation keep the active path visible
  and show an inline pending scene beneath the current endpoint.
- Only one generation may run at a time within the story experience.
- Inline generation provides a cancel action backed by request cancellation.
  Cancellation restores the current scene controls and creates no node.
- Each request is associated with the exact story, parent node, and operation
  that started it. Late results from a cancelled, superseded, deleted, or
  navigated-away request are ignored.
- Generation errors use a concise child-friendly message and retry action. The
  story remains readable and all controls unrelated to generation stay intact.

### Static illustrations

- The branching flow makes no AI image-generation requests.
- Existing category illustrations are assigned deterministically by scene role
  or depth, with distinct treatment for the opening, intermediate adventure
  scenes, and endings.
- Illustration alternative text describes the actual static artwork rather than
  claiming it depicts every detail of the generated prose.
- The existing server-only dynamic image generator and its supporting modules
  remain in the repository but are dormant. Removing or redesigning that
  infrastructure is unrelated to this feature.

### UI modules

- The story experience remains the primary orchestrator for questionnaire,
  opening generation, active-path reading, generation controls, autosave, and
  recovery states.
- Choice controls are extracted into a focused component that owns suggested
  choices, custom-choice disclosure, length feedback, finish, retry, and
  disabled/loading states.
- Story Paths is extracted into a focused recursive tree component that owns
  navigation, current/ending markers, and branch-delete entry points.
- My Stories is a client-side library view that owns local listing, continue,
  rename, delete, limit messaging, and new-story entry points.
- Static illustration selection is a pure category-aware resolver rather than
  being embedded in story rendering.
- Existing visual language, typography, answer highlighting, focus treatment,
  reduced-motion support, and mobile breakpoints are retained and extended.
- The branching implementation is generic at the domain and UI-contract level,
  but only Magical Kingdom is enabled. Coming-soon categories remain untouched.

## Testing Decisions

- Good tests assert externally observable domain behavior and public module
  contracts, not React state shape, private helper calls, prompt wording, or
  Gemini SDK internals.
- A lightweight unit-test harness should be introduced for deterministic deep
  modules. A full browser automation suite is not required by this PRD.
- The story-tree domain module receives comprehensive unit coverage:
  - reconstructing active paths from parent links;
  - linking suggested, custom, and finish choices to children;
  - navigating to an existing child without creating a duplicate;
  - determining leaf rewrite eligibility;
  - replacing eligible leaf content without changing its identity;
  - rejecting ancestor rewrites after a child exists;
  - enforcing the 12-scene path limit;
  - reserving the last path and tree slots for an ending;
  - enforcing the 30-node tree limit;
  - deleting complete subtrees;
  - repairing the current node after deletion;
  - protecting the root from branch deletion;
  - detecting whether any ending exists.
- The local story-library module receives unit coverage:
  - round-tripping valid versioned data;
  - recovering valid stories when another record is malformed;
  - handling an unknown schema version;
  - enforcing the 10-story limit without eviction;
  - creating, renaming, replacing, and deleting stories;
  - preserving immutable questionnaire answers;
  - surfacing storage read/write failures without throwing through the UI.
- The generation response validator receives unit coverage:
  - accepting valid opening, continuation, rewrite, and conclusion responses;
  - requiring exactly two suggestions for non-ending scenes;
  - rejecting choices or scenes outside configured bounds;
  - rejecting suggestions on an ending;
  - mapping timeout, safety, malformed, and provider failures to typed errors;
  - returning and persisting a normalized custom-choice label rather than raw
    input.
- UI verification remains behavior-focused and manual unless an existing browser
  harness is added during implementation. Required manual scenarios include:
  - create an opening and generate both suggested and custom branches;
  - return to a prior decision and verify the original path remains;
  - switch branches through Story Paths on desktop and mobile widths;
  - finish two different paths in one story;
  - rewrite an eligible leaf and confirm ancestors with children cannot rewrite;
  - cancel and retry generation without creating duplicate or partial nodes;
  - delete a branch containing the current node and verify parent recovery;
  - refresh and resume the same current path;
  - rename and delete stories in My Stories;
  - verify the 10-story, 12-scene, and 30-node limits;
  - simulate invalid local data and a storage write failure;
  - run without an API key and verify saved stories remain readable;
  - confirm no dynamic image request occurs;
  - verify keyboard navigation, focus return, screen-reader status updates, text
    overflow, and reduced-motion behavior.
- Prior art is limited: the repository has no test runner today, but its pure
  story renderer, answer highlighter, stream codec, and typed server generators
  demonstrate the intended module boundaries. The new tree and storage modules
  should follow that same isolation while adding actual focused coverage.
- Lint and production build are mandatory release checks.

## Out of Scope

- User accounts, authentication, cloud persistence, cross-device sync, or
  server-side story ownership.
- Public sharing links, collaborative authoring, social publishing, or a
  separate read-only reader mode.
- Allowing a second reader to choose paths independently from the creator.
- Forest Mystery, Space Adventure, Ocean Quest, and Superhero City. They remain
  coming soon.
- AI-generated scene images, image persistence, image regeneration, or changes
  to the existing dynamic image pipeline.
- Generating text or images for unselected branches.
- More than two generated suggestions per scene.
- A separate action to refresh suggestions without rewriting the leaf scene.
- Manual editing of generated paragraphs.
- Editing questionnaire answers after the opening scene exists.
- Rewriting scenes that already have generated descendants.
- Whole-story "Tell it again!" regeneration.
- Unlimited path depth, unlimited total nodes, unlimited saved stories, or
  server-enforced per-user quotas.
- A deterministic template fallback for arbitrary continuation choices. Failed
  operations remain retryable instead of inserting unrelated canned prose.
- Offline story generation. Previously saved stories remain readable offline,
  but new scenes require the server and Gemini.
- Printing, PDF export, audio narration, text-to-speech, or downloadable books.
- Analytics, usage dashboards, provider cost reporting, billing controls, or
  production rate limiting beyond the client-visible story limits.
- Cross-tab live synchronization between two open StoryForge tabs.
- Migrating old stories, because the existing application does not persist the
  fixed three-scene result.

## Further Notes

- This feature changes the core story shape from a fixed tuple of three scenes
  to a rooted tree. The domain model should be completed before the UI is
  rewritten so limits, deletion, navigation, and rewrites have one source of
  truth.
- The local story tree is the product record. The server generates one scene at
  a time and has no authority over saved branches.
- The 30-node limit controls both storage growth and generation cost, but it is
  a product guardrail rather than a security boundary in a stateless,
  unauthenticated application.
- Saving child-provided profile details in local browser storage should be
  stated plainly in My Stories. Per-story deletion must remain easy to find.
- Static artwork is an intentional first-release decision, not a failure path.
  It removes image latency and local-storage pressure while the branching
  experience is validated.
- The installed Next.js version has breaking changes relative to older releases.
  Its bundled documentation is the source of truth for page search parameters,
  client navigation, and route handlers during implementation.
