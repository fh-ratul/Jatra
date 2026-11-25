import type { StaticImageData } from "next/image";
import coxsBazarBoat from "@/assets/photos/coxs-bazar-boat.webp";
import jaintapurLilies from "@/assets/photos/jaintapur-lilies.webp";
import sajekMist from "@/assets/photos/sajek-mist.webp";
import sajekSunset from "@/assets/photos/sajek-sunset.webp";
import srimangalRailway from "@/assets/photos/srimangal-railway.webp";
import sylhetTeaGarden from "@/assets/photos/sylhet-tea-garden.webp";

export type Cover = { src: StaticImageData; alt: string };

export const photos = {
  sajekMist: { src: sajekMist, alt: "Morning mist rolling over the green hills of Sajek Valley" },
  sylhetTea: { src: sylhetTeaGarden, alt: "Rows of tea bushes in a Sylhet tea garden" },
  coxsBoat: { src: coxsBazarBoat, alt: "A wooden fishing boat resting on the wet sand at Cox's Bazar" },
  sajekSunset: { src: sajekSunset, alt: "Sunset over the hills of Sajek Valley" },
  jaintapur: { src: jaintapurLilies, alt: "A small boat among red water lilies in Jaintapur, Sylhet" },
  srimangal: { src: srimangalRailway, alt: "A railway line cutting through the forest near Srimangal" },
} satisfies Record<string, Cover>;

const byPlace: [RegExp, Cover][] = [
  [/sylhet|srimangal|jaflong|ratargul|bisnakandi/i, photos.sylhetTea],
  [/cox|teknaf|saint martin|inani/i, photos.coxsBoat],
  [/sajek|rangamati|bandarban|khagrachari/i, photos.sajekSunset],
  [/jaintapur|lalakhal/i, photos.jaintapur],
];

/** Cover photo for a trip, picked from its destination. Trips have no uploaded images. */
export function coverFor(destination: string): Cover {
  return byPlace.find(([pattern]) => pattern.test(destination))?.[1] ?? photos.srimangal;
}
