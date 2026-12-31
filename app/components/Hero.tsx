import { Search } from "lucide-react";
import Form from "next/form";
import Image from "next/image";
import mountains from "@/public/images/hero-mountains.jpg";

export default function Hero() {
  return (
    <section className="relative isolate flex h-128.5 shrink-0 flex-col items-center overflow-hidden px-4 pt-40.75 font-sans text-white">
      <Image
        src={mountains}
        alt=""
        fill
        sizes="100vw"
        placeholder="blur"
        preload
        className="-z-10 object-cover object-[50%_63%]"
      />
      {/* Darkens the edges of the photo */}
      <div className="absolute inset-0 -z-10 shadow-[inset_0_0_46px_8px_#00000080]" />

      <div className="flex w-full max-w-126 flex-col gap-4">
        <h1 className="text-center text-[2.5rem] leading-[1.22] font-bold">
          Find your next destination
        </h1>
        <Form
          action="/discover"
          role="search"
          className="flex items-center gap-2.5 rounded-full backdrop-blur-xs bg-white/70 hover:bg-white/80 p-4 shadow-[0_4px_4px_#00000040] focus-within:outline-2 focus-within:outline-primary"
        >
          <Search className="size-6 shrink-0 text-primary" />
          <input
            name="q"
            type="search"
            aria-label="Search trips"
            placeholder="Search a place, budget, experience..."
            required
            className="min-w-0 flex-1 text-button font-bold outline-none text-black placeholder:text-black/70 [&::-webkit-search-cancel-button]:cursor-pointer [&::-webkit-search-cancel-button]:brightness-0"
          />
        </Form>
      </div>
    </section>
  );
}
