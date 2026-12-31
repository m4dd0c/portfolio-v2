"use client";

import { type CSSProperties, useEffect } from "react";
import NameField from "./name-field";
import { InkButton, Key, Paper } from "./ink";
import css from "./intro.module.css";

const NAME = "Mohalla";

/** The name of the place over the whole planet, and a way down to it. */
export default function Intro({ returning, open, name, onName, onBegin, onRestart }: { returning: boolean; open: boolean; name: string; onName: (name: string) => void; onBegin: () => void; onRestart: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // A focused button handles its own Enter.
      if (e.key === "Enter" && !e.repeat && !(e.target instanceof HTMLButtonElement)) onBegin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onBegin]);

  return (
    <section className={css.intro} aria-label="Welcome" inert={!open}>
      <h1 className={css.title} aria-label={NAME}>
        {[...NAME].map((letter, i) => (
          <span key={i} aria-hidden style={{ "--n": i } as CSSProperties}>{letter}</span>
        ))}
      </h1>
      <p className={css.line}>
        <Paper seed={5} />
        {returning ? "You’re back. The chai is still hot." : "A tiny round neighbourhood where the sun never quite sets."}
      </p>
      {!returning && (
        <div className={css.name}>
          <Paper seed={9} />
          <NameField name={name} onName={onName} onDone={onBegin} />
        </div>
      )}
      <div className={css.choices}>
        <InkButton tone="sun" seed={6} onClick={onBegin} className="px-8 py-3 text-2xl">
          {returning ? "Continue" : "Begin"}
          <Key>Enter</Key>
        </InkButton>
        {returning && (
          <InkButton seed={3} onClick={onRestart} className="px-4 py-2 text-lg">
            Start over
          </InkButton>
        )}
      </div>
    </section>
  );
}
