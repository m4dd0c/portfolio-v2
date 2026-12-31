"use client";

import { useEffect, useState } from "react";
import { conversations, type NpcId } from "@/lib/world/dialogue";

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
      <p className="min-h-[3.25em] text-lg leading-relaxed" onClick={() => setShown(text.length)}>
        <span className="sr-only">{text}</span>
        <span aria-hidden>{text.slice(0, shown)}</span>
      </p>
      <div className={`mt-3 flex flex-col items-start gap-2 transition-opacity duration-300 ${done ? "opacity-100" : "pointer-events-none opacity-0"}`} inert={!done}>
        {replies.map((reply, i) => (
          <button
            key={reply.say}
            type="button"
            onClick={() => onReply(reply.next)}
            className="rounded-full border-2 border-[#3a1f33] bg-[#f2b632] px-4 py-1.5 text-left font-semibold hover:bg-[#ffcb52] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#8e2f3b]"
          >
            <span className="mr-2 opacity-60 pointer-coarse:hidden">{i + 1}</span>
            {reply.say}
          </button>
        ))}
      </div>
    </>
  );
}

export default function DialogueBox({ who, onClose }: { who: NpcId; onClose: () => void }) {
  const [line, setLine] = useState("start");
  const { name, role, lines } = conversations[who];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      role="dialog"
      aria-label={`Talking to ${name}`}
      className="absolute inset-x-4 bottom-6 mx-auto max-w-xl rounded-3xl border-[3px] border-[#3a1f33] bg-[#fbe6c6] px-6 pt-7 pb-5"
    >
      <h2 className="absolute -top-5 left-6 rounded-full border-[3px] border-[#3a1f33] bg-[#8e2f3b] px-4 py-1 font-bold text-[#fbe6c6]">
        {name} <span className="font-normal opacity-80">{role}</span>
      </h2>
      <button type="button" onClick={onClose} aria-label="End conversation" className="absolute top-2 right-3 grid size-9 place-items-center rounded-full text-xl hover:bg-[#f0cf9d]">
        ×
      </button>
      <Line key={line} {...lines[line]} onReply={(next) => (next ? setLine(next) : onClose())} />
    </section>
  );
}
