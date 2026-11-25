import Image from "next/image";
import { ViewTransition } from "react";
import { coverFor } from "@/lib/covers";
import { cn } from "@/lib/utils";

/**
 * A trip's cover photo. The same view-transition name on the dashboard card and the trip
 * banner makes the photo morph between them when you open a trip.
 */
export function TripCover({
  tripId,
  destination,
  sizes,
  priority = false,
  className,
}: {
  tripId: string;
  destination: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const cover = coverFor(destination);
  return (
    <ViewTransition name={`trip-cover-${tripId}`} share="cover-morph" default="none">
      <div className={cn("relative overflow-hidden bg-raised", className)}>
        <Image src={cover.src} alt={cover.alt} fill sizes={sizes} priority={priority} placeholder="blur" className="object-cover" />
      </div>
    </ViewTransition>
  );
}
