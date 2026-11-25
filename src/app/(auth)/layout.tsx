import { Logo } from "@/components/shared/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-end lg:p-12">
        <svg aria-hidden="true" viewBox="0 0 400 400" className="absolute -top-10 -right-10 size-[34rem] opacity-25">
          <path
            d="M20 380 C 120 360, 90 250, 190 240 S 300 140, 380 30"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="0.1 14"
          />
          <circle cx="20" cy="380" r="9" fill="currentColor" />
          <circle cx="190" cy="240" r="6" fill="currentColor" />
          <circle cx="380" cy="30" r="9" fill="oklch(0.82 0.14 80)" />
        </svg>
        <blockquote className="relative max-w-md space-y-4">
          <p className="font-heading text-2xl leading-snug">
            “The boats stopped at Jaflong. By breakfast Jatra had moved us to Ratargul, and all four of us had
            voted.”
          </p>
          <footer className="text-sm opacity-80">How a trip with Jatra should feel</footer>
        </blockquote>
      </aside>
    </div>
  );
}
