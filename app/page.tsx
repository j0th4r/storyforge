import Image from "next/image";
import Link from "next/link";
import { categories } from "./_lib/categories";

export default function Home() {
  return (
    <div className="flex-1">
      <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 px-6 pb-16 pt-12 sm:flex-row sm:pt-20">
        <div className="flex-1 text-center sm:text-left">
          <h1 className="font-display text-4xl font-bold leading-tight text-indigo-950 sm:text-6xl">
            Create magical stories{" "}
            <span className="text-amber-500">starring you!</span>
          </h1>
          <p className="mt-4 max-w-md text-lg text-slate-600">
            Pick an adventure, answer a few fun questions, and watch yourself
            become the hero of your very own storybook.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href="/#adventures"
              className="rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-indigo-950 shadow-md transition-colors hover:bg-amber-300"
            >
              ✨ Start creating stories
            </Link>
            <Link
              href="/play/magical-kingdom"
              className="rounded-full border-2 border-indigo-300 px-8 py-3 text-lg font-bold text-indigo-800 transition-colors hover:border-indigo-500 hover:bg-white"
            >
              🏰 Play Magical Kingdom
            </Link>
          </div>
        </div>
        <div className="relative flex-1">
          <div className="overflow-hidden rounded-3xl shadow-lg">
            <Image
              src="/illustrations/cloud-castle.svg"
              alt="A golden castle floating on a fluffy cloud"
              width={560}
              height={315}
              priority
              className="h-auto w-full"
            />
          </div>
          <Image
            src="/illustrations/mascot.svg"
            alt="Sparkle the dragon, the StoryForge mascot"
            width={110}
            height={110}
            className="absolute -bottom-6 -left-4 drop-shadow-md"
          />
        </div>
      </section>

      <section id="adventures" className="bg-white/70 py-16">
        <div className="mx-auto w-full max-w-5xl px-6">
          <h2 className="text-center font-display text-3xl font-bold text-indigo-950 sm:text-4xl">
            Choose your adventure
          </h2>
          <p className="mt-2 text-center text-slate-600">
            Every adventure asks its own questions and tells a brand-new story.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const card = (
                <div
                  className={`flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-md transition-transform ${
                    category.comingSoon
                      ? "opacity-70"
                      : "hover:-translate-y-1 hover:shadow-xl"
                  }`}
                >
                  <div
                    className={`flex h-44 items-center justify-center ${category.tint} p-4`}
                  >
                    <Image
                      src={category.image}
                      alt={category.alt}
                      width={280}
                      height={160}
                      className="max-h-36 w-auto"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-2xl font-bold text-indigo-950">
                      {category.emoji} {category.title}
                    </h3>
                    <p className="mt-1 flex-1 text-slate-600">
                      {category.tagline}
                    </p>
                    <span
                      className={`mt-4 inline-block w-fit rounded-full px-4 py-1.5 text-sm font-bold ${
                        category.comingSoon
                          ? "bg-slate-100 text-slate-500"
                          : "bg-amber-400 text-indigo-950"
                      }`}
                    >
                      {category.comingSoon ? "Coming soon" : "Start your story →"}
                    </span>
                  </div>
                </div>
              );

              return category.comingSoon ? (
                <div key={category.slug}>{card}</div>
              ) : (
                <Link key={category.slug} href={`/play/${category.slug}`}>
                  {card}
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
