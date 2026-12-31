"use client";

import { useEffect, useState } from "react";
import { InkButton, Key, Paper } from "./ink";
import css from "./ink.module.css";
import { conversations, type NpcId } from "@/lib/world/dialogue";
import type { Opening } from "@/lib/world/gossip";

/** One line of conversation, typed out, with replies to choose from. Remount it per line. */
function Line({ text, replies, onReply }: { text: string; replies: { say: string; next?: string }[]; onReply: (next?: string) => void }) {
  const [shown, setShown] = useState(0);
  const done = shown >= text.length;

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setShown((n) => n + 1), /[.,!?]/.test(text[shown - 1] ?? "") ? 130 : 22);
    return () => clearTimeout(timer);
  }, [shown, done, text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      // A focused reply button handles its own Enter and Space.
      if (e.target instanceof HTMLButtonElement && (e.key === "Enter" || e.key === " ")) return;
      const pick = Number(e.key) - 1;
      if (!done && ["e", "E", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        setShown(text.length);
      } else if (done && replies[pick]) onReply(replies[pick].next);
      else if (done && replies.length === 1 && ["e", "E", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        onReply(replies[0].next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onReply, replies, text]);

  return (
    <>
      <p className="min-h-[3.25em] text-xl leading-relaxed tracking-wide" onClick={() => setShown(text.length)}>
        <span className="sr-only">{text}</span>
        <span aria-hidden>{text.slice(0, shown)}</span>
      </p>
      <div className={`mt-3 flex flex-col items-start gap-3 transition-opacity duration-300 ${done ? "opacity-100" : "pointer-events-none opacity-0"}`} inert={!done}>
        {replies.map((reply, i) => (
          <InkButton
            key={reply.say}
            tone="sun"
            seed={i * 2 + text.length}
           
            onClick={() => onReply(reply.next)}
            className="px-4 py-2 text-left"
          >
            <Key>{i + 1}</Key>
            {reply.say}
          </InkButton>
        ))}
      </div>
    </>
  );
}

export default function DialogueBox({ who, opening, onClose }: { who: NpcId; opening: Opening; onClose: (rudely: boolean) => void }) {
  const [line, setLine] = useState(opening.first);
  const { name, role } = conversations[who];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      role="dialog"
      aria-label={`Talking to ${name}`}
      className="absolute inset-x-4 bottom-6 mx-auto max-w-xl isolate px-7 pt-8 pb-6"
    >
      <Paper seed={4} />
      <h2 className={`${css.lettered} absolute -top-5 left-6 isolate px-5 pt-2 pb-1.5 text-lg leading-tight text-[#fff3dc]`}>
        <Paper tone="brick" seed={7} />
        {name} <span className="opacity-80">{role}</span>
      </h2>
      <button type="button" onClick={() => onClose(true)} aria-label="End conversation" className="absolute top-2 right-3 grid size-9 place-items-center rounded-full text-xl hover:bg-[#f0cf9d]">
        ×
      </button>
      <Line key={line} {...opening.lines[line]} onReply={(next) => (next ? setLine(next) : onClose(false))} />
    </section>
  );
}
