import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { initials } from "@/lib/format";
import type { Person } from "@/lib/view-types";

// Stable, muted tint per person so avatars are distinguishable without being loud.
const tints = [
  "bg-[oklch(0.9_0.05_160)] text-[oklch(0.35_0.07_160)]",
  "bg-[oklch(0.92_0.06_80)] text-[oklch(0.42_0.09_60)]",
  "bg-[oklch(0.9_0.05_35)] text-[oklch(0.42_0.11_35)]",
  "bg-[oklch(0.9_0.04_250)] text-[oklch(0.4_0.08_250)]",
];

function tintFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return tints[hash % tints.length];
}

export function PersonAvatar({ person, size = "default" }: { person: Person; size?: "sm" | "default" | "lg" }) {
  return (
    <Avatar size={size} title={person.name}>
      <AvatarFallback className={tintFor(person.id)}>{initials(person.name)}</AvatarFallback>
    </Avatar>
  );
}

export function PeopleStack({ people, max = 4 }: { people: Person[]; max?: number }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <AvatarGroup>
      {shown.map((p) => (
        <PersonAvatar key={p.id} person={p} size="sm" />
      ))}
      {rest > 0 ? <AvatarGroupCount>+{rest}</AvatarGroupCount> : null}
    </AvatarGroup>
  );
}
