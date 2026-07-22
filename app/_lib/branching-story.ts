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
        child.incomingDecision !== choice.label ||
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
