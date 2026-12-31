"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import TripCard, { type Trip } from "./TripCard";

const arrowStyles =
  "absolute top-1/2 z-20 flex size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white text-black shadow-[0_2px_8px_#00000040] hover:bg-neutral-light focus-visible:outline-2 focus-visible:outline-primary";

export default function TripRow({ title, trips }: { title: string; trips: Trip[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Shows each arrow only when there are more cards in that direction.
  function updateArrows() {
    const list = listRef.current;
    if (!list) return;
    setCanScrollLeft(list.scrollLeft > 1);
    setCanScrollRight(list.scrollLeft + list.clientWidth < list.scrollWidth - 1);
  }

  // Runs on load, and again whenever the row changes width.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(updateArrows);
    observer.observe(list);
    return () => observer.disconnect();
  }, [trips.length]);

  // Moves by the number of cards that fully fit, so none get skipped.
  function scrollCards(direction: 1 | -1) {
    const list = listRef.current;
    if (!list) return;
    const [first, second] = list.querySelectorAll("li");
    if (!second) return;
    const step = second.offsetLeft - first.offsetLeft;
    const gap = step - first.offsetWidth;
    const visibleCards = Math.max(1, Math.floor((list.clientWidth + gap) / step));
    list.scrollBy({ left: direction * visibleCards * step });
  }

  if (trips.length === 0) return null;

  return (
    // 309.5 (1238px) fits exactly four cards: 4 × 300px, 3 × 10px gaps and 8px of padding.
    <section className="w-full max-w-309.5">
      <h2 className="max-w-250 px-1 py-2 font-sans text-[2rem] leading-5 font-bold text-black">{title}</h2>
      <div className="relative">
        {/* The padding leaves room for the card shadows, which scrolling would cut off. */}
        <ul
          ref={listRef}
          onScroll={updateArrows}
          className="flex snap-x snap-mandatory scroll-px-1 gap-2.5 overflow-x-auto px-1 pt-1 pb-3 scrollbar-none motion-safe:scroll-smooth"
        >
          {trips.map((trip) => (
            <li key={trip.id} className="shrink-0 snap-start">
              <TripCard trip={trip} />
            </li>
          ))}
        </ul>
        {canScrollLeft && (
          <button
            type="button"
            aria-label={`Previous trips in ${title}`}
            onClick={() => scrollCards(-1)}
            className={`${arrowStyles} left-0 -translate-x-1/2`}
          >
            <ArrowLeft className="size-5" />
          </button>
        )}
        {canScrollRight && (
          <button
            type="button"
            aria-label={`More trips in ${title}`}
            onClick={() => scrollCards(1)}
            className={`${arrowStyles} right-0 translate-x-1/2`}
          >
            <ArrowRight className="size-5" />
          </button>
        )}
      </div>
    </section>
  );
}
