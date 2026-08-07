import Image from "next/image";
import Link from "next/link";
import { categories } from "./_lib/categories";
import Reveal from "./_components/Reveal";
import BookCoverCard from "./_components/ui/BookCoverCard";
import Button from "./_components/ui/Button";
import Card from "./_components/ui/Card";
import Eyebrow from "./_components/ui/Eyebrow";
import LinkAction from "./_components/ui/LinkAction";
import Parallax from "./_components/ui/Parallax";
import PhotoFrame from "./_components/ui/PhotoFrame";
import RibbonBadge from "./_components/ui/RibbonBadge";
import SectionHeading from "./_components/ui/SectionHeading";
import Sparkle from "./_components/ui/Sparkle";

const STEPS = [
  {
    chapter: "Chapter one",
    title: "You answer a few questions",
    body: "Who is this story about? What are they afraid of? The answers go straight into the first page.",
  },
  {
    chapter: "Chapter two",
    title: "You choose what happens next",
    body: "Each scene ends with a choice. Pick one, and the next part is written while you wait.",
  },
  {
    chapter: "The last page",
    title: "You keep the book",
    body: "When the story reaches its ending, it goes on your shelf to be read again from the start.",
  },
];

export default function Home() {
  return (
    <div className="flex-1">
      {/* Hero. The artwork is a framed print on the paper, not a bleed. */}
      <section className="mx-auto grid w-full max-w-(--content-width) items-center gap-12 px-6 pt-16 pb-24 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <h1
            className="sf-drift-in mt-6 font-display text-4xl leading-tight font-bold tracking-display text-terracotta-3 text-pretty"
            style={{ animationDelay: "80ms" }}
          >
            Create magical stories starring you!
          </h1>
          <p
            className="sf-drift-in mt-5 max-w-(--measure-prose) text-md leading-body text-ink-2"
            style={{ animationDelay: "160ms" }}
          >
            Pick an adventure, answer a few fun questions, and watch yourself
            become the hero of your very own storybook.
          </p>
          <div
            className="sf-drift-in mt-8 flex flex-wrap gap-4"
            style={{ animationDelay: "240ms" }}
          >
            <Button as={Link} href="/play/magical-kingdom" size="lg">
              Start my story
            </Button>
            <Button as={Link} href="#adventures" variant="outline" size="lg">
              See the adventures
            </Button>
          </div>
        </div>
        {/* Two heights on one sheet: the print is taped down and lags the
            page, Sparkle stands in front of it and leads. Nothing here is
            clipped, so he is free to stand past the print's corner. */}
        <div className="relative flex justify-center">
          <Parallax anchor="hero" depth={22} className="relative z-0">
            <PhotoFrame
              tilt={-1.4}
              caption="A castle above the clouds — where the first story begins"
              className="sf-drift-in"
            >
              <Image
                src="/illustrations/cloud-castle.svg"
                alt="A golden castle floating on a cloud"
                width={560}
                height={315}
                priority
                className="block h-auto w-full"
              />
            </PhotoFrame>
          </Parallax>
          <Parallax
            anchor="hero"
            depth={-30}
            className="pointer-events-none absolute -bottom-14 left-0 z-10 w-[96px] sm:-bottom-16 sm:w-[118px] lg:-left-10 lg:w-[144px]"
          >
            <div className="sf-drift-in" style={{ animationDelay: "420ms" }}>
              <Sparkle priority />
            </div>
          </Parallax>
        </div>
      </section>

      {/* The shelf. A recessed paper band — the second and last background
          color this composition is allowed. */}
      <section
        id="adventures"
        className="sf-paper relative scroll-mt-8 overflow-clip bg-paper-3 py-24"
      >
        {/* Drawn marks, pressed into the band rather than laid on it: they
            lag the page by the most of anything on the site, which is what
            makes the shelf itself read as recessed. `overflow-clip` on the
            band keeps them inside it without making it a scroll container,
            which would break the view() timeline for its descendants. */}
        <Parallax
          depth={64}
          aria-hidden="true"
          className="pointer-events-none absolute top-10 left-[4%] hidden font-display text-5xl leading-none text-paper-4 select-none md:block"
        >
          ❧
        </Parallax>
        <Parallax
          depth={52}
          aria-hidden="true"
          className="pointer-events-none absolute right-[5%] bottom-12 hidden font-display text-5xl leading-none text-paper-4 select-none md:block"
        >
          ❦
        </Parallax>

        <div className="relative mx-auto w-full max-w-(--content-width) px-6 sm:px-8">
          <Reveal className="text-center">
            <SectionHeading size="xl">Choose Your Adventure</SectionHeading>
            <p className="mx-auto mt-4 max-w-(--measure-prose) text-md leading-body text-ink-3">
              Every adventure asks its own questions and writes a story nobody
              has read before.
            </p>
          </Reveal>

          <div className="mt-16 flex flex-wrap justify-center gap-12">
            {categories.map((category, i) => (
              <Reveal
                key={category.slug}
                delay={i * 70}
                className={category.comingSoon ? "opacity-70" : ""}
              >
                <div className="group w-[150px]">
                  {category.comingSoon ? (
                    <BookCoverCard>
                      <Image
                        src={category.image}
                        alt={category.alt}
                        width={300}
                        height={380}
                        className="block h-[190px] w-full object-cover"
                      />
                    </BookCoverCard>
                  ) : (
                    <Link href={`/play/${category.slug}`} className="block">
                      <BookCoverCard>
                        <Image
                          src={category.image}
                          alt={category.alt}
                          width={300}
                          height={380}
                          className="block h-[190px] w-full object-cover"
                        />
                      </BookCoverCard>
                    </Link>
                  )}
                  <h3 className="mt-4 font-display text-xl leading-snug font-semibold tracking-display text-terracotta-3">
                    {category.title}
                  </h3>
                  <p className="mt-2 mb-3 text-xs leading-snug text-ink-3">
                    {category.tagline}
                  </p>
                  {category.comingSoon ? (
                    <Eyebrow tone="hint">Coming soon</Eyebrow>
                  ) : (
                    <LinkAction href={`/play/${category.slug}`}>
                      Read More…
                    </LinkAction>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works. */}
      <section className="mx-auto w-full max-w-(--content-width) px-6 py-32 sm:px-8">
        <Reveal className="text-center">
          <SectionHeading size="xl">How A Story Gets Written</SectionHeading>
        </Reveal>
        <div className="mt-16 grid gap-10 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <Reveal key={step.chapter} delay={i * 90} className="h-full">
              <Card className="h-full p-8">
                <Eyebrow>{step.chapter}</Eyebrow>
                <h3 className="my-3 font-display text-xl leading-snug font-semibold tracking-display text-terracotta-3">
                  {step.title}
                </h3>
                <p className="m-0 text-base leading-body text-ink-2">
                  {step.body}
                </p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Reader preview. A miniature of the real thing, so the promise on this
          page is the same object the child ends up holding. */}
      <section className="sf-paper bg-paper-3 py-24">
        <div className="mx-auto grid w-full max-w-(--content-width) items-center gap-12 px-6 sm:px-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
          {/* The one place the promise is the object itself, so the spread
              is the only thing on this band that lifts off the paper. */}
          <Parallax depth={-28}>
            <div className="grid grid-cols-2 overflow-hidden rounded-md border border-paper-4 shadow-float">
              <div className="sf-paper relative bg-paper-0 p-6 inset-shadow-page">
                <p className="sf-rule-heading mb-4">
                  <Eyebrow tone="muted">The Whispering Woods</Eyebrow>
                </p>
                <p className="m-0 font-story text-base leading-[1.9] text-ink-2 text-pretty">
                  <span className="sf-dropcap sf-dropcap--preview">T</span>he
                  gate creaks. Somewhere past the tomatoes, something is
                  whistling back, and it is not a bird. Mira counts to three the
                  way her grandmother taught her.
                </p>
                <span className="absolute bottom-3 left-6 text-xs leading-snug text-ink-3">
                  12
                </span>
              </div>
              <div className="sf-paper relative border-l-2 border-paper-3 bg-paper-0 p-6 inset-shadow-page">
                <p className="sf-rule-heading mb-4">
                  <Eyebrow tone="muted">What happens next?</Eyebrow>
                </p>
                <div className="grid gap-3">
                  <div className="rounded-lg border-2 border-terracotta-3 bg-paper-0 px-4 py-3 font-display text-base leading-snug font-semibold tracking-display text-ink-1 shadow-raised">
                    Follow the whistling
                  </div>
                  <div className="rounded-lg border-2 border-paper-4 bg-paper-0 px-4 py-3 font-display text-base leading-snug font-semibold tracking-display text-ink-1">
                    Stay by the gate
                  </div>
                </div>
                <span className="absolute right-6 bottom-3 text-xs leading-snug text-ink-3">
                  13
                </span>
              </div>
            </div>
          </Parallax>
          <Reveal>
            <SectionHeading size="lg">Read It Like A Book</SectionHeading>
            <p className="mt-5 max-w-(--measure-prose) text-md leading-body text-ink-2">
              Finished stories open as a two-page spread, set in a serif made
              for reading aloud. Pages turn with a slow slide, so nobody is
              rushed.
            </p>
            <div className="mt-8">
              <Button as={Link} href="/stories" variant="secondary" size="lg">
                Open a story
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
