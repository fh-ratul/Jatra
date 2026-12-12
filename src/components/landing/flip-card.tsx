"use client";

import { useState } from "react";

type Props = { label: string; front: React.ReactNode; back: React.ReactNode };

/** A photo that turns over to show notes: on hover with a mouse, on tap or Enter everywhere (iOS never focuses on tap). */
export function FlipCard({ label, front, back }: Props) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      className="rl-flip"
      data-flipped={flipped}
      aria-pressed={flipped}
      aria-label={label}
      onClick={() => setFlipped((f) => !f)}
    >
      <span className="rl-flip-inner">
        <span className="rl-face">{front}</span>
        <span className="rl-face rl-back">{back}</span>
      </span>
    </button>
  );
}
