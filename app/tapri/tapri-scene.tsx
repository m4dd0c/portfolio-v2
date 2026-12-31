"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { conversations, type NpcId } from "@/lib/world/dialogue";
import type { World } from "@/lib/world/start";
import type { MapFace } from "@/lib/world/map";
import DialogueBox from "./dialogue-box";
import PaperMap from "./paper-map";

const pill = "absolute inset-x-4 mx-auto w-fit max-w-[calc(100%-2rem)] rounded-full border-[3px] border-[#3a1f33] px-6 py-2.5 text-center font-semibold";

export default function TapriScene({ signFont }: { signFont: string }) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [arrived, setArrived] = useState(false);
  const [begun, setBegun] = useState(false);
  const [near, setNear] = useState<NpcId | null>(null);
  const [map, setMap] = useState<MapFace[] | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [flying, setFlying] = useState(false);
  // The hint sits over the planet, so it goes once it has been read.
  const [hint, setHint] = useState(false);
  const [talking, setTalking] = useState<NpcId | null>(null);

  useEffect(() => {
    let cancelled = false;

    // three.js is large, so it loads after the page has painted.
    import("@/lib/world/start")
      .then(({ start }) => start(host.current!, signFont, () => cancelled, { onArrive: () => setArrived(true), onBegin: () => setBegun(true), onNear: setNear, onTalk: (id) => { setTalking(id); setMapOpen(false); } }))
      .then((created) => {
        if (cancelled) return created.dispose();
        world.current = created;
        setMap(created.map);
        setState("ready");
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setState("failed");
      });

    return () => {
      cancelled = true;
      world.current?.dispose();
      world.current = null;
    };
  }, [signFont]);

  const whereabouts = useCallback(() => world.current?.whereabouts(), []);
  const endTalk = useCallback(() => world.current?.endTalk(), []);

  const toggleDrone = useCallback((on: boolean) => {
    world.current?.fly(on);
    setFlying(on);
    setHint(on);
  }, []);
  useEffect(() => {
    if (!flying) return;
    const timer = setTimeout(() => setHint(false), 6000);
    return () => clearTimeout(timer);
  }, [flying]);
  const canFly = arrived && !talking && !mapOpen;

  useEffect(() => {
    if (!canFly) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyV") toggleDrone(!flying);
      else if (e.code === "Escape" && flying) toggleDrone(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canFly, flying, toggleDrone]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#f0b98d] text-[#3b2430]">
      <div
        ref={host}
        role="application"
        aria-label="A tiny round neighbourhood at golden hour, with a chai stall in the middle, a market and an old town to the east, a hill with waterfalls to the west, a park to the north and a seaside promenade to the south. Walk with W A S D or the arrow keys, hold Shift to run, press Space to jump, and press E to talk to people or pet the cat, press M for a map, and press V to look down on it all from a drone."
        className={`relative h-full w-full transition-opacity duration-1000 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
      />
      {state === "ready" && (
        <p className={`${pill} pointer-events-none top-6 bg-[#fbe6c6] transition-opacity duration-700 ${arrived && !begun ? "opacity-100" : "opacity-0"}`}>
          <span className="pointer-coarse:hidden">WASD to walk · Shift to run · Space to jump · drag to look</span>
          <span className="hidden pointer-coarse:inline">Left thumb to walk · right thumb to look</span>
        </p>
      )}
      {map && arrived && !talking && !flying && <PaperMap faces={map} locate={whereabouts} font={signFont} open={mapOpen} onToggle={setMapOpen} />}
      {canFly && (
        <button
          type="button"
          aria-pressed={flying}
          onClick={(e) => {
            toggleDrone(!flying);
            if (e.detail > 0) e.currentTarget.blur();
          }}
          className={`absolute right-4 flex items-center gap-2 rounded-full border-[3px] border-[#3a1f33] bg-[#fbe6c6] px-4 py-1.5 font-semibold hover:bg-[#fff2dc] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#8e2f3b] ${flying ? "top-[76px] sm:top-6" : "top-[128px] sm:top-[76px]"}`}
        >
          {flying ? "Land" : "Drone"}
          <kbd className="rounded-md border-2 border-[#3a1f33] bg-[#f2b632] px-1.5 font-sans text-sm pointer-coarse:hidden">V</kbd>
        </button>
      )}
      {flying && (
        <p className={`${pill} pointer-events-none bottom-8 bg-[#fbe6c6] transition-opacity duration-700 ${hint ? "opacity-100" : "opacity-0"}`}>
          <span className="pointer-coarse:hidden">Drag or WASD to fly · scroll to zoom</span>
          <span className="hidden pointer-coarse:inline">Drag to fly · pinch to zoom</span>
        </p>
      )}
      {near && !talking && (
        <button type="button" tabIndex={-1} onClick={() => world.current?.talk()} className={`${pill} bottom-8 bg-[#f2b632] pointer-coarse:bottom-32`}>
          Talk to {conversations[near].name}
          <kbd className="ml-3 rounded-md border-2 border-[#3a1f33] bg-[#fbe6c6] px-2 font-sans pointer-coarse:hidden">E</kbd>
        </button>
      )}
      {talking && <DialogueBox key={talking} who={talking} onClose={endTalk} />}
      {state !== "ready" && (
        <p className="absolute inset-0 grid place-items-center text-lg" role="status">
          {state === "loading" ? "Chai is brewing…" : "This scene needs WebGL 2, which isn’t available here."}
        </p>
      )}
    </main>
  );
}
