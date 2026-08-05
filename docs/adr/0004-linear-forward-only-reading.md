# 4. Make reading linear and forward-only while preserving the branching data shape

## Status

Accepted

## Context

StoryForge originally shipped the product described by
`docs/prd-branching-stories.md`: a child could use Story Paths as a control to
return to an earlier Scene, select or create another branch, remove branches, and
move among multiple paths and Endings. That PRD presents branching as the
product's headline capability.

The tracker beside the book is now read-only and is called Your Story So Far. A
child can reread earlier Scenes by turning Leaves, but cannot use the tracker to
make an earlier Scene current. Without a way back onto an earlier Scene, no path
to a second branch is reachable. Keeping controls and mutation machinery for
branching would therefore mean shipping code no child can run.

This decision plainly contradicts `docs/prd-branching-stories.md`; it does not
quietly supersede or reinterpret that document. The ADR records the reason for
the contradiction so the choice can be revisited rather than forgotten.

## Decision

- StoryForge is a linear storybook. It is written one Scene at a time, forward
  from the opening Scene as the child chooses what happens next, until an Ending.
- Your Story So Far is a read-only tracker of the Scenes written in that order.
  It does not jump back, remove a Scene, restore another path, or expose branch
  controls. Earlier Scenes are available only for rereading in the book.
- Branching behavior that depends on returning to an earlier Scene is retired.
  Once a choice creates the next Scene, the Adventure continues from that Scene.
- The `BranchingStory` data shape is deliberately retained. It remains a tree
  type whose reachable product behavior now produces a single list-like path.
  Existing saved Adventures therefore load without a storage migration, and the
  data model leaves room for branching to return without another schema change.

## Consequences

- The interface and documentation describe one forward Active Path to one Ending
  rather than alternate paths that cannot be reached.
- Some domain names and parent/child links still describe a tree. That mismatch
  is intentional compatibility and reversibility, not evidence that branching is
  currently available.
- Restoring branching requires a new product decision and a reachable interface
  for selecting earlier Scenes; the retained shape alone does not make the
  behavior part of the product.
