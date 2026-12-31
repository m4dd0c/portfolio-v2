"use client";

import { type ComponentProps, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { DASHES, inkPath } from "@/lib/ink-line";
import css from "./ink.module.css";

/** Base coat, the light brushed over it, and the wash that pools at the bottom. */
const TONES = {
  cream: ["#fbedcb", "#fff8e6", "#f0d3a0"],
  leaf: ["#b9d08a", "#d6e4ad", "#94b56f"],
  sky: ["#a9d6d8", "#d0ebe6", "#7fbcc6"],
  sun: ["#f8cc5c", "#fde39a", "#eeac45"],
  brick: ["#a8424a", "#bd5a58", "#8e2f3b"],
};
export type Tone = keyof typeof TONES;

/** The painted shape behind something. It fits itself to its parent, which needs `relative isolate`. */
export function Paper({ tone = "cream", seed = 1, radius = 24, tail = 0 }: { tone?: Tone; seed?: number; radius?: number; tail?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const clip = useId();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    // Layout sizes, so a scaled or turned parent doesn't matter.
    const parent = svg.current!.parentElement!;
    const measure = () => setSize((old) => (old?.w === parent.offsetWidth && old.h === parent.offsetHeight ? old : { w: parent.offsetWidth, h: parent.offsetHeight }));
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    measure();
    return () => observer.disconnect();
  }, []);

  const [base, light, dark] = TONES[tone];
  const shape = size?.w && size.h ? { ...size, d: inkPath(size.w, size.h, radius, seed, tail) } : null;
  return (
    <svg ref={svg} className={css.paper} aria-hidden>
      {shape && (
        <>
          <clipPath id={clip}>
            <path d={shape.d} />
          </clipPath>
          <path d={shape.d} fill="#5b3350" opacity="0.22" transform="translate(2 4)" />
          {/* A cut-paper edge, so the pen line still shows against dark walls and trees. */}
          <path d={shape.d} fill={base} stroke="#fff6df" strokeWidth="6.5" strokeLinejoin="round" />
          <g clipPath={`url(#${clip})`}>
            <path d={`M-4 ${shape.h - Math.min(shape.h * 0.26, 16)}q${shape.w * 0.22} 7 ${shape.w * 0.46} 1t${shape.w * 0.7} -5v60h${-shape.w * 1.4}z`} fill={dark} opacity="0.75" />
            <path d={`M${shape.w * 0.13} ${Math.min(shape.h * 0.24, 13)}q${shape.w * 0.2} -5 ${shape.w * 0.42} -2`} stroke={light} strokeWidth={Math.min(shape.h * 0.17, 9)} strokeLinecap="round" fill="none" />
            <path d={`M${shape.w * 0.64} ${Math.min(shape.h * 0.22, 11)}h${shape.w * 0.07}`} stroke={light} strokeWidth={Math.min(shape.h * 0.13, 7)} strokeLinecap="round" />
          </g>
          <path d={shape.d} className={`${css.line} ${css.drawn}`} strokeDasharray={DASHES} />
          <path d={inkPath(shape.w, shape.h, radius, seed + 2.6, tail)} className={`${css.line} ${css.redrawn}`} strokeDasharray={DASHES} strokeDashoffset="9" />
        </>
      )}
    </svg>
  );
}

export const Key = ({ children }: { children: ReactNode }) => <kbd className={css.key}>{children}</kbd>;

export function InkButton({ tone, seed, radius, className = "", onClick, children, ...rest }: ComponentProps<"button"> & { tone?: Tone; seed?: number; radius?: number }) {
  return (
    <button
      type="button"
      {...rest}
      className={`${css.button} ${className}`}
      onClick={(e) => {
        onClick?.(e);
        // Hand the keys back to running after a click, but not when tabbing.
        if (e.detail > 0) e.currentTarget.blur();
      }}
    >
      <Paper tone={tone} seed={seed} radius={radius} />
      {children}
    </button>
  );
}

/** A button in the corner of the screen: an icon, a word and its key. Inside `data-quiet` it is only the icon, until it is wanted. */
export const CornerButton = ({ icon, label, shortcut, className = "", children, ...rest }: Omit<ComponentProps<typeof InkButton>, "children"> & { icon: ReactNode; label: string; shortcut: string; children?: ReactNode }) => (
  <InkButton {...rest} radius={18} className={`${css.corner} ${className}`}>
    {children}
    {icon}
    <span className={css.words}>
      {label}
      <Key>{shortcut}</Key>
    </span>
  </InkButton>
);

