import type { Trip } from "@/app/components/TripCard";
import cedarPoint from "@/public/images/trips/cedar-point.jpg";
import joshuaTree from "@/public/images/trips/joshua-tree.jpg";
import munising from "@/public/images/trips/munising.jpg";
import zion from "@/public/images/trips/zion.jpg";

const trips: Trip[] = [
  {
    id: "sample-zion",
    title: "Zion and Bryce Hiking",
    destination: "Utah",
    image: zion,
    rating: 4.7,
    numPeople: 11,
    nights: 8,
    costPerPerson: 686
  },
  {
    id: "sample-munising",
    title: "Munising Backpacking",
    destination: "Munising, MI",
    image: munising,
    rating: 4.2,
    numPeople: 5,
    nights: 2,
    costPerPerson: 138
  },
  {
    id: "sample-joshua-tree",
    title: "Joshua Tree Hiking",
    destination: "Joshua Tree, CA",
    image: joshuaTree,
    rating: 4.3,
    numPeople: 15,
    nights: 3,
    costPerPerson: 290
  },
  {
    id: "sample-cedar-point",
    title: "Cedar Point",
    destination: "Sandusky, OH",
    image: cedarPoint,
    rating: 3.8,
    numPeople: 4,
    nights: 1,
    costPerPerson: 206
  },
];

// Placeholder trips until there are real posts in the database.
// Repeated so there are enough cards to scroll through.
export const sampleTrips: Trip[] = [
  ...trips,
  ...trips.map((trip) => ({ ...trip, id: `${trip.id}-2` })),
];
