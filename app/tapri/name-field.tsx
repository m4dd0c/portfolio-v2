"use client";

import css from "./name-field.module.css";

/** The hoarding behind the cricket ground has room for this many letters. */
export const LONGEST = 16;

/** Where visitors write what goes up on the hoarding. */
export default function NameField({ name, onName, onDone }: { name: string; onName: (name: string) => void; onDone?: () => void }) {
  return (
    <label className={css.field}>
      <span>Your name, for the hoarding</span>
      <input
        type="text"
        value={name}
        maxLength={LONGEST}
        placeholder="YOUR NAME HERE"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        onChange={(e) => onName(e.target.value)}
        // Letters typed here must not open the map or launch the drone.
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.currentTarget.blur();
          onDone?.();
        }}
      />
    </label>
  );
}
