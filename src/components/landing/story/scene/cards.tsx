"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { story } from "@/content/site";
import { cn } from "@/lib/utils";
import { useClock } from "./clock";
import { friendColours } from "./world/nature";

const { scene } = story;

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "w-60 rounded-xl bg-card p-3.5 text-[13px] leading-snug text-foreground shadow-[0_12px_32px_-14px_rgb(31_27_22/0.45)] ring-1 ring-black/5",
        className,
      )}
    >
      {children}
    </div>
  );
}

const Tag = ({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "warning" | "accent" }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
      tone === "warning" && "bg-warning/25 text-foreground",
      tone === "accent" && "bg-accent/12 text-accent",
      tone === "muted" && "bg-muted text-muted-foreground",
    )}
  >
    {children}
  </span>
);

function TripCard() {
  return (
    <Card>
      <p className="font-medium">{scene.trip.name}</p>
      <p className="text-muted-foreground">{scene.trip.meta}</p>
      <div className="mt-3 flex -space-x-1.5">
        {scene.trip.people.map((p, i) => (
          <span
            key={p}
            className="grid size-7 place-items-center rounded-full text-[11px] font-medium ring-2 ring-card"
            style={{ backgroundColor: friendColours[i].shirt, color: i === 1 || i === 3 ? "#1f1b16" : "#fff" }}
          >
            {p}
          </span>
        ))}
      </div>
      <p className="mt-3 border-t border-border pt-2.5 text-muted-foreground">{scene.trip.note}</p>
    </Card>
  );
}

