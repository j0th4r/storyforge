import type { Category } from "./categories";

export type Story = {
  title: string;
  scenes: [string, string, string];
};

export function renderTemplateStory(
  category: Category,
  answers: Record<string, string>
): Story {
  const scenes = category.scenes.map((scene) =>
    scene.parts
      .map((part) =>
        "text" in part ? part.text : (answers[part.field]?.trim() ?? "")
      )
      .join("")
  );
  return {
    title: category.storyTitle(answers),
    scenes: scenes as [string, string, string],
  };
}
