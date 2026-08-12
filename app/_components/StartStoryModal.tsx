"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { categories } from "../_lib/categories";
import BookCoverCard from "./ui/BookCoverCard";
import Button, { type ButtonSize, type ButtonVariant } from "./ui/Button";

type StartStoryModalProps = {
  /** The trigger button's label. */
  children: ReactNode;
  size?: ButtonSize;
  variant?: ButtonVariant;
  className?: string;
};

/**
 * The single on-ramp into a story. Every "Start" button on the site opens
 * this chooser instead of dropping the reader straight into one category —
 * the picking is theirs to do. A native <dialog> carries the focus trap and
 * the Esc key for free; the backdrop and a visible × close it too.
 */
export default function StartStoryModal({
  children,
  size,
  variant,
  className,
}: StartStoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  // A modal <dialog> fills only its own box; the backdrop is outside it, so a
  // click that lands on the dialog element itself came from the backdrop.
  const onDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) close();
  };

  return (
    <>
      <Button
        type="button"
        onClick={open}
        size={size}
        variant={variant}
        className={className}
      >
        {children}
      </Button>

      <dialog
        ref={dialogRef}
        onClick={onDialogClick}
        aria-labelledby={headingId}
        className="sf-modal m-auto w-[min(92vw,720px)] max-h-[85vh] overflow-y-auto rounded-lg border-0 bg-paper-1 p-6 shadow-photo sm:p-8"
      >
        <div className="relative">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute -top-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full font-display text-xl leading-none text-ink-3 transition-colors duration-200 ease-out-soft hover:bg-paper-2 hover:text-ink-1"
          >
            <span aria-hidden="true">×</span>
          </button>

          <div className="text-center">
            <h2
              id={headingId}
              className="font-display text-2xl leading-snug font-semibold tracking-display text-terracotta-3"
            >
              Choose Your Adventure
            </h2>
            <p className="mx-auto mt-2 max-w-(--measure-prose) text-sm leading-body text-ink-3">
              Pick where your story begins.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-8">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/play/${category.slug}`}
                onClick={close}
                className="group block w-[150px] text-left"
              >
                <BookCoverCard>
                  <Image
                    src={category.image}
                    alt={category.alt}
                    width={300}
                    height={380}
                    className="block h-[190px] w-full object-cover"
                  />
                </BookCoverCard>
                <h3 className="mt-4 font-display text-xl leading-snug font-semibold tracking-display text-terracotta-3">
                  {category.title}
                </h3>
                <p className="mt-2 text-xs leading-snug text-ink-3">
                  {category.tagline}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
