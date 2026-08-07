# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`CONTEXT.md`** at the repo root, or
- **`CONTEXT-MAP.md`** at the repo root if it exists — it points at one `CONTEXT.md` per context. Read each one relevant to the topic.
- **`docs/adr/`** — read ADRs that touch the area you're about to work in. In multi-context repos, also check `src/<context>/docs/adr/` for context-scoped decisions.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

### Until `CONTEXT.md` exists, this repo's vocabulary lives elsewhere

There is no `CONTEXT.md` yet, but StoryForge already has a glossary and a set of
standing commitments. Read these instead:

- **`PRODUCT.md`** — users, purpose, operating context, capabilities and
  constraints, brand commitments, product principles, and accessibility
  commitments. Its "Terminology used with children" list (adventure, scene,
  choice, path, ending, My Stories, Story Paths) is the glossary for anything
  user-facing, and the "Voice" commitment governs copy: warm read-aloud
  fairytale register, never technical, failures phrased gently and never as
  errors. Its "Evidence on Hand" section is binding — there are no users, no
  usage data, and no pricing, and output must not invent any.
- **`DESIGN.md`** — the design system: named colours, typography scale, spacing,
  radii, and component tokens. Use these token names rather than raw values when
  naming or describing visual work.
- **`docs/prd-*.md`** and **`plans/*.md`** — prior PRDs and their implementation
  plans. `docs/prd-branching-stories.md` is the most current statement of
  product shape.

When `CONTEXT.md` is eventually created, it supersedes this section as the
glossary of record; `PRODUCT.md` and `DESIGN.md` remain authoritative for
product commitments and design tokens respectively.

## File structure

Single-context repo (most repos):

```text
/
├── CONTEXT.md
├── docs/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── src/
```

Multi-context repo (presence of `CONTEXT-MAP.md` at the root):

```text
/
├── CONTEXT-MAP.md
├── docs/adr/                          ← system-wide decisions
└── src/
    ├── ordering/
    │   ├── CONTEXT.md
    │   └── docs/adr/                  ← context-specific decisions
    └── billing/
        ├── CONTEXT.md
        └── docs/adr/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `CONTEXT.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal — either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders) — but worth reopening because…_