const pen = { stroke: "#3a1f33", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const MapIcon = () => (
  <svg width="28" height="26" viewBox="0 0 28 26" className="-my-1" aria-hidden>
    <path d="M2.5 6.2 9.6 3.4l8.6 3 7.3-2.6v16.4l-7.2 3-8.7-3-7.1 2.6z" fill="#fff6df" {...pen} />
    <path d="M9.6 3.6v16.2M18.2 6.6v16.2" fill="none" {...pen} strokeWidth="1.2" />
    <path d="M5.4 16.6q3.4-5 7-3.2t6-3.6" fill="none" {...pen} stroke="#5b8f5c" strokeDasharray="2.6 2.8" />
    <path d="M22 13.6c-2-2.3-2.8-3.4-2.8-4.8a2.8 2.8 0 0 1 5.6 0c0 1.4-.8 2.5-2.8 4.8z" fill="#d8574a" {...pen} strokeWidth="1.4" />
  </svg>
);

/** A round little fellow with two propellers. */
export const DroneIcon = () => (
  <svg width="34" height="26" viewBox="0 0 34 26" className="-my-1" aria-hidden>
    <path d="M7 7.5v4.5q0 2 3 2h14q3 0 3-2V7.5" fill="none" {...pen} />
    <ellipse cx="7" cy="6" rx="5.6" ry="1.9" fill="#fff6df" {...pen} strokeWidth="1.4" />
    <ellipse cx="27" cy="6" rx="5.6" ry="1.9" fill="#fff6df" {...pen} strokeWidth="1.4" />
    <path d="M9.5 15.2c0-4.6 3.2-7 7.5-7s7.5 2.4 7.5 7-3 7.3-7.5 7.3-7.5-2.7-7.5-7.3z" fill="#f8cc5c" {...pen} />
    <circle cx="14.3" cy="14.8" r="1.3" fill="#3a1f33" />
    <circle cx="19.7" cy="14.8" r="1.3" fill="#3a1f33" />
    <path d="M15.6 17.8q1.4 1.2 2.8 0" fill="none" {...pen} strokeWidth="1.4" />
  </svg>
);

export const GearIcon = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" className="-my-1" aria-hidden>
    <path d="M10.900 2.600h4.200l.6 3 2 .9 2.600-1.700 3 3-1.700 2.500.8 2 3 .6v4.200l-3 .6-.8 2 1.700 2.600-3 3-2.600-1.700-2 .8-.6 3h-4.200l-.6-3-2-.8-2.600 1.700-3-3 1.700-2.600-.8-2-3-.6v-4.200l3-.6.8-2-1.700-2.500 3-3 2.600 1.700 2-.9z" transform="translate(1.600 1) scale(.88)" fill="#f4a65a" {...pen} />
    <circle cx="13" cy="13.900" r="3.600" fill="#fff6df" {...pen} />
  </svg>
);

/** A little loudspeaker, with waves coming out of it unless it is hushed. */
export const SoundIcon = ({ on }: { on: boolean }) => (
  <svg width="28" height="26" viewBox="0 0 28 26" className="-my-1" aria-hidden>
    <path d="M3 10.200q-.8 3 .2 5.800l4 .3 6 5.200q1.300-8.500.2-17L7.200 9.900z" fill="#f4a65a" {...pen} />
    <path d="M7.200 9.900q-.8 3 0 6.400" fill="none" {...pen} strokeWidth="1.300" />
    {on ? <path d="M17.200 9.500q2 3.500.2 7.200M20.700 7q3.300 6 .2 12.200" fill="none" {...pen} /> : <path d="M17.500 10l6.500 6.500M24 10l-6.500 6.500" fill="none" {...pen} />}
  </svg>
);

/** Two leaves that have settled on a corner. */
export const Sprig = ({ className }: { className: string }) => (
  <svg width="26" height="22" viewBox="0 0 26 22" className={`pointer-events-none absolute ${className}`} aria-hidden>
    <path d="M14 19C7 19.5 3 15 2 8c7-.5 12 3.5 12 11z" fill="#7fae62" {...pen} strokeWidth="1.5" />
    <path d="M14 19c-1.5-7 2-13 9-16 2.5 7-1.5 14-9 16z" fill="#a5c873" {...pen} strokeWidth="1.5" />
    <path d="M14 19 6 11.5M14 19l6-10" fill="none" {...pen} strokeWidth="1" />
  </svg>
);
