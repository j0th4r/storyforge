export const BRANCHING_STORY_VERSION = 1 as const;

export type StoryChoiceSource = "suggested" | "custom" | "finish";

export type StoryChoice = {
  id: string;
  label: string;
  source: StoryChoiceSource;
  childId?: string;
};

export type SceneNode = {
  id: string;
  parentId: string | null;
  text: string;
  mapLabel: string;
  incomingDecision: string | null;
  isEnding: boolean;
  choices: StoryChoice[];
};

export type BranchingStory = {
  version: typeof BRANCHING_STORY_VERSION;
  id: string;
  category: string;
  title: string;
  answers: Readonly<Record<string, string>>;
  rootNodeId: string;
  currentNodeId: string;
  nodes: Record<string, SceneNode>;
  createdAt: string;
  updatedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isIsoDate(value: unknown): value is string {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function parseChoice(value: unknown): StoryChoice | null {
  if (!isRecord(value)) return null;
  const { id, label, source, childId } = value;
  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(label) ||
    (source !== "suggested" && source !== "custom" && source !== "finish") ||
    (childId !== undefined && !isNonEmptyString(childId))
  ) {
    return null;
  }
  return childId === undefined
    ? { id, label, source }
    : { id, label, source, childId };
}

function parseNode(value: unknown): SceneNode | null {
  if (!isRecord(value)) return null;
  const {
    id,
    parentId,
    text,
    mapLabel,
    incomingDecision,
    isEnding,
    choices,
  } = value;
  if (
    !isNonEmptyString(id) ||
    (parentId !== null && !isNonEmptyString(parentId)) ||
    !isNonEmptyString(text) ||
    !isNonEmptyString(mapLabel) ||
    (incomingDecision !== null && !isNonEmptyString(incomingDecision)) ||
    typeof isEnding !== "boolean" ||
    !Array.isArray(choices)
  ) {
    return null;
  }

  const parsedChoices = choices.map(parseChoice);
  if (
    parsedChoices.some((choice) => choice === null) ||
    (isEnding && parsedChoices.length > 0)
  ) {
    return null;
  }

  return {
    id,
    parentId,
    text,
    mapLabel,
    incomingDecision,
    isEnding,
    choices: parsedChoices as StoryChoice[],
  };
}

export function parseBranchingStory(value: unknown): BranchingStory | null {
  if (!isRecord(value)) return null;
  const {
    version,
    id,
    category,
    title,
    answers,
    rootNodeId,
    currentNodeId,
    nodes,
    createdAt,
    updatedAt,
  } = value;
  if (
    version !== BRANCHING_STORY_VERSION ||
    !isNonEmptyString(id) ||
    !isNonEmptyString(category) ||
    !isNonEmptyString(title) ||
    !isRecord(answers) ||
    Object.keys(answers).length === 0 ||
    !Object.values(answers).every(isNonEmptyString) ||
    !isNonEmptyString(rootNodeId) ||
    !isNonEmptyString(currentNodeId) ||
    !isRecord(nodes) ||
    !isIsoDate(createdAt) ||
    !isIsoDate(updatedAt)
  ) {
    return null;
  }

  const parsedNodes: Record<string, SceneNode> = {};
  const choiceIds = new Set<string>();
  for (const [nodeId, rawNode] of Object.entries(nodes)) {
    const node = parseNode(rawNode);
    if (!node || node.id !== nodeId) return null;
    const suggestedChoices = node.choices.filter(
      (choice) => choice.source === "suggested"
    );
    if (
      (!node.isEnding && suggestedChoices.length !== 2) ||
      node.choices.some(
        (choice) => choice.source !== "suggested" && !choice.childId
      )
    ) {
      return null;
    }
    for (const choice of node.choices) {
      if (choiceIds.has(choice.id)) return null;
      choiceIds.add(choice.id);
    }
    parsedNodes[nodeId] = node;
  }

  const root = parsedNodes[rootNodeId];
  if (
    !root ||
    root.parentId !== null ||
    root.incomingDecision !== null ||
    !parsedNodes[currentNodeId]
  ) {
    return null;
  }

  const referencedChildren = new Set<string>();
  for (const node of Object.values(parsedNodes)) {
    for (const choice of node.choices) {
      if (!choice.childId) continue;
      const child = parsedNodes[choice.childId];
      if (
        !child ||
        child.parentId !== node.id ||
        referencedChildren.has(child.id)
      ) {
        return null;
      }
      referencedChildren.add(child.id);
    }
  }

  for (const node of Object.values(parsedNodes)) {
    if (node.id === rootNodeId) continue;
    if (
      !node.parentId ||
      !node.incomingDecision ||
      !parsedNodes[node.parentId] ||
      !referencedChildren.has(node.id)
    ) {
      return null;
    }

    const ancestors = new Set<string>();
    let current: SceneNode | undefined = node;
    while (current) {
      if (ancestors.has(current.id)) return null;
      ancestors.add(current.id);
      if (current.parentId === null) break;
      current = parsedNodes[current.parentId];
    }
    if (current?.id !== rootNodeId) return null;
  }

  return {
    version: BRANCHING_STORY_VERSION,
    id,
    category,
    title,
    answers: Object.freeze({ ...(answers as Record<string, string>) }),
    rootNodeId,
    currentNodeId,
    nodes: parsedNodes,
    createdAt,
    updatedAt,
  };
}

type OpeningSceneInput = {
  text: string;
  mapLabel: string;
  suggestions: readonly [string, string];
};

type CreateOpeningStoryInput = {
  storyId: string;
  rootNodeId: string;
  choiceIds: readonly [string, string];
  category: string;
  title: string;
  answers: Record<string, string>;
  scene: OpeningSceneInput;
  now: string;
};

export function createOpeningStory({
  storyId,
  rootNodeId,
  choiceIds,
  category,
  title,
  answers,
  scene,
  now,
}: CreateOpeningStoryInput): BranchingStory {
  return {
    version: BRANCHING_STORY_VERSION,
    id: storyId,
    category,
    title,
    answers: Object.freeze({ ...answers }),
    rootNodeId,
    currentNodeId: rootNodeId,
    nodes: {
      [rootNodeId]: {
        id: rootNodeId,
        parentId: null,
        text: scene.text,
        mapLabel: scene.mapLabel,
        incomingDecision: null,
        isEnding: false,
        choices: scene.suggestions.map((label, index) => ({
          id: choiceIds[index],
          label,
          source: "suggested" as const,
        })),
      },
    },
    createdAt: now,
    updatedAt: now,
  };
}

/** A path may contain at most this many scenes, including its ending. */
export const PATH_SCENE_LIMIT = 12;

/** A story tree may contain at most this many generated scene nodes. */
export const TREE_NODE_LIMIT = 30;

export type GenerationLimitStatus = {
  /** Number of scenes from the root through the given node, inclusive. */
  pathLength: number;
  /** Total number of generated scene nodes in the whole story. */
  nodeCount: number;
  /** Whether a new suggested or custom continuation may be generated. */
  canContinue: boolean;
  /** Whether the given leaf scene may be rewritten. */
  canRewrite: boolean;
  /** Whether the active path may still be finished with a conclusion. */
  canFinish: boolean;
  /** True once the path has reached the 12-scene limit. */
  pathLimitReached: boolean;
  /** True once the tree has reached the 30-node limit. */
  treeLimitReached: boolean;
};

/**
 * Reports the current path and tree capacity for a given node so callers can
 * decide which generation operations remain available. Returns null when the
 * node cannot be resolved to a valid active path.
 */
export function getGenerationLimitStatus(
  story: BranchingStory,
  nodeId: string
): GenerationLimitStatus | null {
  const path = getActivePath(story, nodeId);
  if (!path) return null;

  const pathLength = path.length;
  const nodeCount = Object.keys(story.nodes).length;
  const pathLimitReached = pathLength >= PATH_SCENE_LIMIT;
  const treeLimitReached = nodeCount >= TREE_NODE_LIMIT;

  // At depth 11 (path length 11) or node count 29, remaining generation
  // capacity is reserved for finishing the active path: only a conclusion
  // may fill the last available slot. Rewriting a leaf in place does not
  // consume additional path or tree capacity, so it remains available
  // through the same threshold as finishing.
  const canGenerateMoreThanEnding =
    pathLength < PATH_SCENE_LIMIT - 1 && nodeCount < TREE_NODE_LIMIT - 1;
  const canGenerateAnEnding = !pathLimitReached && !treeLimitReached;

  return {
    pathLength,
    nodeCount,
    canContinue: canGenerateMoreThanEnding,
    canRewrite: canGenerateAnEnding,
    canFinish: canGenerateAnEnding,
    pathLimitReached,
    treeLimitReached,
  };
}

export function getActivePath(
  story: BranchingStory,
  nodeId = story.currentNodeId
): SceneNode[] | null {
  const path: SceneNode[] = [];
  const visited = new Set<string>();
  let current = story.nodes[nodeId];

  while (current) {
    if (visited.has(current.id)) return null;
    visited.add(current.id);
    path.unshift(current);

    if (current.parentId === null) {
      return current.id === story.rootNodeId ? path : null;
    }
    current = story.nodes[current.parentId];
  }

  return null;
}

export type NavigateToNodeResult =
  | { ok: true; story: BranchingStory }
  | {
      ok: false;
      reason: "node-not-found" | "already-current" | "invalid-time";
    };

export function navigateToNode(
  story: BranchingStory,
  nodeId: string,
  now: string
): NavigateToNodeResult {
  if (!story.nodes[nodeId]) return { ok: false, reason: "node-not-found" };
  if (story.currentNodeId === nodeId) {
    return { ok: false, reason: "already-current" };
  }
  if (!isIsoDate(now)) return { ok: false, reason: "invalid-time" };

  return {
    ok: true,
    story: {
      ...story,
      currentNodeId: nodeId,
      updatedAt: now,
    },
  };
}

type ContinuationSceneInput = {
  text: string;
  mapLabel: string;
  normalizedDecision: string;
  suggestions: readonly [string, string];
};

type LinkSuggestedContinuationInput = {
  parentNodeId: string;
  choiceId: string;
  childNodeId: string;
  childChoiceIds: readonly [string, string];
  scene: ContinuationSceneInput;
  now: string;
};

export type LinkSuggestedContinuationResult =
  | { ok: true; story: BranchingStory }
  | {
      ok: false;
      reason:
        | "parent-not-found"
        | "parent-not-current"
        | "parent-is-ending"
        | "choice-not-found"
        | "choice-not-suggested"
        | "choice-already-linked"
        | "identifier-conflict"
        | "invalid-scene"
        | "path-limit-reached"
        | "tree-limit-reached";
    };

export function linkSuggestedContinuation(
  story: BranchingStory,
  {
    parentNodeId,
    choiceId,
    childNodeId,
    childChoiceIds,
    scene,
    now,
  }: LinkSuggestedContinuationInput
): LinkSuggestedContinuationResult {
  const parent = story.nodes[parentNodeId];
  if (!parent) return { ok: false, reason: "parent-not-found" };
  if (story.currentNodeId !== parentNodeId) {
    return { ok: false, reason: "parent-not-current" };
  }
  if (parent.isEnding) return { ok: false, reason: "parent-is-ending" };

  const selectedChoice = parent.choices.find(
    (choice) => choice.id === choiceId
  );
  if (!selectedChoice) return { ok: false, reason: "choice-not-found" };
  if (selectedChoice.source !== "suggested") {
    return { ok: false, reason: "choice-not-suggested" };
  }
  if (selectedChoice.childId) {
    return { ok: false, reason: "choice-already-linked" };
  }

  const limitStatus = getGenerationLimitStatus(story, parentNodeId);
  if (!limitStatus) return { ok: false, reason: "parent-not-found" };
  if (!limitStatus.canContinue) {
    return {
      ok: false,
      reason:
        limitStatus.pathLength >= PATH_SCENE_LIMIT - 1
          ? "path-limit-reached"
          : "tree-limit-reached",
    };
  }

  const existingIds = new Set<string>(Object.keys(story.nodes));
  for (const node of Object.values(story.nodes)) {
    for (const choice of node.choices) existingIds.add(choice.id);
  }
  const newIds = [childNodeId, ...childChoiceIds];
  if (
    new Set(newIds).size !== newIds.length ||
    newIds.some((id) => !isNonEmptyString(id) || existingIds.has(id))
  ) {
    return { ok: false, reason: "identifier-conflict" };
  }

  const [firstSuggestion, secondSuggestion] = scene.suggestions;
  if (
    !isNonEmptyString(scene.text) ||
    !isNonEmptyString(scene.mapLabel) ||
    !isNonEmptyString(scene.normalizedDecision) ||
    !isNonEmptyString(firstSuggestion) ||
    !isNonEmptyString(secondSuggestion) ||
    firstSuggestion.localeCompare(secondSuggestion, undefined, {
      sensitivity: "base",
    }) === 0 ||
    !isIsoDate(now)
  ) {
    return { ok: false, reason: "invalid-scene" };
  }

  const child: SceneNode = {
    id: childNodeId,
    parentId: parentNodeId,
    text: scene.text,
    mapLabel: scene.mapLabel,
    incomingDecision: scene.normalizedDecision,
    isEnding: false,
    choices: scene.suggestions.map((label, index) => ({
      id: childChoiceIds[index],
      label,
      source: "suggested" as const,
    })),
  };
  const linkedParent: SceneNode = {
    ...parent,
    choices: parent.choices.map((choice) =>
      choice.id === choiceId ? { ...choice, childId: childNodeId } : choice
    ),
  };

  return {
    ok: true,
    story: {
      ...story,
      currentNodeId: childNodeId,
      nodes: {
        ...story.nodes,
        [parentNodeId]: linkedParent,
        [childNodeId]: child,
      },
      updatedAt: now,
    },
  };
}

type LinkCustomContinuationInput = {
  parentNodeId: string;
  choiceId: string;
  childNodeId: string;
  childChoiceIds: readonly [string, string];
  scene: ContinuationSceneInput;
  now: string;
};

export type LinkCustomContinuationResult =
  | { ok: true; story: BranchingStory }
  | {
      ok: false;
      reason:
        | "parent-not-found"
        | "parent-not-current"
        | "parent-is-ending"
        | "identifier-conflict"
        | "invalid-scene"
        | "path-limit-reached"
        | "tree-limit-reached";
    };

/**
 * Creates a brand-new custom choice on the parent node and links it to a
 * freshly generated child scene in one step. Unlike a suggested choice, a
 * custom choice does not pre-exist on the parent, so this function both
 * creates and links it. The choice's stored label is always the server's
 * normalized decision, never the raw text the creator typed.
 */
export function linkCustomContinuation(
  story: BranchingStory,
  {
    parentNodeId,
    choiceId,
    childNodeId,
    childChoiceIds,
    scene,
    now,
  }: LinkCustomContinuationInput
): LinkCustomContinuationResult {
  const parent = story.nodes[parentNodeId];
  if (!parent) return { ok: false, reason: "parent-not-found" };
  if (story.currentNodeId !== parentNodeId) {
    return { ok: false, reason: "parent-not-current" };
  }
  if (parent.isEnding) return { ok: false, reason: "parent-is-ending" };

  const limitStatus = getGenerationLimitStatus(story, parentNodeId);
  if (!limitStatus) return { ok: false, reason: "parent-not-found" };
  if (!limitStatus.canContinue) {
    return {
      ok: false,
      reason:
        limitStatus.pathLength >= PATH_SCENE_LIMIT - 1
          ? "path-limit-reached"
          : "tree-limit-reached",
    };
  }

  const existingIds = new Set<string>(Object.keys(story.nodes));
  for (const node of Object.values(story.nodes)) {
    for (const choice of node.choices) existingIds.add(choice.id);
  }
  const newIds = [choiceId, childNodeId, ...childChoiceIds];
  if (
    new Set(newIds).size !== newIds.length ||
    newIds.some((id) => !isNonEmptyString(id) || existingIds.has(id))
  ) {
    return { ok: false, reason: "identifier-conflict" };
  }

  const [firstSuggestion, secondSuggestion] = scene.suggestions;
  if (
    !isNonEmptyString(scene.text) ||
    !isNonEmptyString(scene.mapLabel) ||
    !isNonEmptyString(scene.normalizedDecision) ||
    !isNonEmptyString(firstSuggestion) ||
    !isNonEmptyString(secondSuggestion) ||
    firstSuggestion.localeCompare(secondSuggestion, undefined, {
      sensitivity: "base",
    }) === 0 ||
    !isIsoDate(now)
  ) {
    return { ok: false, reason: "invalid-scene" };
  }

  const child: SceneNode = {
    id: childNodeId,
    parentId: parentNodeId,
    text: scene.text,
    mapLabel: scene.mapLabel,
    incomingDecision: scene.normalizedDecision,
    isEnding: false,
    choices: scene.suggestions.map((label, index) => ({
      id: childChoiceIds[index],
      label,
      source: "suggested" as const,
    })),
  };
  const newChoice: StoryChoice = {
    id: choiceId,
    label: scene.normalizedDecision,
    source: "custom",
    childId: childNodeId,
  };
  const linkedParent: SceneNode = {
    ...parent,
    choices: [...parent.choices, newChoice],
  };

  return {
    ok: true,
    story: {
      ...story,
      currentNodeId: childNodeId,
      nodes: {
        ...story.nodes,
        [parentNodeId]: linkedParent,
        [childNodeId]: child,
      },
      updatedAt: now,
    },
  };
}

export const FINISH_CHOICE_LABEL = "Finish this adventure";

type ConclusionSceneInput = {
  text: string;
  mapLabel: string;
  normalizedDecision: string;
};

type LinkConclusionInput = {
  parentNodeId: string;
  choiceId: string;
  childNodeId: string;
  scene: ConclusionSceneInput;
  now: string;
};

export type LinkConclusionResult =
  | { ok: true; story: BranchingStory }
  | {
      ok: false;
      reason:
        | "parent-not-found"
        | "parent-not-current"
        | "parent-is-ending"
        | "already-finished"
        | "identifier-conflict"
        | "invalid-scene"
        | "path-limit-reached"
        | "tree-limit-reached";
    };

/**
 * Creates a new "finish" choice on the parent node and links it to a fresh
 * concluding child scene. A parent may only be finished once: once a finish
 * choice exists, reopening that ending should use `navigateToNode` instead of
 * calling this function again.
 */
export function linkConclusion(
  story: BranchingStory,
  { parentNodeId, choiceId, childNodeId, scene, now }: LinkConclusionInput
): LinkConclusionResult {
  const parent = story.nodes[parentNodeId];
  if (!parent) return { ok: false, reason: "parent-not-found" };
  if (story.currentNodeId !== parentNodeId) {
    return { ok: false, reason: "parent-not-current" };
  }
  if (parent.isEnding) return { ok: false, reason: "parent-is-ending" };
  if (parent.choices.some((choice) => choice.source === "finish")) {
    return { ok: false, reason: "already-finished" };
  }

  const limitStatus = getGenerationLimitStatus(story, parentNodeId);
  if (!limitStatus) return { ok: false, reason: "parent-not-found" };
  if (!limitStatus.canFinish) {
    return {
      ok: false,
      reason:
        limitStatus.pathLimitReached
          ? "path-limit-reached"
          : "tree-limit-reached",
    };
  }

  const existingIds = new Set<string>(Object.keys(story.nodes));
  for (const node of Object.values(story.nodes)) {
    for (const choice of node.choices) existingIds.add(choice.id);
  }
  const newIds = [choiceId, childNodeId];
  if (
    new Set(newIds).size !== newIds.length ||
    newIds.some((id) => !isNonEmptyString(id) || existingIds.has(id))
  ) {
    return { ok: false, reason: "identifier-conflict" };
  }

  if (
    !isNonEmptyString(scene.text) ||
    !isNonEmptyString(scene.mapLabel) ||
    !isNonEmptyString(scene.normalizedDecision) ||
    !isIsoDate(now)
  ) {
    return { ok: false, reason: "invalid-scene" };
  }

  const child: SceneNode = {
    id: childNodeId,
    parentId: parentNodeId,
    text: scene.text,
    mapLabel: scene.mapLabel,
    incomingDecision: scene.normalizedDecision,
    isEnding: true,
    choices: [],
  };
  const newChoice: StoryChoice = {
    id: choiceId,
    label: FINISH_CHOICE_LABEL,
    source: "finish",
    childId: childNodeId,
  };
  const linkedParent: SceneNode = {
    ...parent,
    choices: [...parent.choices, newChoice],
  };

  return {
    ok: true,
    story: {
      ...story,
      currentNodeId: childNodeId,
      nodes: {
        ...story.nodes,
        [parentNodeId]: linkedParent,
        [childNodeId]: child,
      },
      updatedAt: now,
    },
  };
}

type RewriteSceneInput = {
  text: string;
  mapLabel: string;
  suggestions: readonly [string, string];
};

type RewriteLeafSceneInput = {
  nodeId: string;
  choiceIds: readonly [string, string];
  scene: RewriteSceneInput;
  now: string;
};

export type RewriteLeafSceneResult =
  | { ok: true; story: BranchingStory }
  | {
      ok: false;
      reason:
        | "node-not-found"
        | "node-is-ending"
        | "node-has-children"
        | "identifier-conflict"
        | "invalid-scene"
        | "path-limit-reached"
        | "tree-limit-reached";
    };

/**
 * Replaces a leaf scene's prose, map label, and suggestions in place. The
 * node's identifier, parent link, and incoming decision are preserved. A
 * scene is only eligible while it has no generated children, so an ancestor
 * rewrite can never invalidate descendants that already exist.
 */
export function rewriteLeafScene(
  story: BranchingStory,
  { nodeId, choiceIds, scene, now }: RewriteLeafSceneInput
): RewriteLeafSceneResult {
  const node = story.nodes[nodeId];
  if (!node) return { ok: false, reason: "node-not-found" };
  if (node.isEnding) return { ok: false, reason: "node-is-ending" };
  if (node.choices.some((choice) => choice.childId)) {
    return { ok: false, reason: "node-has-children" };
  }

  const limitStatus = getGenerationLimitStatus(story, nodeId);
  if (!limitStatus) return { ok: false, reason: "node-not-found" };
  if (!limitStatus.canRewrite) {
    return {
      ok: false,
      reason:
        limitStatus.pathLength >= PATH_SCENE_LIMIT - 1
          ? "path-limit-reached"
          : "tree-limit-reached",
    };
  }

  const existingIds = new Set<string>(Object.keys(story.nodes));
  for (const existingNode of Object.values(story.nodes)) {
    for (const choice of existingNode.choices) existingIds.add(choice.id);
  }
  // The node's own (unlinked) choice ids are being replaced, so they should
  // not count as conflicts against the new ids.
  for (const choice of node.choices) existingIds.delete(choice.id);
  if (
    new Set(choiceIds).size !== choiceIds.length ||
    choiceIds.some((id) => !isNonEmptyString(id) || existingIds.has(id))
  ) {
    return { ok: false, reason: "identifier-conflict" };
  }

  const [firstSuggestion, secondSuggestion] = scene.suggestions;
  if (
    !isNonEmptyString(scene.text) ||
    !isNonEmptyString(scene.mapLabel) ||
    !isNonEmptyString(firstSuggestion) ||
    !isNonEmptyString(secondSuggestion) ||
    firstSuggestion.localeCompare(secondSuggestion, undefined, {
      sensitivity: "base",
    }) === 0 ||
    !isIsoDate(now)
  ) {
    return { ok: false, reason: "invalid-scene" };
  }

  const rewrittenNode: SceneNode = {
    ...node,
    text: scene.text,
    mapLabel: scene.mapLabel,
    choices: scene.suggestions.map((label, index) => ({
      id: choiceIds[index],
      label,
      source: "suggested" as const,
    })),
  };

  return {
    ok: true,
    story: {
      ...story,
      nodes: {
        ...story.nodes,
        [nodeId]: rewrittenNode,
      },
      updatedAt: now,
    },
  };
}

/** Returns true when the story contains at least one ending node. */
export function storyHasEnding(story: BranchingStory): boolean {
  return Object.values(story.nodes).some((node) => node.isEnding);
}

export type DeleteBranchResult =
  | { ok: true; story: BranchingStory }
  | {
      ok: false;
      reason: "node-not-found" | "root-protected" | "invalid-time";
    };

/**
 * Deletes a generated non-root node and every descendant scene. The choice
 * that led to the deleted node is repaired on its parent: a suggested choice
 * is cleared back to an unlinked choice so it can be generated again, while a
 * custom or finish choice (which cannot exist without a child, per the story
 * schema) is removed entirely. If the current node was inside the deleted
 * subtree, the parent of the deleted node becomes current.
 */
export function deleteBranch(
  story: BranchingStory,
  nodeId: string,
  now: string
): DeleteBranchResult {
  const node = story.nodes[nodeId];
  if (!node) return { ok: false, reason: "node-not-found" };
  if (nodeId === story.rootNodeId) {
    return { ok: false, reason: "root-protected" };
  }
  if (!isIsoDate(now)) return { ok: false, reason: "invalid-time" };

  const subtreeIds = new Set<string>();
  const queue: string[] = [nodeId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (subtreeIds.has(id)) continue;
    subtreeIds.add(id);
    const current = story.nodes[id];
    if (!current) continue;
    for (const choice of current.choices) {
      if (choice.childId) queue.push(choice.childId);
    }
  }

  const remainingNodes: Record<string, SceneNode> = {};
  for (const [id, existingNode] of Object.entries(story.nodes)) {
    if (!subtreeIds.has(id)) remainingNodes[id] = existingNode;
  }

  const parentId = node.parentId as string;
  const parent = remainingNodes[parentId];
  if (parent) {
    const repairedChoices: StoryChoice[] = [];
    for (const choice of parent.choices) {
      if (choice.childId !== nodeId) {
        repairedChoices.push(choice);
        continue;
      }
      if (choice.source === "suggested") {
        repairedChoices.push({
          id: choice.id,
          label: choice.label,
          source: choice.source,
        });
      }
      // Custom and finish choices cannot exist without a child, so they are
      // removed entirely rather than left dangling.
    }
    remainingNodes[parentId] = { ...parent, choices: repairedChoices };
  }

  const currentNodeId = subtreeIds.has(story.currentNodeId)
    ? parentId
    : story.currentNodeId;

  return {
    ok: true,
    story: {
      ...story,
      nodes: remainingNodes,
      currentNodeId,
      updatedAt: now,
    },
  };
}
