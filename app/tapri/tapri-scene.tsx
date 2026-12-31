"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { conversations, type NpcId } from "@/lib/world/dialogue";
import type { Opening } from "@/lib/world/gossip";
import type { World } from "@/lib/world/start";
import type { MapFace } from "@/lib/world/map";
import type { Volumes } from "@/lib/world/sound";
import DialogueBox from "./dialogue-box";
import { CornerButton, DroneIcon, GearIcon, InkButton, Key, Paper, Sprig } from "./ink";
import css from "./ink.module.css";
import Intro from "./intro";
import PaperMap, { PLACES } from "./paper-map";
import PlaceName from "./place-name";
import Remark, { type RemarkPlacer } from "./remark";
import Settings from "./settings";
import SpeechBubble, { type Placer } from "./speech-bubble";

const centred = "absolute! inset-x-4 mx-auto w-fit max-w-[calc(100%-2rem)]";

/** Storage can be switched off, and then the choice simply isn't kept. */
const remembered = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, choice: string) => { try { localStorage.setItem(key, choice); } catch {} };
/** Both sliders start in the middle. */
const MIDDLE: Volumes = { music: 0.5, effects: 0.5 };
const rememberedVolumes = (): Volumes => {
  const level = (key: string) => {
    const kept = remembered(key), value = Number(kept);
    return kept !== null && value >= 0 && value <= 1 ? value : 0.5;
  };
  return { music: level("tapri-music"), effects: level("tapri-effects") };
};

