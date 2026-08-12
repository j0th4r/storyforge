import type { Metadata } from "next";
import { Grandstander, Lora, PT_Sans } from "next/font/google";
import Link from "next/link";
import LinkAction from "./_components/ui/LinkAction";
import Button from "./_components/ui/Button";
import "./globals.css";

// Three voices and no more. Grandstander is the rounded, slightly wobbling
// display face — headings, the wordmark, every button. PT Sans is the
// humanist sans that carries UI and supporting copy. Lora speaks the story
// itself, and never leaves the book.
const grandstander = Grandstander({
  variable: "--font-grandstander",
  subsets: ["latin"],
});

const ptSans = PT_Sans({
  variable: "--font-pt-sans",
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const lora = Lora({
  variable: "--font-lora",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StoryForge — Story Games for Kids",
  description:
    "Answer a few questions, then choose what happens next. The story is written one scene at a time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${grandstander.variable} ${ptSans.variable} ${lora.variable} h-full antialiased`}
    >
      {/* Browser extensions (password managers, form fillers) inject
          attributes onto <body> before React hydrates, which trips a
          hydration mismatch. suppressHydrationWarning silences that one
          element only — nested content is still checked normally. */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {/* The header scrolls away with the page. Nothing is fixed or sticky
            in this system except the reader's own page-turn bar. */}
        <header className="border-b border-paper-3">
          <div className="mx-auto flex w-full max-w-(--content-width) flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-8">
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-display text-terracotta-3 transition-colors duration-200 ease-out-soft hover:text-terracotta-4"
            >
              StoryForge
            </Link>
            <nav className="flex items-center gap-6 sm:gap-8">
              <LinkAction href="/#adventures" className="hidden sm:inline-block">
                Adventures
              </LinkAction>
              <LinkAction href="/stories">My Stories</LinkAction>
              <Button as={Link} href="/#adventures" size="sm">
                Start a story
              </Button>
            </nav>
          </div>
        </header>

        <div className="flex flex-1 flex-col">{children}</div>

        <footer className="mx-auto flex w-full max-w-(--content-width) flex-col items-center gap-3 px-6 pt-12 pb-8 sm:px-8">
          <span className="font-display text-md font-bold tracking-display text-terracotta-3">
            StoryForge
          </span>
          <p className="text-center text-xs leading-snug text-ink-3">
            Stories are kept in this browser, on this device only.
          </p>
        </footer>
      </body>
    </html>
  );
}
