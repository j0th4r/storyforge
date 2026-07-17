import { notFound } from "next/navigation";
import { categories, getCategory } from "../../_lib/categories";
import StoryGame from "../../_components/StoryGame";

export function generateStaticParams() {
  return categories
    .filter((c) => !c.comingSoon)
    .map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const found = getCategory(category);
  return { title: found ? `${found.title} — StoryForge` : "StoryForge" };
}

export default async function PlayPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const found = getCategory(category);
  if (!found || found.comingSoon) {
    notFound();
  }
  return <StoryGame slug={category} />;
}
