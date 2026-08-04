import type { Metadata } from "next";
import { Baloo_2, Lora, Nunito } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

// The book's voice: a warm humanist serif for prose set on paper. It speaks
// only inside the storybook — Baloo 2 and Nunito still carry the app itself.
const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StoryForge — Story Games for Kids",
  description:
    "Answer fun questions and become the hero of your very own story!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${baloo.variable} ${nunito.variable} ${lora.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <nav className="sf-drop-in sticky top-0 z-40 border-b border-indigo-100 bg-white/80 backdrop-blur">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-3">
            <Link href="/" className="group flex items-center gap-2">
              <Image
                src="/illustrations/mascot.svg"
                alt="Sparkle the dragon"
                width={36}
                height={36}
                className="sf-hover-wiggle origin-bottom transition-transform duration-300 group-hover:scale-110"
              />
              <span className="font-display text-2xl font-bold text-indigo-900">
                StoryForge
              </span>
            </Link>
            <div className="flex items-center gap-4">
              <Link
                href="/#adventures"
                className="hidden font-semibold text-indigo-800 transition-colors hover:text-indigo-600 sm:block"
              >
                Adventures
              </Link>
              <Link
                href="/stories"
                className="hidden font-semibold text-indigo-800 transition-colors hover:text-indigo-600 sm:block"
              >
                My Stories
              </Link>
              <Link
                href="/play/magical-kingdom"
                className="rounded-full bg-amber-400 px-5 py-2 font-bold text-indigo-950 shadow-sm transition-[transform,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-amber-300 hover:shadow-md active:translate-y-0 active:scale-95"
              >
                Start a story
              </Link>
            </div>
          </div>
        </nav>
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="bg-indigo-950 px-6 py-8 text-center text-sm text-indigo-200">
          <p className="font-display text-lg text-white">
            StoryForge{" "}
            <span className="sf-float inline-block">📖</span> Made for young
            storytellers
          </p>
         
        </footer>
      </body>
    </html>
  );
}