/** A line of help on a slip of paper. It fades when it's no longer needed. */
function Hint({ shown, place, mouse, touch }: { shown: boolean; place: string; mouse: string; touch: string }) {
  return (
    <p className={`${css.lettered} ${centred} ${place} pointer-events-none isolate px-4 py-2.5 text-center text-base sm:px-6 sm:text-lg leading-tight transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}>
      <Paper seed={5} />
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
  /** The title, until the visitor sets off. Links to a district go past it. */
  const [title, setTitle] = useState<{ returning: boolean; open: boolean } | null>(null);
  const [arrived, setArrived] = useState(false);
  const [begun, setBegun] = useState(false);
  const [near, setNear] = useState<NpcId | null>(null);
  const [map, setMap] = useState<MapFace[] | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [flying, setFlying] = useState(false);
  const [sound, setSound] = useState(true);
  const [volumes, setVolumes] = useState(MIDDLE);
  const [name, setName] = useState("");
  const [settings, setSettings] = useState(false);
  // The hint sits over the planet, so it goes once it has been read.
  const [hint, setHint] = useState(false);
  const [place, setPlace] = useState<{ index: number; visit: number } | null>(null);
  const [talking, setTalking] = useState<{ id: NpcId; opening: Opening } | null>(null);
  const placeRemark = useRef<RemarkPlacer>(null);

  useEffect(() => {
    let cancelled = false;

    // three.js is large, so it loads after the page has painted.
    import("@/lib/world/start")
      .then(({ start }) => start(host.current!, signFont, () => cancelled, { onArrive: () => setArrived(true), onBegin: () => setBegun(true), onNear: setNear, onPlace: (index) => setPlace((last) => ({ index, visit: (last?.visit ?? 0) + 1 })), onTalk: (id, opening) => { setTalking(id && opening ? { id, opening } : null); setMapOpen(false); }, onRemark: (remark) => placeRemark.current?.(remark), onBubble: (bubble) => placeBubble.current?.(bubble) }))
      .then((created) => {
        if (cancelled) return created.dispose();
        world.current = created;
        const quiet = remembered("tapri-sound") === "off", levels = rememberedVolumes();
        created.sound(!quiet);
        created.volumes(levels);
        setSound(!quiet);
        setVolumes(levels);
        const called = remembered("tapri-name") ?? "";
        created.rename(called.trim());
        setName(called);
        setMap(created.map);
        if (!created.landed) setTitle({ returning: created.returning, open: true });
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
  const enter = useCallback(() => {
    world.current?.enter();
    setTitle((now) => now && { ...now, open: false });
  }, []);
  const restart = useCallback(() => world.current?.restart(), []);
  const talk = useCallback(() => world.current?.talk(), []);
  const endTalk = useCallback((rudely: boolean) => world.current?.endTalk(rudely), []);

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
  // The buttons say what they do for a few seconds, then shrink to icons.
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (!begun || quiet) return;
    const timer = setTimeout(() => setQuiet(true), 5000);
    return () => clearTimeout(timer);
  }, [begun, quiet]);
  const canFly = arrived && !talking && !mapOpen;

  const toggleSound = useCallback((on: boolean) => {
    world.current?.sound(on);
    setSound(on);
    remember("tapri-sound", on ? "on" : "off");
  }, []);
  const changeVolumes = useCallback((value: Volumes) => {
    world.current?.volumes(value);
    setVolumes(value);
    remember("tapri-music", String(value.music));
    remember("tapri-effects", String(value.effects));
  }, []);
  const changeName = useCallback((value: string) => {
    world.current?.rename(value.trim());
    setName(value);
    remember("tapri-name", value.trim());
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyN") toggleSound(!sound);
      else if (e.code === "KeyO" && arrived) setSettings((open) => !open);
      else if (e.code === "Escape") setSettings(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [arrived, sound, toggleSound]);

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
    <main data-quiet={quiet || undefined} className={`${css.cursors} fixed inset-0 overflow-hidden bg-[#f0b98d] text-[#3b2430]`}>
      <div
        ref={host}
        onPointerDown={() => setSettings(false)}
        role="application"
        aria-label="A tiny round neighbourhood at golden hour, with a chai stall in the middle, a market and an old town to the east, a hill with waterfalls to the west, a park to the north and a seaside promenade to the south. Run with W A S D or the arrow keys, press Space to jump, and press E to talk to people or pet the cat, press M for a map, press O for settings with volumes, press N for sound on or off, and press V to look down on it all from a drone."
        className={`relative h-full w-full transition-opacity duration-1000 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
      />
      {state === "ready" && (
        <Hint shown={arrived && !begun} place="top-6" mouse="WASD to run · Space to jump · drag to look" touch="Left thumb runs · right thumb looks" />
      )}
      {map && arrived && !talking && !flying && <PaperMap faces={map} locate={whereabouts} font={signFont} open={mapOpen} onToggle={setMapOpen} />}
      {canFly && (
        <CornerButton
          icon={<DroneIcon />}
          label={flying ? "Land" : "Drone"}
          shortcut="V"
          tone="sky"
          seed={9}
          aria-pressed={flying}
          onClick={() => toggleDrone(!flying)}
          className={`right-5 ${flying ? "top-[76px] sm:top-6" : "top-[132px] sm:top-20"}`}
        />
      )}
      {canFly && (
        <CornerButton
          icon={<GearIcon />}
          label="Settings"
          shortcut="O"
          tone="cream"
          seed={12}
          aria-expanded={settings}
          aria-controls="settings"
          onClick={() => setSettings(!settings)}
          className={`right-5 ${flying ? "top-[132px] sm:top-20" : "top-[188px] sm:top-[136px]"}`}
        />
      )}
      {canFly && settings && (
        <Settings volumes={volumes} onVolumes={changeVolumes} sound={sound} onSound={toggleSound} name={name} onName={changeName} onRestart={restart} className={`right-5 ${flying ? "top-[194px] sm:top-[142px]" : "top-[250px] sm:top-[198px]"}`} />
      )}
      {flying && <Hint shown={hint} place="bottom-8" mouse="Drag or WASD to fly · scroll to zoom" touch="Drag to fly · pinch to zoom" />}
      <PlaceName name={place && PLACES[place.index].name} visit={place?.visit} hidden={mapOpen || flying || talking !== null} />
      <Remark place={placeRemark} hidden={state !== "ready" || mapOpen} />
      <SpeechBubble place={placeBubble} hidden={state !== "ready" || mapOpen} onTalk={talk} />
      {near && !talking && !mapOpen && (
        <InkButton key={near} tone="sun" seed={6} tabIndex={-1} onClick={talk} className={`${centred} bottom-8 px-6 py-2.5 text-xl pointer-coarse:bottom-32`}>
          <Sprig className="-top-3.5 -right-1 rotate-12" />
          Talk to {conversations[near].name}
          <Key>E</Key>
        </InkButton>
      )}
      {talking && <DialogueBox key={talking.id} who={talking.id} opening={talking.opening} onClose={endTalk} />}
      {title && <Intro {...title} name={name} onName={changeName} onBegin={enter} onRestart={restart} />}
      {state !== "ready" && (
        <p className="absolute inset-0 grid place-items-center text-lg" role="status">
          {state === "loading" ? "Chai is brewing…" : "This scene needs WebGL 2, which isn’t available here."}
        </p>
      )}
    </main>
  );
}
