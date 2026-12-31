"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { MapFace, Whereabouts } from "@/lib/world/map";
import css from "./paper-map.module.css";

/** In the engine's district order: name, and where it sits on the 400 × 400 sheet. */
const PLACES = [
  { name: "Tapri", x: 100, y: 150, label: 92 },
  { name: "Market", x: 200, y: 150, label: 84 },
  { name: "Old Town", x: 300, y: 150, label: 84 },
  { name: "Hill Side", x: 0, y: 150, label: 84 },
  { name: "Sea Side", x: 100, y: 250, label: 22 },
  { name: "Park", x: 100, y: 50, label: 95 },
];
const INK = "#3a1f33", PAPER = "#f6e6c8", WATER = "#9ccbc6";
/** A few pen strokes of water: x, y. */
const WAVES = [[38, 62], [70, 104], [24, 124], [248, 40], [300, 84], [352, 58], [372, 116], [262, 112], [44, 292], [76, 334], [28, 362], [250, 300], [312, 340], [366, 296], [284, 378], [150, 24], [196, 380], [90, 20]];

/** The whole drawing, once. Each fold of the paper shows its own part of it. */
function Sheet({ id, faces, font }: { id: string; faces: MapFace[]; font: string }) {
  return (
    <svg className="absolute size-0" aria-hidden>
      <symbol id={id} viewBox="0 0 400 400" overflow="visible">
        <rect width="400" height="400" fill={WATER} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {WAVES.map(([x, y]) => (
            <path key={`${x} ${y}`} d={`M${x} ${y}q3.5 -4 7 0t7 0t7 0`} stroke="#5f9fa0" strokeWidth="1.4" />
          ))}
          {/* Land first for every district, so no district's edge cuts across its neighbour. */}
          {faces.map((face, i) => (
            <g key={i} transform={`translate(${PLACES[i].x} ${PLACES[i].y})`}>
              <rect x="-0.3" y="-0.3" width="100.6" height="100.6" fill={PAPER} />
            </g>
          ))}
          {faces.map((face, i) => (
            <g key={i} transform={`translate(${PLACES[i].x} ${PLACES[i].y})`}>
              <path d={face.beach} fill="#ecd29a" />
              <path d={face.sea} fill={WATER} stroke={WATER} strokeWidth="0.7" />
            </g>
          ))}
          {faces.map((face, i) => (
            <g key={i} transform={`translate(${PLACES[i].x} ${PLACES[i].y})`}>
              {face.trees.map(([x, y, r], n) => (
                <circle key={n} cx={x} cy={y} r={r} fill="#a9bf7c" />
              ))}
              {face.hill.split("|").map((d, n) => (
                <path key={n} d={d} fill={["#d9c096", "#c9a87c"][n]} stroke={["#d9c096", "#c9a87c"][n]} strokeWidth="0.7" />
              ))}
              <path d={face.coast} stroke={INK} strokeWidth="1.3" strokeDasharray="9 1.8" />
              <path d={face.paths} stroke="#dcc39c" strokeWidth="3.4" />
              <path d={face.road} stroke={INK} strokeWidth="8.6" strokeLinecap="butt" />
              <path d={face.road} stroke="#a9adb3" strokeWidth="7" strokeLinecap="butt" />
              <path d={face.water} stroke="#5f9fa0" strokeWidth="4.4" />
              <path d={face.water} stroke={WATER} strokeWidth="3" />
              <path d={face.blocks} fill="#e2a07c" stroke={INK} strokeWidth="0.9" strokeDasharray="6 1.4" />
            </g>
          ))}
        </g>
        {PLACES.map(({ name, x, y, label }) => (
          <text key={name} x={x + 50} y={y + label} textAnchor="middle" fontSize="12.5" fontFamily={font} fill={INK} stroke={PAPER} strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke">
            {name}
          </text>
        ))}
      </symbol>
    </svg>
  );
}

