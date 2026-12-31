import { Bookmark, MapPin, Moon, Star, Users } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

export interface Trip {
  id: string;
  title: string;
  destination: string;
  image: StaticImageData | string;
  rating: number | null;
  numPeople: number;
  nights: number;
  costPerPerson: number;
}

function formatCost(amount: number) {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export default function TripCard({ trip }: { trip: Trip }) {
  return (
    <article className="group relative w-75 overflow-hidden rounded-lg bg-white font-sans text-small text-black shadow-[0_4px_8px_#00000040] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-primary">
      <div className="relative aspect-3/2 overflow-hidden">
        <Image
          src={trip.image}
          alt=""
          fill
          sizes="300px"
          className="object-cover duration-300 motion-safe:transition-transform motion-safe:group-hover:scale-105"
        />
        {trip.rating !== null && (
          <p className="absolute top-4 left-4 flex items-center gap-1 rounded-full bg-white px-2 py-0.5">
            <Star role="img" aria-label="Rating" className="size-4 fill-current text-primary" />
            {trip.rating.toFixed(1)}
          </p>
        )}
        {/* TODO: save the trip to one of the user's boards. z-10 keeps it above the card's link. */}
        <button
          type="button"
          aria-label={`Save ${trip.title}`}
          className="absolute top-4 right-4 z-10 cursor-pointer text-white"
        >
          <Bookmark className="size-6 drop-shadow-[0_4px_4px_#00000080]" />
        </button>
      </div>

      <div className="flex flex-col gap-2.5 p-2">
        <h3 className="truncate text-title leading-6 font-bold text-black">
          {/* The ::after covers the card, so clicking anywhere on it opens the trip. */}
          <Link href={`/trips/${trip.id}`} className="outline-none after:absolute after:inset-0">
            {trip.title}
          </Link>
        </h3>

        <div className="flex items-center gap-2">
          <p className="flex min-w-0 items-center gap-1">
            <MapPin role="img" aria-label="Destination" className="size-4 shrink-0" />
            <span className="truncate">{trip.destination}</span>
          </p>
          <p className="flex items-center gap-1">
            <Users role="img" aria-label="People" className="size-4 shrink-0" />
            {trip.numPeople}
          </p>
          <p className="flex items-center gap-1">
            <Moon role="img" aria-label="Nights" className="size-4 shrink-0" />
            {trip.nights}
          </p>
        </div>

        <div className="flex items-end justify-between">
          <p>
            <span className="text-title leading-6 font-bold">{formatCost(trip.costPerPerson)}</span> /person
          </p>
          <p>
            <span className="font-bold">{formatCost(trip.costPerPerson / (trip.nights + 1))}</span> /day
          </p>
        </div>
      </div>
    </article>
  );
}
