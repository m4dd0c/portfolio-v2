import { DASHES, inkPath } from "../ink-line";

/** Keyboard, mouse and touch, reduced to: which way, how fast, look, jump, tap. */
export function createInput(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  on: { look: (dx: number, dy: number) => void; zoom: (factor: number) => void; jump: () => void; tap: (x: number, y: number) => void; action: () => void },
) {
  const stop = new AbortController();
  const options = { signal: stop.signal };
  const keys = new Set<string>();
  const moveKeys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  const stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 };
  let look: { id: number; x: number; y: number } | null = null;
  const taps = new Map<number, { x: number; y: number; nowX: number; nowY: number; at: number; moved: boolean }>();
  const STICK = 48;

  const base = document.createElement("div");
  const knob = document.createElement("div");
  base.style.cssText = `position:absolute;width:${STICK * 2}px;height:${STICK * 2}px;margin:-${STICK}px;border:2.5px dashed #3a1f33;border-radius:50%;background:#fbedcb66;pointer-events:none;display:none`;
  knob.style.cssText = "position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px;border:2.5px solid #3a1f33;border-radius:48% 52% 45% 55%/55% 46% 54% 45%;background:#f8cc5c";
  base.append(knob);

  const jump = document.createElement("button");
  jump.type = "button";
  const outline = inkPath(76, 76, 38, 3);
  jump.innerHTML = `<svg width="76" height="76" style="position:absolute;inset:0;z-index:-1;overflow:visible" aria-hidden="true"><path d="${outline}" fill="#5b3350" opacity=".22" transform="translate(2 4)"/><path d="${outline}" fill="#f8cc5c"/><path d="M20 17q12-9 27-5" stroke="#fde39a" stroke-width="8" stroke-linecap="round" fill="none"/><path d="${outline}" fill="none" stroke="#3a1f33" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${DASHES}"/></svg>Jump`;
  jump.style.cssText =
    "position:absolute;right:max(20px,env(safe-area-inset-right));bottom:max(28px,env(safe-area-inset-bottom));width:76px;height:76px;isolation:isolate;color:#3a1f33;font-weight:700;touch-action:none;user-select:none;-webkit-user-select:none";
  jump.hidden = !window.matchMedia("(pointer: coarse)").matches;
  jump.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    on.jump();
  }, options);
  host.append(base, jump);

  let enabled = true;
  let flying = false;
  const release = () => {
    keys.clear();
    stick.id = -1;
    stick.x = stick.y = 0;
    look = null;
    taps.clear();
    base.style.display = "none";
  };

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, button, a")) return;
    if (!enabled) return;
    if (moveKeys.includes(e.code) || e.code === "Space") e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === "Space") on.jump();
    if (e.code === "KeyE") on.action();
  }, options);
  window.addEventListener("keyup", (e) => keys.delete(e.code), options);
  // Otherwise a key held while switching tabs would stay "down" forever.
  window.addEventListener("blur", release, options);

  canvas.addEventListener("pointerdown", (e) => {
    if (!enabled) return;
    canvas.setPointerCapture(e.pointerId);
    taps.set(e.pointerId, { x: e.clientX, y: e.clientY, nowX: e.clientX, nowY: e.clientY, at: performance.now(), moved: false });
    const box = canvas.getBoundingClientRect();
    if (!flying && e.pointerType === "touch" && stick.id < 0 && e.clientX - box.left < box.width * 0.5) {
      Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 });
      base.style.left = `${e.clientX - box.left}px`;
      base.style.top = `${e.clientY - box.top}px`;
      knob.style.transform = "";
    } else if (!look) {
      look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  }, options);

  canvas.addEventListener("pointermove", (e) => {
    const tap = taps.get(e.pointerId);
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap.moved = true;
    if (tap) {
      const other = flying && taps.size === 2 ? [...taps.values()].find((t) => t !== tap) : undefined;
      const apart = other && Math.hypot(tap.nowX - other.nowX, tap.nowY - other.nowY);
      tap.nowX = e.clientX;
      tap.nowY = e.clientY;
      if (other && apart) on.zoom(apart / Math.max(1, Math.hypot(tap.nowX - other.nowX, tap.nowY - other.nowY)));
    }
    if (e.pointerId === stick.id) {
      const dx = e.clientX - stick.x0;
      const dy = e.clientY - stick.y0;
      const scale = 1 / Math.max(STICK, Math.hypot(dx, dy));
      stick.x = dx * scale;
      stick.y = dy * scale;
      if (tap?.moved) base.style.display = "block";
      knob.style.transform = `translate(${stick.x * STICK}px, ${stick.y * STICK}px)`;
    } else if (look?.id === e.pointerId) {
      on.look(e.clientX - look.x, e.clientY - look.y);
      look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  }, options);

  canvas.addEventListener("wheel", (e) => {
    if (!flying) return;
    e.preventDefault();
    // Pinching a trackpad arrives as a wheel with ctrl held, in much smaller steps.
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    on.zoom(Math.exp(Math.max(-120, Math.min(120, pixels)) * (e.ctrlKey ? 0.01 : 0.0018)));
  }, { ...options, passive: false });

  const lift = (e: PointerEvent) => {
    const tap = taps.get(e.pointerId);
    taps.delete(e.pointerId);
    if (e.type === "pointerup" && tap && !tap.moved && performance.now() - tap.at < 400) on.tap(e.clientX, e.clientY);
    if (look?.id === e.pointerId) look = null;
    if (e.pointerId === stick.id) {
      stick.id = -1;
      stick.x = stick.y = 0;
      base.style.display = "none";
    }
  };
  canvas.addEventListener("pointerup", lift, options);
  canvas.addEventListener("pointercancel", lift, options);

  return {
    get looking() {
      return look !== null;
    },
    /** x is right, y is forward, both -1 to 1. */
    read() {
      const down = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
      let x = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft") + stick.x;
      let y = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown") - stick.y;
      const length = Math.hypot(x, y);
      if (length < 0.15) return { x: 0, y: 0, fast: false };
      // On foot there is one pace; only the drone can be nudged.
      if (length > 1 || !flying) {
        x /= length;
        y /= length;
      }
      return { x, y, fast: keys.has("ShiftLeft") || keys.has("ShiftRight") };
    },
    /** 1 to climb, -1 to descend. */
    get climb() {
      return Number(keys.has("Minus") || keys.has("NumpadSubtract")) - Number(keys.has("Equal") || keys.has("NumpadAdd"));
    },
    /** With the drone up, every finger drags and two of them pinch. */
    set flying(value: boolean) {
      flying = value;
      release();
      jump.style.visibility = value ? "hidden" : "";
    },
    /** Off during conversations, when the keys belong to the dialogue. */
    set enabled(value: boolean) {
      enabled = value;
      if (!value) release();
      jump.style.visibility = value ? "" : "hidden";
    },
    dispose() {
      stop.abort();
      base.remove();
      jump.remove();
    },
  };
}