/** One of the sixteen panels: printed on the front, bare on the back. */
function Cell({ sheet, column, row, hinge, children }: { sheet: string; column: number; row: number; hinge: string; children?: ReactNode }) {
  return (
    <div className={`${css.cell} ${hinge}`}>
      <div className={css.back} />
      <div className={css.paper} style={{ "--shade": ((column + row) % 2) * 0.12 + (column % 2) * 0.04 } as React.CSSProperties}>
        <svg viewBox={`${column * 100 - 0.7} ${row * 100 - 0.7} 101.4 101.4`} aria-hidden>
          <use href={`#${sheet}`} width="400" height="400" />
        </svg>
      </div>
      <div className={css.marker} data-marker={`${column},${row}`}>
        <svg viewBox="-13 -13 26 26" aria-hidden>
          <circle className={css.pulse} r="10" fill="none" stroke="#c8453c" strokeWidth="2" />
          <path d="M0 -10 L7 7 L0 3.5 L-7 7 Z" fill="#c8453c" stroke="#fff6e4" strokeWidth="5" strokeLinejoin="round" />
          <path d="M0 -10 L7 7 L0 3.5 L-7 7 Z" fill="#c8453c" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      </div>
      {children}
    </div>
  );
}

/** Four panels hinged side by side, on a row that is itself hinged to its neighbours. */
function Row({ sheet, row, hinge, children }: { sheet: string; row: number; hinge: string; children?: ReactNode }) {
  return (
    <div className={`${css.row} ${hinge}`}>
      <Cell sheet={sheet} column={1} row={row} hinge={css.middle}>
        <Cell sheet={sheet} column={0} row={row} hinge={css.left} />
        <Cell sheet={sheet} column={2} row={row} hinge={css.right}>
          <Cell sheet={sheet} column={3} row={row} hinge={css.right} />
        </Cell>
      </Cell>
      {children}
    </div>
  );
}

/** A square paper map that unfolds from its button, with a live "you are here". */
export default function PaperMap({ faces, locate, font, open, onToggle }: { faces: MapFace[]; locate: () => Whereabouts | undefined; font: string; open: boolean; onToggle: (open: boolean) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState(0);
  const sheet = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyM") onToggle(!open);
      else if (e.key === "Escape" && open) onToggle(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onToggle]);

  // The marker moves every frame, so it is set directly rather than through React.
  useEffect(() => {
    if (!open) return;
    const markers = [...stage.current!.querySelectorAll<HTMLElement>("[data-marker]")];
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const at = locate();
      if (!at) return;
      setPlace(at.face);
      const x = PLACES[at.face].x + at.x, y = PLACES[at.face].y + at.y;
      const column = Math.min(3, Math.floor(x / 100)), row = Math.min(3, Math.floor(y / 100));
      const cell = `${column},${row}`;
      for (const marker of markers) {
        const here = marker.dataset.marker === cell;
        marker.toggleAttribute("data-here", here);
        if (!here) continue;
        marker.style.left = `${x - column * 100}%`;
        marker.style.top = `${y - row * 100}%`;
        marker.style.transform = `translateZ(2px) rotate(${at.turn}deg)`;
      }
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [open, locate]);

  return (
    <div className="pointer-events-none absolute inset-0 [--button-y:98px] sm:[--button-y:46px]">
      <Sheet id={sheet} faces={faces} font={font} />
      <div ref={stage} className={`${css.stage} ${open ? css.open : ""}`} onClick={() => onToggle(false)}>
        <div className={css.flight}>
          <div className={css.tumble}>
            <Row sheet={sheet} row={1} hinge={css.middle}>
              <Row sheet={sheet} row={0} hinge={css.up} />
              <Row sheet={sheet} row={2} hinge={css.down}>
                <Row sheet={sheet} row={3} hinge={css.down} />
              </Row>
            </Row>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={(e) => {
          onToggle(!open);
          // Hand the keys back to walking after a click, but not when tabbing.
          if (e.detail > 0) e.currentTarget.blur();
        }}
        className="pointer-events-auto absolute top-[76px] right-4 flex items-center gap-2 rounded-full border-[3px] border-[#3a1f33] bg-[#fbe6c6] px-4 py-1.5 font-semibold hover:bg-[#fff2dc] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#8e2f3b] sm:top-6"
      >
        {open ? "Close" : "Map"}
        <kbd className="rounded-md border-2 border-[#3a1f33] bg-[#f2b632] px-1.5 font-sans text-sm pointer-coarse:hidden">M</kbd>
      </button>
      <p className="sr-only" role="status">
        {open ? `Map open. You are at: ${PLACES[place].name}.` : ""}
      </p>
    </div>
  );
}
