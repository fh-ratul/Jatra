import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Person } from "@/lib/view-types";

// Muted, earthy tints per person so avatars are distinguishable without being loud.
const tints = [
  "bg-[#d5e6da] text-[#1d553c]",
  "bg-[#ffe1c2] text-[#8a3f05]",
  "bg-[#ecd8cf] text-[#7d3420]",
  "bg-[#d9e1e8] text-[#334862]",
];

function tintFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return tints[hash % tints.length];
}

const textSize = { sm: "text-[10px]", default: "text-xs", lg: "text-sm" } as const;

export function PersonAvatar({ person, size = "default" }: { person: Person; size?: "sm" | "default" | "lg" }) {
  return (
    <Avatar size={size} title={person.name}>
      <AvatarFallback className={cn("font-medium", textSize[size], tintFor(person.id))}>{initials(person.name)}</AvatarFallback>
    </Avatar>
  );
}

export function PeopleStack({ people, max = 4, size = "sm" }: { people: Person[]; max?: number; size?: "sm" | "default" }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <AvatarGroup className={size === "sm" ? "-space-x-1" : "-space-x-1.5"}>
      {shown.map((p) => (
        <PersonAvatar key={p.id} person={p} size={size} />
      ))}
      {rest > 0 ? <AvatarGroupCount className="text-[10px]">+{rest}</AvatarGroupCount> : null}
    </AvatarGroup>
  );
}