function ItineraryCard() {
  return (
    <Card>
      <p className="mb-2.5 font-medium">{scene.day}</p>
      <ol className="relative space-y-2">
        <span aria-hidden className="absolute top-2 bottom-2 left-[3px] border-l border-dotted border-accent/50" />
        {scene.stops.map((stop, i) => (
          <li key={stop.title} className="relative flex items-center gap-3 pl-0">
            <span className={cn("relative size-[7px] shrink-0 rounded-full", i === 1 ? "bg-accent" : "bg-card ring-1 ring-accent/60")} />
            <span className="w-10 font-mono text-[11px] text-muted-foreground tabular-nums">{stop.time}</span>
            <span className={cn(i === 1 && "font-medium")}>{stop.title}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function ReplanCard() {
  return (
    <Card>
      <Tag tone="warning">{scene.affected.tag}</Tag>
      <p className="mt-1.5 text-muted-foreground line-through decoration-foreground/30">{scene.affected.title}</p>
      <div className="mt-3 border-t border-border pt-2.5">
        <Tag tone="accent">{scene.suggested.tag}</Tag>
        <p className="mt-1.5 font-medium">{scene.suggested.title}</p>
      </div>
    </Card>
  );
}

function VoteCard() {
  const { approve, reject } = scene.vote;
  const total = approve + reject;
  return (
    <Card>
      <p className="font-medium">{scene.vote.title}</p>
      <div className="mt-2.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-accent" style={{ width: `${(approve / total) * 100}%` }} />
        <span className="flex-1 bg-foreground/15" />
      </div>
      <p className="mt-1.5 flex justify-between text-[12px] text-muted-foreground">
        <span>{approve} approve</span>
        <span>{reject} reject</span>
      </p>
      <p className="mt-2.5 border-t border-border pt-2.5 text-accent">{scene.vote.note}</p>
    </Card>
  );
}

function SettleCard() {
  return (
    <Card>
      <ul className="space-y-1">
        {scene.expenses.map((e) => (
          <li key={e.label} className="flex justify-between">
            <span className="text-muted-foreground">{e.label}</span>
            <span className="tabular-nums">{e.amount}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2.5 border-t border-border pt-2.5">
        <Tag tone="accent">{scene.settle.tag}</Tag>
        <ul className="mt-1.5 space-y-1">
          {scene.settle.lines.map((l) => (
            <li key={l.from} className="flex justify-between">
              <span>
                {l.from} <span className="text-muted-foreground">→</span> {l.to}
              </span>
              <span className="font-medium tabular-nums">{l.amount}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function PriceCard() {
  return (
    <Card>
      <Tag>{scene.fairPrice.tag}</Tag>
      <p className="mt-2 font-display text-[34px] leading-none">{scene.fairPrice.value}</p>
      <div className="relative mt-3 h-1.5 rounded-full bg-foreground/10">
        <span className="absolute inset-y-0 left-[22%] right-[30%] rounded-full bg-accent/35" />
        <span className="absolute top-1/2 left-[62%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-card" />
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground">{scene.fairPrice.note}</p>
      <p className="mt-2.5 border-t border-border pt-2.5">{scene.fairPrice.also}</p>
    </Card>
  );
}

const cards = [TripCard, ItineraryCard, ReplanCard, VoteCard, SettleCard, PriceCard];

/**
 * Product cards pinned to places in the world, one per chapter. They are plain DOM over the canvas
 * (crisp text at any size); CardProjector moves them every frame without re-rendering React.
 */
export function SceneCards({ refs }: { refs: RefObject<(HTMLDivElement | null)[]> }) {
  return (
    <div aria-hidden="true" data-scene-cards className="pointer-events-none absolute inset-0 overflow-hidden">
      {cards.map((CardBody, i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="absolute top-0 left-0 invisible opacity-0 will-change-transform"
        >
          <div className="origin-top-left scale-[0.78] md:origin-bottom md:scale-100">
            <CardBody />
          </div>
          <span className="mx-auto hidden h-4 w-px bg-foreground/35 md:block" />
          <span className="mx-auto -mt-px hidden size-2 rounded-full bg-card ring-2 ring-foreground/45 md:block" />
        </div>
      ))}
    </div>
  );
}

const v = new THREE.Vector3();
/** Room kept clear at the top (the floating navbar) and on the right (the chapter rail). */
const TOP = 84;
const RIGHT = 64;
const EDGE = 12;

/**
 * Projects each card's anchor to the screen and fades the card in while its chapter holds. On
 * phones the frame is too narrow to pin a card beside its subject, so it docks under the navbar.
 */
export function CardProjector({ refs, anchors }: { refs: RefObject<(HTMLDivElement | null)[]>; anchors: THREE.Vector3[] }) {
  const clock = useClock();
  const boxes = useRef<{ w: number; h: number }[]>([]);
  useFrame(({ camera, size }) => {
    anchors.forEach((anchor, i) => {
      const el = refs.current[i];
      if (!el) return;
      const near = 1 - Math.min(1, Math.abs(clock.t - i) * 3.2);
      const shown = near * near * (3 - 2 * near);
      v.copy(anchor).project(camera);
      if (shown <= 0.001 || v.z > 1) {
        if (el.style.visibility !== "hidden") {
          el.style.visibility = "hidden";
          el.style.opacity = "0";
        }
        return;
      }
      el.style.visibility = "visible";
      el.style.opacity = shown.toFixed(3);
      const lift = ((1 - shown) * 10).toFixed(1);
      if (size.width < 768) {
        el.style.transform = `translate3d(${EDGE + 4}px, ${76 + Number(lift)}px, 0)`;
        return;
      }
      // Measured once (reading layout every frame would force reflows).
      const box = (boxes.current[i] ??= { w: el.offsetWidth, h: el.offsetHeight });
      const half = box.w / 2;
      const x = THREE.MathUtils.clamp((v.x * 0.5 + 0.5) * size.width, half + EDGE, size.width - RIGHT - half);
      // The card plus its stem and dot must fit under the navbar.
      const y = Math.max((-v.y * 0.5 + 0.5) * size.height, TOP + box.h);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + Number(lift)).toFixed(1)}px, 0) translate(-50%, calc(-100% + 4px))`;
    });
  });
  return null;
}
