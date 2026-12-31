"use client";

import { type Ref, useImperativeHandle, useRef, useState } from "react";
import type { Spoken } from "@/lib/world/start";
import { Paper } from "./ink";
import css from "./remark.module.css";

export type RemarkPlacer = (remark: Readonly<Spoken>) => void;

/** Half the widest bubble, plus a margin. */
const REACH = 136;

/** Something said in passing, over the head of whoever said it. Like the other bubble, the engine moves it. */
export default function Remark({ place, hidden }: { place: Ref<RemarkPlacer>; hidden: boolean }) {
  const area = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const current = useRef<string | null>(null);
  const [text, setText] = useState("");

  useImperativeHandle(place, () => (remark) => {
    if (!spot.current || !area.current) return;
    if (remark.text !== current.current) {
      current.current = remark.text;
      // The words stay in place while the bubble shrinks away.
      if (remark.text) setText(remark.text);
      spot.current.toggleAttribute("data-shown", remark.text !== null);
    }
    if (!remark.text) return;
    const x = Math.max(REACH, Math.min(area.current.clientWidth - REACH, remark.x));
    spot.current.style.transform = `translate(${x.toFixed(1)}px, ${remark.y.toFixed(1)}px)`;
  }, []);

  return (
    <div ref={area} className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 ${hidden ? "opacity-0" : ""}`}>
      <div ref={spot} className={css.spot}>
        <p className={css.said} role="status">
          <Paper key={text} seed={(text.length % 7) + 1} tail={11} />
          {text}
        </p>
      </div>
    </div>
  );
}
