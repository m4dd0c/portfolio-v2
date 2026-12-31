"use client";

import type { CSSProperties } from "react";
import type { Volumes } from "@/lib/world/sound";
import NameField from "./name-field";
import { InkButton, Key, Paper, SoundIcon } from "./ink";
import css from "./settings.module.css";

const SLIDERS = [["music", "Music"], ["effects", "Sound effects"]] as const;

/** Two volumes, a way to hush the lot, a name for the hoarding, and a way back to the very beginning. */
export default function Settings({ volumes, onVolumes, sound, onSound, name, onName, onRestart, className }: { volumes: Volumes; onVolumes: (volumes: Volumes) => void; sound: boolean; onSound: (on: boolean) => void; name: string; onName: (name: string) => void; onRestart: () => void; className: string }) {
  return (
    <section id="settings" aria-label="Settings" className={`${css.panel} ${className}`}>
      <Paper seed={8} />
      {SLIDERS.map(([name, label]) => {
        const percent = Math.round(volumes[name] * 100);
        return (
          <label key={name} className={sound ? "" : "opacity-50"}>
            <span>
              {label} <output>{percent}%</output>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={percent}
              aria-valuetext={`${percent}%`}
              style={{ "--full": `${percent}%` } as CSSProperties}
              onChange={(e) => {
                onVolumes({ ...volumes, [name]: Number(e.target.value) / 100 });
                // Nobody drags a slider to hear nothing.
                if (!sound) onSound(true);
              }}
              // Gives the arrow keys back to running, but not when tabbing.
              onPointerUp={(e) => e.currentTarget.blur()}
            />
          </label>
        );
      })}
      <InkButton tone="sun" seed={12} aria-pressed={!sound} onClick={() => onSound(!sound)} className="self-start px-4 py-1.5">
        <SoundIcon on={sound} />
        {sound ? "Mute all" : "Unmute"}
        <Key>N</Key>
      </InkButton>
      <NameField name={name} onName={onName} />
      <InkButton tone="cream" seed={3} onClick={onRestart} className="self-start px-4 py-1.5">
        Start over
      </InkButton>
    </section>
  );
}
