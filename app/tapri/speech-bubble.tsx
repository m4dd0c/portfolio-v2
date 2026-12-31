"use client";

import { type Ref, useImperativeHandle, useRef } from "react";
import type { Bubble } from "@/lib/world/start";
import { Key, Paper } from "./ink";
import css from "./ink.module.css";

export type Placer = (bubble: Readonly<Bubble>) => void;

/** The bubble over whoever is close enough to talk to. The engine moves it every frame, so React stays out of it. */
export default function SpeechBubble({ place, hidden, onTalk }: { place: Ref<Placer>; hidden: boolean; onTalk: () => void }) {
  const spot = useRef<HTMLDivElement>(null);

  useImperativeHandle(place, () => ({ id, x, y }) => {
    if (!spot.current) return;
    const state = id ? "near" : "hidden";
    if (spot.current.dataset.state !== state) spot.current.dataset.state = state;
    // When they step away it stays where it was, and pops there.
    if (id) spot.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }, []);

  // The same as pressing E or the button at the bottom, so assistive tech is only told once.
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 ${hidden ? "opacity-0" : ""}`} aria-hidden inert={hidden}>
      <div ref={spot} className={css.head} data-state="hidden">
        <button type="button" tabIndex={-1} className={css.bubble} onClick={(e) => { e.currentTarget.blur(); onTalk(); }}>
          <Paper seed={3} radius={19} tail={13} />
          <span className={css.dots}><i /><i /><i /></span>
          <Key>E</Key>
        </button>
      </div>
    </div>
  );
}
