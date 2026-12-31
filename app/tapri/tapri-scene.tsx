"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { conversations, type NpcId } from "@/lib/world/dialogue";
import type { World } from "@/lib/world/start";
import type { MapFace } from "@/lib/world/map";
import DialogueBox from "./dialogue-box";
import { DroneIcon, InkButton, Key, Paper, SoundIcon, Sprig } from "./ink";
import css from "./ink.module.css";
import PaperMap, { PLACES } from "./paper-map";
import PlaceName from "./place-name";
import SpeechBubble, { type Placer } from "./speech-bubble";

const centred = "absolute! inset-x-4 mx-auto w-fit max-w-[calc(100%-2rem)]";

/** Storage can be switched off, and then the choice simply isn't kept. */
const remembered = () => { try { return localStorage.getItem("tapri-sound"); } catch { return null; } };
const remember = (choice: string) => { try { localStorage.setItem("tapri-sound", choice); } catch {} };

/** A line of help on a slip of paper. It fades when it's no longer needed. */
function Hint({ shown, place, mouse, touch }: { shown: boolean; place: string; mouse: string; touch: string }) {
  return (
    <p className={`${css.lettered} ${centred} ${place} pointer-events-none isolate px-4 py-2.5 text-center text-base sm:px-6 sm:text-lg leading-tight transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}>
      <Paper seed={5} radius={22} />
      <span className="pointer-coarse:hidden">{mouse}</span>
      <span className="hidden pointer-coarse:inline">{touch}</span>
    </p>
  );
}

export default function TapriScene({ signFont }: { signFont: string }) {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<World>(null);
  const placeBubble = useRef<Placer>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [arrived, setArrived] = useState(false);
  const [begun, setBegun] = useState(false);
  const [near, setNear] = useState<NpcId | null>(null);
  const [map, setMap] = useState<MapFace[] | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [flying, setFlying] = useState(false);
  const [sound, setSound] = useState(true);
  // The hint sits over the planet, so it goes once it has been read.
  const [hint, setHint] = useState(false);
  const [place, setPlace] = useState<{ index: number; visit: number } | null>(null);
  const [talking, setTalking] = useState<NpcId | null>(null);

  useEffect(() => {
    let cancelled = false;

    // three.js is large, so it loads after the page has painted.
    import("@/lib/world/start")
      .then(({ start }) => start(host.current!, signFont, () => cancelled, { onArrive: () => setArrived(true), onBegin: () => setBegun(true), onNear: setNear, onPlace: (index) => setPlace((last) => ({ index, visit: (last?.visit ?? 0) + 1 })), onTalk: (id) => { setTalking(id); setMapOpen(false); }, onBubble: (bubble) => placeBubble.current?.(bubble) }))
      .then((created) => {
        if (cancelled) return created.dispose();
        world.current = created;
        const quiet = remembered() === "off";
        created.sound(!quiet);
        setSound(!quiet);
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
  const talk = useCallback(() => world.current?.talk(), []);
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

  const toggleSound = useCallback((on: boolean) => {
    world.current?.sound(on);
    setSound(on);
    remember(on ? "on" : "off");
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyN" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleSound(!sound);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sound, toggleSound]);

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
    <main className={`${css.cursors} fixed inset-0 overflow-hidden bg-[#f0b98d] text-[#3b2430]`}>
      <div
        ref={host}
        role="application"
        aria-label="A tiny round neighbourhood at golden hour, with a chai stall in the middle, a market and an old town to the east, a hill with waterfalls to the west, a park to the north and a seaside promenade to the south. Run with W A S D or the arrow keys, press Space to jump, and press E to talk to people or pet the cat, press M for a map, press N for sound on or off, and press V to look down on it all from a drone."
        className={`relative h-full w-full transition-opacity duration-1000 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
      />
      {state === "ready" && (
        <Hint shown={arrived && !begun} place="top-6" mouse="WASD to run · Space to jump · drag to look" touch="Left thumb runs · right thumb looks" />
      )}
      {map && arrived && !talking && !flying && <PaperMap faces={map} locate={whereabouts} font={signFont} open={mapOpen} onToggle={setMapOpen} />}
      {canFly && (
        <InkButton
          tone="sky"
          seed={9}
          aria-pressed={flying}
          onClick={() => toggleDrone(!flying)}
          className={`absolute! right-5 px-4 py-2 text-lg ${flying ? "top-[76px] sm:top-6" : "top-[138px] sm:top-[86px]"}`}
        >
          <DroneIcon />
          {flying ? "Land" : "Drone"}
          <Key>V</Key>
        </InkButton>
      )}
      {canFly && (
        <InkButton
          tone="sun"
          seed={12}
          aria-pressed={sound}
          onClick={() => toggleSound(!sound)}
          className={`absolute! right-5 px-4 py-2 text-lg ${flying ? "top-[138px] sm:top-[86px]" : "top-[200px] sm:top-[148px]"}`}
        >
          <SoundIcon on={sound} />
          {sound ? "Sound" : "Muted"}
          <Key>N</Key>
        </InkButton>
      )}
      {flying && <Hint shown={hint} place="bottom-8" mouse="Drag or WASD to fly · scroll to zoom" touch="Drag to fly · pinch to zoom" />}
      <PlaceName name={place && PLACES[place.index].name} visit={place?.visit} hidden={mapOpen || flying || talking !== null} />
      <SpeechBubble place={placeBubble} hidden={state !== "ready" || mapOpen} onTalk={talk} />
      {near && !talking && !mapOpen && (
        <InkButton key={near} tone="sun" seed={6} radius={26} tabIndex={-1} onClick={talk} className={`${centred} bottom-8 px-6 py-2.5 text-xl pointer-coarse:bottom-32`}>
          <Sprig className="-top-3.5 -right-1 rotate-12" />
          Talk to {conversations[near].name}
          <Key>E</Key>
        </InkButton>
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
