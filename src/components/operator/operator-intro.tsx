import { RailDot } from "@/components/itinerary/rail";

const steps = [
  { title: "Register your business", body: "Your name, what you offer and a mobile number travellers can reach" },
  { title: "An admin approves it", body: "We check every business so groups only see real operators" },
  { title: "Add your listings", body: "Buses with seats and departure times, rooms by the night, or trips at a place" },
  { title: "Groups book together", body: "Friends planning a trip on Jatra find you and book for the whole group" },
];

/** What being an operator on Jatra means, as a route of steps. */
export function OperatorIntro() {
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="text-lg font-bold tracking-[-0.025em]">How it works</h2>
      <ol className="mt-5">
        {steps.map((step, i) => (
          <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
            {i < steps.length - 1 ? (
              <span aria-hidden="true" className="absolute top-4 bottom-0 left-[4px] border-l-2 border-dotted border-foreground/25" />
            ) : null}
            <RailDot status="PLANNED" className="mt-1.5" />
            <div className="space-y-1">
              <p className="font-medium">{step.title}</p>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
