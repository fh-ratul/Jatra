import Image from "next/image";
import { Logo } from "@/components/shared/logo";
import { photos } from "@/lib/covers";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="animate-enter w-full max-w-sm">{children}</div>
        </div>
      </div>

      <aside className="relative isolate hidden overflow-hidden lg:m-3 lg:flex lg:flex-col lg:justify-end lg:rounded-[28px]">
        <Image
          src={photos.jaintapur.src}
          alt={photos.jaintapur.alt}
          fill
          priority
          placeholder="blur"
          sizes="55vw"
          className="-z-10 object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0f2621]/85 via-[#0f2621]/15 to-black/0" />
        <figure className="max-w-xl space-y-5 p-12 text-white">
          <p className="eyebrow flex items-center gap-2 text-white/80">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-route" />
            Day 2 · Boats suspended
          </p>
          <blockquote className="font-display text-[36px] leading-[1.04]">
            “The boats stopped at Jaflong. By breakfast we had a new plan for Ratargul, and all four of us had voted.”
          </blockquote>
          <figcaption className="text-sm text-white/75">Jaintapur, Sylhet · how a trip with Jatra should feel</figcaption>
        </figure>
      </aside>
    </div>
  );
}
