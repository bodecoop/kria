import { sampleTrips } from "@/lib/sampleTrips";
import Hero from "./components/Hero";
import TripRow from "./components/TripRow";

export default function Home() {
  return (
    <main>
      <Hero />
      <div className="flex flex-col items-center gap-4 px-4 pt-8 pb-4">
          <TripRow title="Picked for you" trips={sampleTrips} />
          <TripRow title="People near you traveled to" trips={sampleTrips} />
          <TripRow title="Your friends liked" trips={sampleTrips} />
      </div>
    </main>
  );
}
