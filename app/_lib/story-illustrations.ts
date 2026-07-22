import type { Category } from "./categories";

export type SceneRole = "opening" | "intermediate" | "ending";

export function getStoryIllustration(
  category: Category,
  role: SceneRole,
  depth: number
): { src: string; alt: string } {
  const roleIndex =
    role === "opening"
      ? 0
      : role === "ending"
        ? Math.min(2, category.scenes.length - 1)
        : Math.min(1 + (Math.max(1, depth) - 1) % 2, category.scenes.length - 1);
  const scene = category.scenes[roleIndex] ?? category.scenes[0];
  return { src: scene.image, alt: scene.alt };
}
