import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { CreateTripDialog } from "@/components/trips/create-trip-dialog";
import { photos, type Cover } from "@/lib/covers";

const places: { photo: Cover; destination: string; name: string; line: string }[] = [
  { photo: photos.sajekSunset, destination: "Sajek", name: "Sajek Escape", line: "Clouds below the helipad" },
  { photo: photos.jaintapur, destination: "Jaintapur", name: "Lily Lakes Weekend", line: "Red lilies and Lalakhal's green water" },
  { photo: photos.srimangal, destination: "Srimangal", name: "Tea Trail", line: "Tea estates and Lawachara forest" },
  { photo: photos.coxsBoat, destination: "Cox's Bazar", name: "Beach Days", line: "The long beach and a group dinner" },
  { photo: photos.sylhetTea, destination: "Sylhet", name: "Sylhet Getaway", line: "Rolling tea gardens, an easy first trip" },
];

/** "Where to next": five places from the landing, each one opens a new trip already filled in. */
export function PlaceIdeas() {
  return (
    <section aria-labelledby="places-heading" className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="eyebrow">Ideas for the group</p>
          <h2 id="places-heading" className="font-display text-[32px] leading-none sm:text-[40px]">
            Where to next?
          </h2>
        </div>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {places.map((place, i) => (
          <li key={place.destination} className="w-[62vw] shrink-0 snap-start sm:w-auto" style={{ "--i": i } as React.CSSProperties}>
            <CreateTripDialog
              initial={{ name: place.name, destination: place.destination }}
              trigger={{
                render: (
                  <button
                    type="button"
                    aria-label={`Plan a trip to ${place.destination}`}
                    className="group animate-enter relative isolate block aspect-[3/4] w-full overflow-hidden rounded-3xl text-left text-white outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  />
                ),
                children: (
                  <>
                    <Image
                      src={place.photo.src}
                      alt=""
                      fill
                      placeholder="blur"
                      sizes="(min-width: 1024px) 220px, (min-width: 640px) 33vw, 62vw"
                      className="-z-10 object-cover transition-[scale] duration-700 ease-(--ease-out-soft) group-hover:scale-[1.06]"
                    />
                    <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0f2621]/85 via-[#0f2621]/15 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
                      <span className="font-display text-[26px] leading-none">{place.destination}</span>
                      <span className="text-sm text-white/80">{place.line}</span>
                      <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur-md transition-colors group-hover:bg-route group-hover:text-ink">
                        Plan a trip <ArrowUpRight className="size-3.5" />
                      </span>
                    </span>
                  </>
                ),
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
