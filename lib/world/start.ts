import * as THREE from "three";
import { buildWorld } from "./build";
import { createBall } from "./ball";
import { createCat } from "./cat";
import type { NpcId } from "./dialogue";
import { createCrowd } from "./crowd";
import { createDrone } from "./drone";
import { openingFor, type Opening } from "./gossip";
import { createHorizon } from "./horizon";
import { InkPipeline } from "./ink";
import { createInput } from "./input";
import { Kit, paint } from "./kit";
import { SCOOTER } from "./layout";
import { drawMap, locate, type MapFace, type Whereabouts } from "./map";
import { skyMaterial, toon, world } from "./materials";
import { createLull } from "./lull";
import { createMemory } from "./memory";
import { createNotice } from "./notice";
import { createPeople } from "./people";
import { occupied } from "./physics";
import { createPigeons } from "./pigeons";
import { createSound, type Volumes } from "./sound";
import { MARKET, districtAt, districts, HILL, PARK, TAPRI, orient, R, SEASIDE, OLD_TOWN, toFlat, toPlanet } from "./planet";
import { createPlayer, RUN, turnTowards } from "./player";
import { forget, keep, recall } from "./save";
import { Site } from "./site";
import { createRipples } from "./ripples";
import { createSpray } from "./spray";
import { heightAt } from "./water";

const SIGN_SAMPLE = "डॉली की टपरी LUNCH ₹";
/** Towards the sun, which is always low on the player's horizon. */
const SUN = new THREE.Vector3(-9.5, 8.6, 13.5).normalize();
const SHADOW_HALF = 15;

/** The opening shot, held until the visitor first moves. Positions are relative to the player. */
const OPENING = { target: new THREE.Vector3(1.3, 2.1, -2.8), distance: 11.2, fov: 34 };
const FOLLOW = { height: 1.35, distance: 4.4, fov: 46 };
const SPAWN = { x: -0.55, z: 1.25 };
/** /tapri#park and so on start you there instead: district, x, z, heading. */
const LINKS: Record<string, [number, number, number, number]> = {
  market: [MARKET, -10.2, 0.4, 1.57],
  oldtown: [OLD_TOWN, 5.5, 1.6, -0.75],
  park: [PARK, 0.9, 14.3, 3.4],
  seaside: [SEASIDE, 12.5, 1.8, -1.9],
  hill: [HILL, 4.4, -2.9, 3.5],
};
const ARRIVAL_SECONDS = 4.2;
/** How far off centre the waiting planet hangs, leaving room for the title: sideways on wide screens, down on tall ones. */
const ASIDE = 24, BELOW = 3;
/** How much running a crash could cost. Leaving the page normally costs nothing. */
const SAVE_SECONDS = 2;

/** Whose head the speech bubble is over, if anyone's, and where its tail should point, in pixels. */
export type Bubble = { id: NpcId | null; x: number; y: number };

export type Spoken = { text: string | null; x: number; y: number };

export type Events = {
  /** The fall from space is over. */
  onArrive: () => void;
  onBegin: () => void;
  /** Someone to talk to has come within reach, or left it. */
  onNear: (id: NpcId | null) => void;
  /** The player has settled in another district, by index. Also once on landing. */
  onPlace: (district: number) => void;
  /** With what they say first, which depends on what they know about you. */
  onTalk: (id: NpcId | null, opening?: Opening) => void;
  /** Somebody says something in passing. Every frame, always with the same object; no text means silence. */
  onRemark: (remark: Readonly<Spoken>) => void;
  /** Every frame, always with the same object. */
  onBubble: (bubble: Readonly<Bubble>) => void;
};
export type World = { /** Leaves the title for the street. */ enter: () => void; /** There is a saved place to go back to. */ returning: boolean; /** Came by a link, so there was no title. */ landed: boolean; talk: () => void; /** `rudely`: walked off before the end. */ endTalk: (rudely?: boolean) => void; fly: (on: boolean) => void; sound: (on: boolean) => void; volumes: (volumes: Volumes) => void; map: MapFace[]; whereabouts: () => Whereabouts | undefined; /** Forgets where the visitor was and begins again from space. */ restart: () => void; /** What the hoarding says. */ rename: (name: string) => void; dispose: () => void };

/** Builds the planet inside `host`. */
export async function start(host: HTMLElement, signFont: string, isCancelled: () => boolean, events: Events): Promise<World> {
  // Signs are drawn to canvas, so the font must be ready first. A missing font is not fatal.
  await document.fonts.load(`64px ${signFont}`, SIGN_SAMPLE).catch(() => undefined);
  if (isCancelled()) return { enter() {}, returning: false, landed: false, talk() {}, endTalk() {}, fly() {}, sound() {}, volumes() {}, map: [], whereabouts: () => undefined, restart() {}, rename() {}, dispose() {} };

  const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  host.append(canvas);
  canvas.style.touchAction = "none";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(OPENING.fov, 1, 0.12, 320);

  const sun = new THREE.DirectionalLight("#ffffff", 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -SHADOW_HALF, right: SHADOW_HALF, top: SHADOW_HALF, bottom: -SHADOW_HALF, near: 1, far: 75 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);

  const sunward = SUN.clone();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), skyMaterial(sunward));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  // The planet
  const planet = new THREE.Group();
  planet.position.y = -R;
  scene.add(planet);
  const earth = new THREE.Mesh(paint(new THREE.IcosahedronGeometry(R, 48), "#d39a6a", 0), toon({ defines: { EARTH: "" } }));
  earth.receiveShadow = true;
  planet.add(earth);

  const sites = districts.map((_, i) => new Site(i, signFont));
  const { lamp, updates } = buildWorld(sites);
  const map = drawMap(sites);
  const characters = toon();
  const people = createPeople(sites, characters);
  const crowd = createCrowd(sites, planet, toon({ dissolve: true }));
  const pigeons = createPigeons(characters);
  scene.add(pigeons.object);
  sites.forEach((site) => planet.add(site.finish()));

  const hideBeyondHorizon = createHorizon(sites.flatMap((site) => site.still));

  const solids = sites.map((s) => s.solids);
  const cameraSolids = sites.map((s) => [...s.solids.filter((b) => b.top > 1.5 && Math.min(b.hx, b.hz) > 0.22), ...s.overhead]);

  const link = LINKS[window.location.hash.slice(1)];
  // A link is only for getting here. Left in the address it would undo the saved place on every reload.
  if (link) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  const saved = link ? null : recall();
  const [district, x, z, turn] = link ?? [TAPRI, SPAWN.x, SPAWN.z, Math.PI];
  const heading = saved?.heading ?? turn;
  const spawn = saved?.p ?? toPlanet(district, x, z);
  if (saved) planet.quaternion.copy(saved.rolled);
  else planet.quaternion.copy(orient(district, x, z)).invert();
  planet.updateMatrixWorld(true);
  const sound = createSound();
  const spray = createSpray(), drift = new THREE.Vector3(), inverse = new THREE.Quaternion();
  const player = createPlayer(characters, solids, planet, spawn, heading, (weight) => sound.step(player.position, weight), (at, force, foot) => {
    spray.splash(planet.worldToLocal(at), force, drift.copy(player.moved).setLength(player.speed).applyQuaternion(inverse.copy(planet.quaternion).invert()), !foot);
    if (!foot && force <= 1) sound.step(player.position, 0.5);
  });
  const ripples = createRipples();
  scene.add(player.object, ripples.object);
  planet.add(spray.object);

  // "You are here", for finding yourself from the air
  const pin = new Kit().tube(0.62, 0.06, 1.3, "#c8453c", { at: [0, 0.65, 0] }).tube(0.3, 0.3, 0.12, "#fbe6c6", { at: [0, 1.32, 0] }).mesh(characters);
  pin.castShadow = false;
  pin.visible = false;
  scene.add(pin);
  const drone = createDrone();

  // The scooter's seat is a little behind its centre.
  const seatX = SCOOTER.x + Math.cos(SCOOTER.turn) * 0.4;
  const seatZ = SCOOTER.z - Math.sin(SCOOTER.turn) * 0.4;
  const cat = createCat(characters, solids, { p: toPlanet(TAPRI, seatX, seatZ, 0.875), q: orient(TAPRI, seatX, seatZ, SCOOTER.turn) }, (p, along) => spray.splash(p, 0.3, along), saved?.cat);
  const ball = createBall(characters, solids, toPlanet(TAPRI, 3.4, 9.2));
  planet.add(cat.object, cat.loot, ball.object);
  const memory = createMemory();
  const notice = createNotice(memory, player, crowd.neighbours, people);
  const lull = createLull(player, cat, planet);

  const pipeline = new InkPipeline(renderer);

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const facing = saved?.yaw ?? heading + Math.PI;
  const view = { yaw: facing, pitch: 0.2, yawTo: facing, pitchTo: 0.2, distance: FOLLOW.distance, sinceLook: 10 };
  const focus = new THREE.Vector3(0, FOLLOW.height, 0);
  let begun = false;
  let waiting = !link; // behind the title, out in space
  let blend = link || saved ? 1 : 0; // 0 = opening shot, 1 = following
  let arrival = calm.matches || link ? 1 : 0; // 0 = out in space, 1 = on the street
  let openingDistance = OPENING.distance;
  let followDistance = FOLLOW.distance;
  let afloat = 0; // eases to 1 while swimming
  let chatting = 0; // eases to 1 during a conversation
  let time = 0;
  let near: NpcId | null = null;
  let place = -1, sinceBorder = 0;
  let talkingTo: NpcId | null = null;

  const begin = () => {
    if (begun) return;
    begun = true;
    events.onBegin();
  };

  let sinceSave = 0, leaving = false;
  const save = () => {
    sinceSave = 0;
    // Until the first step there is nothing to come back to.
    if (begun && !leaving) keep({ p: player.position, rolled: planet.quaternion, heading: player.heading, yaw: view.yawTo, cat: cat.saved });
  };
  // Phones often close a page without telling it, but they do hide it first.
  const onHide = () => void (document.visibilityState === "hidden" && save());
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", save);

  const fly = (on: boolean) => {
    if (on === drone.flying || talkingTo || arrival < 1) return;
    begin();
    if (on) drone.launch(view.yaw);
    else drone.land();
    input.flying = on;
  };
  const enter = () => {
    if (!waiting) return;
    waiting = false;
    input.enabled = true;
    if (saved) begin();
    if (arrival === 1) events.onArrive();
  };
  const talk = () => {
    if (!near || talkingTo || drone.airborne) return;
    begin();
    talkingTo = near;
    input.enabled = false;
    events.onTalk(talkingTo, openingFor(talkingTo, memory));
  };
  const endTalk = (rudely = false) => {
    if (!talkingTo) return;
    memory.meet(talkingTo);
    if (rudely) memory.did("rude", "", [talkingTo]);
    talkingTo = null;
    input.enabled = true;
    view.sinceLook = 0;
    events.onTalk(null);
  };

  const raycaster = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const pointsAt = (target: THREE.Vector3, height: number, radius: number) =>
    raycaster.ray.distanceToPoint(planet.localToWorld(spot.copy(target).setLength(target.length() + height))) < radius;

  const input = createInput(host, canvas, {
    look(dx, dy) {
      if (drone.flying) return drone.drag(dx, dy, camera.fov, host.clientHeight);
      begin();
      view.sinceLook = 0;
      view.yawTo -= dx * 0.005;
      view.pitchTo = THREE.MathUtils.clamp(view.pitchTo + dy * 0.004, -0.12, 1.1);
    },
    zoom: drone.zoom,
    jump() {
      if (drone.airborne) return;
      begin();
      player.jump();
    },
    tap(x, y) {
      if (drone.airborne) return;
      const box = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), camera);
      if (pointsAt(cat.object.position, 0.18, 0.32)) lull.pet(time);
      else if (near && pointsAt(people.get(near).position, 1, 0.7)) talk();
    },
    action() {
      if (drone.airborne) return;
      if (near) talk();
      else if (cat.object.position.distanceTo(player.position) < 2.2) lull.pet(time);
    },
  });

  const resize = () => {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    const ratio = Math.min(window.devicePixelRatio, 1.75);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    // Tall screens step back so there's still something to see either side.
    const narrow = Math.max(1, Math.min(1.75, 1.25 / camera.aspect));
    openingDistance = OPENING.distance * narrow;
    followDistance = FOLLOW.distance * Math.min(narrow, 1.25);
    drone.fit(FOLLOW.fov, camera.aspect);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    world.uResolution.value.set(w, h);
    pipeline.setSize(w, h);
  };

  const probe = new THREE.Vector3();
  /** How far the camera can back away before something is in the way. */
  const room = (direction: THREE.Vector3, max: number) => {
    inverse.copy(planet.quaternion).invert();
    for (let d = 0.3; d < max; d += 0.15) {
      probe.copy(focus).addScaledVector(direction, d).sub(planet.position).applyQuaternion(inverse);
      const k = districtAt(probe);
      const flat = toFlat(k, probe);
      if (heightAt(probe) > flat.y - 0.2 || occupied(flat.x, flat.y, flat.z, cameraSolids[k], 0.18)) return Math.max(d - 0.15, 0.3);
    }
    return max;
  };

  const direction = new THREE.Vector3();
  const openingPosition = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const space = new THREE.Vector3(), titled = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const person = new THREE.Vector3();
  const lag = new THREE.Vector3();

  // A hand-held camera never quite stops: slow drift, plus a slight lean towards the mouse.
  const sway = { yaw: 0, pitch: 0, roll: 0, amount: 1 };
  const pointer = { x: 0, y: 0, softX: 0, softY: 0, easedX: 0, easedY: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = host.getBoundingClientRect();
    pointer.x = THREE.MathUtils.clamp(((e.clientX - box.left) / box.width) * 2 - 1, -1, 1);
    pointer.y = THREE.MathUtils.clamp(((e.clientY - box.top) / box.height) * 2 - 1, -1, 1);
  };
  window.addEventListener("pointermove", onPointer);
  // Browsers only allow sound once someone has clicked, tapped or pressed a key.
  const wakers = ["pointerdown", "pointerup", "keydown"] as const;
  wakers.forEach((type) => window.addEventListener(type, sound.wake));
  const right = new THREE.Vector3();
  const updateSway = (dt: number, moving: boolean) => {
    if (calm.matches) return;
    const ease = 1 - Math.exp(-2.5 * dt);
    // Strongest at rest; walking already has movement of its own.
    sway.amount += ((moving ? 0.4 : 1) - sway.amount) * ease;
    // Smoothed twice, so the lean starts as gently as it stops.
    const soft = 1 - Math.exp(-6.3 * dt), glide = 1 - Math.exp(-3.1 * dt);
    pointer.softX += (pointer.x - pointer.softX) * soft;
    pointer.softY += (pointer.y - pointer.softY) * soft;
    pointer.easedX += (pointer.softX - pointer.easedX) * glide;
    pointer.easedY += (pointer.softY - pointer.easedY) * glide;
    // Speeds that never line up, so it doesn't look like a loop.
    sway.yaw = (Math.sin(time * 0.53) * 0.028 + Math.sin(time * 0.91 + 1.3) * 0.014) * sway.amount - pointer.easedX * 0.118;
    sway.pitch = (Math.sin(time * 0.67 + 0.6) * 0.014 + Math.sin(time * 1.13) * 0.007) * sway.amount + pointer.easedY * 0.079;
    sway.roll = (Math.sin(time * 0.41 + 2.1) * 0.006 + Math.sin(time * 0.79) * 0.003) * sway.amount;
  };

  let frames = 0;
  const updateCamera = (dt: number, moving: boolean) => {
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    view.sinceLook = input.looking ? 0 : view.sinceLook + dt;
    let wanted = followDistance;
    // Swimming, only the head is left above water, so that is what to look at.
    let aimHeight = Math.max(FOLLOW.height + player.object.position.y, 0.5);
    lag.sub(player.moved).multiplyScalar(1 - ease(12));
    let aimX = lag.x;
    let aimZ = lag.z;

    if (talkingTo) {
      // Stand off to one side with both people in frame.
      planet.localToWorld(person.copy(people.get(talkingTo).position));
      const angle = Math.atan2(person.x, person.z);
      player.face(angle, dt);
      view.yawTo = turnTowards(view.yawTo, angle + Math.PI - 0.7, ease(5));
      view.pitchTo += (0.16 - view.pitchTo) * ease(5);
      aimX = person.x * 0.5;
      aimZ = person.z * 0.5;
      aimHeight -= 0.05;
      wanted = 4.5 * Math.min(1.35, Math.max(1, 1.1 / camera.aspect));
    } else if (moving && view.sinceLook > 1.2) {
      // Drift behind the player, unless they're walking straight at the camera.
      const behind = player.heading + Math.PI;
      const off = Math.abs(Math.atan2(Math.sin(behind - view.yawTo), Math.cos(behind - view.yawTo)));
      if (off < 2.5) view.yawTo = turnTowards(view.yawTo, behind, ease(0.9 * Math.min(player.speed / 2.5, 1.6)));
    }
    else if (begun && lull.busy && view.sinceLook > 5 && !calm.matches) {
      // Nobody at the controls: wander round to see what the player is up to.
      view.yawTo = turnTowards(view.yawTo, player.heading + 0.75, ease(0.45));
    }
    view.yaw += (view.yawTo - view.yaw) * ease(14);
    view.pitch += (view.pitchTo - view.pitch) * ease(14);
    focus.x += (aimX - focus.x) * ease(10);
    focus.z += (aimZ - focus.z) * ease(10);
    focus.y += (aimHeight - focus.y) * ease(6);

    updateSway(dt, moving);
    // A little higher over the water, where a swimmer is easier to see.
    afloat += (player.swim - afloat) * ease(1.8);
    const lookYaw = view.yaw + sway.yaw, lookPitch = view.pitch + sway.pitch + afloat * 0.17;
    direction.set(Math.sin(lookYaw) * Math.cos(lookPitch), Math.sin(lookPitch), Math.cos(lookYaw) * Math.cos(lookPitch));
    const free = room(direction, wanted);
    // Pull in fast so walls never cover the view; ease back out slowly.
    view.distance += (free - view.distance) * ease(free < view.distance ? 30 : 3);

    if (begun && arrival === 1 && blend < 1) blend = Math.min(1, blend + dt / 1.6);
    const t = blend * blend * (3 - 2 * blend);
    const yaw = 0.08 + sway.yaw * 0.7;
    openingPosition.set(Math.sin(yaw), 0.09 + sway.pitch * 0.7, Math.cos(yaw)).multiplyScalar(openingDistance).add(OPENING.target);
    camera.position.copy(focus).addScaledVector(direction, view.distance).lerp(openingPosition, 1 - t);
    lookTarget.lerpVectors(OPENING.target, focus, t);

    // Tip the camera down a little, lifting both people clear of the dialogue box.
    chatting += ((talkingTo ? 1 : 0) - chatting) * ease(5);
    lookTarget.y -= chatting * (camera.aspect < 1 ? 0.95 : 0.72);

    let away = 0; // 1 = still out in space
    if (arrival < 1) {
      // Fall towards the planet from space.
      if (!waiting) arrival = Math.min(1, arrival + dt / (begun ? ARRIVAL_SECONDS * 0.35 : ARRIVAL_SECONDS));
      const far = 1 - arrival;
      const e = far * far * far * (far * (far * 6 - 15) + 10);
      away = e;
      const wide = Math.max(1, 1.1 / camera.aspect);
      space.set(46 * wide, 32 * wide, 108 * wide).applyAxisAngle(UP, calm.matches ? 0 : Math.sin(time * 0.16) * 0.5);
      camera.position.lerp(space, e);
      const tall = camera.aspect < 1;
      titled.set(space.z, 0, -space.x).setLength(tall ? 0 : -ASIDE * Math.min(1, camera.aspect - 0.7)).add(planet.position);
      if (tall) titled.y += BELOW;
      lookTarget.lerp(titled, e);
      world.uFogAmount.value = 1 - Math.min(1, e * 6);
      if (arrival === 1) events.onArrive();
    } else {
      world.uFogAmount.value = 1;
      // Stay above ground, which falls away with distance here.
      probe.copy(camera.position).sub(planet.position);
      if (probe.length() < R + 0.25) camera.position.copy(probe.setLength(R + 0.25)).add(planet.position);
    }
    const { blend: aloft, direction: sunNow } = drone.update(dt, calm.matches, planet.position, camera.position, lookTarget, camera.up, SUN);
    if (aloft > 0) world.uFogAmount.value = 1 - Math.min(1, aloft * 3);
    camera.lookAt(lookTarget);
    camera.rotateZ(sway.roll * (1 - aloft));
    camera.near = THREE.MathUtils.lerp(0.12, 2, aloft);
    camera.fov = THREE.MathUtils.lerp(OPENING.fov, FOLLOW.fov, t * (1 - away));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    // With a wall right behind, the camera ends up inside the player's head.
    player.object.visible = camera.position.distanceTo(focus) > 0.65 || talkingTo !== null || aloft > 0;
    sun.target.position.set(1 - t, 0.5, -2 * (1 - t));
    // From the air, shadows have to cover everything in view and not just the street.
    sun.target.position.lerp(planet.position, aloft);
    sunward.copy(sunNow);
    sun.position.copy(sun.target.position).addScaledVector(sunward, 38 + aloft * 22);
    const half = THREE.MathUtils.lerp(SHADOW_HALF, R + 11, aloft);
    if (half !== sun.shadow.camera.right) {
      Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 75 + aloft * 30 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = 0.03 + aloft * 0.05;
    }
    // Shadows for the whole planet are the costly part, and nobody can tell from here if they are two frames old.
    renderer.shadowMap.autoUpdate = aloft < 1;
    if (aloft === 1 && ++frames % 3 === 0) renderer.shadowMap.needsUpdate = true;
    pin.visible = aloft > 0.4;
    if (pin.visible) {
      const size = camera.position.distanceTo(player.object.position) * 0.022 * Math.min(1, (aloft - 0.4) * 4);
      pin.scale.setScalar(Math.max(size, 0.01));
      pin.position.copy(player.object.position);
      // Clear of the treetops
      pin.position.y += 7.5 + (calm.matches ? 0 : Math.sin(time * 3) * 0.25);
    }
  };

  // A bubble over whoever is close enough to talk to
  const spoken: Spoken = { text: null, x: 0, y: 0 };
  const bubble: Bubble = { id: null, x: 0, y: 0 };
  const updateBubble = () => {
    bubble.id = null;
    // Not while they are saying something out loud anyway.
    if (near && !talkingTo && !drone.airborne && notice.remark?.head !== people.get(near).person.head) {
      people.get(near).person.head.getWorldPosition(probe);
      // Up is away from the middle of the planet.
      probe.addScaledVector(direction.copy(probe).sub(planet.position).normalize(), 0.52).project(camera);
      if (probe.z < 1 && Math.abs(probe.x) < 1.05 && probe.y > -1.1 && probe.y < 1.3) {
        bubble.id = near;
        bubble.x = (probe.x * 0.5 + 0.5) * host.clientWidth;
        // Up close the head can be at the very top; the bubble stays on the screen.
        bubble.y = Math.max((0.5 - probe.y * 0.5) * host.clientHeight, 72);
      }
    }
    events.onBubble(bubble);

    spoken.text = null;
    if (notice.remark) {
      notice.remark.head.getWorldPosition(probe);
      probe.addScaledVector(direction.copy(probe).sub(planet.position).normalize(), 0.42);
      // Which side it comes from, for a voice from behind the camera
      const side = Math.sign(direction.copy(probe).applyMatrix4(camera.matrixWorldInverse).x) || 1;
      probe.project(camera);
      spoken.text = notice.remark.text;
      if (probe.z < 1 && Math.abs(probe.x) < 1.1 && Math.abs(probe.y) < 1.3) {
        spoken.x = (probe.x * 0.5 + 0.5) * host.clientWidth;
        spoken.y = Math.max((0.5 - probe.y * 0.5) * host.clientHeight, 96);
      } else {
        // Out of sight, so it is heard at the edge of the screen. The bubble keeps itself from going over.
        spoken.x = side > 0 ? host.clientWidth : 0;
        spoken.y = host.clientHeight * 0.42;
      }
    }
    events.onRemark(spoken);
  };

  /** Shows what a click would do: turn the view, or reach for the cat or whoever is close enough to talk to. */
  const updateCursor = () => {
    let cursor = "";
    if (input.looking) cursor = "drag";
    else if (!drone.airborne && !talkingTo && arrival === 1) {
      raycaster.setFromCamera(spotOnScreen.set(pointer.x, -pointer.y), camera);
      if (pointsAt(cat.object.position, 0.18, 0.32) || (near && pointsAt(people.get(near).position, 1, 0.7))) cursor = "paw";
    }
    if (canvas.dataset.cursor !== cursor) canvas.dataset.cursor = cursor;
  };
  const spotOnScreen = new THREE.Vector2();

  const clock = new THREE.Clock();
  const still = { x: 0, y: 0, fast: false };
  const ahead = new THREE.Vector3();
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    world.uTime.value = time;

    const wish = talkingTo || arrival < 0.98 || drone.airborne ? still : input.read();
    const moving = wish.x !== 0 || wish.y !== 0;
    if (drone.flying) {
      const to = input.read();
      const speed = (to.fast ? 1.5 : 0.75) * dt;
      drone.fly(to.x * speed, to.y * speed);
      drone.zoom(Math.exp(input.climb * 1.4 * dt));
    }
    if (moving) begin();
    const sin = Math.sin(view.yaw);
    const cos = Math.cos(view.yaw);
    lull.update(!moving && player.grounded && player.position.length() > R - 0.1 && player.speed < 0.4 && !talkingTo && arrival === 1 && !drone.airborne && !input.looking, dt);
    player.update({ x: (wish.x * cos - wish.y * sin) * RUN, z: (-wish.x * sin - wish.y * cos) * RUN }, talkingTo ? 1 : 0, time, dt);
    spray.update(dt);
    ripples.update(player.position, player.speed, player.swim);
    ahead.set(Math.sin(player.heading), 0, Math.cos(player.heading)).applyQuaternion(inverse.copy(planet.quaternion).invert());
    cat.update({ player: player.position, playerSpeed: player.speed, ahead, ball }, time, dt);
    ball.update(player.position, player.speed, dt);
    notice.update(arrival === 1 && !waiting && !drone.airborne && !talkingTo, moving, cat.awake, time, dt);
    people.update(player.position, talkingTo, time, dt);
    crowd.update(player.position, planet.worldToLocal(probe.copy(camera.position)), time, dt, drone.airborne);
    pigeons.update(view.yaw + Math.PI, time, dt);
    updates.forEach((update) => update(time));
    lamp.getWorldPosition(world.uLamp.value);

    const reachable = arrival === 1 && !waiting && !drone.airborne ? (people.near(player.position)?.id ?? null) : null;
    if (reachable !== near && !talkingTo) {
      near = reachable;
      events.onNear(near);
    }
    // Half a second in, so running along a border doesn't call out both names over and over.
    const here = districtAt(player.position);
    sinceBorder = here === place ? 0 : sinceBorder + dt;
    if (arrival === 1 && !waiting && (place < 0 || sinceBorder > 0.5) && here !== place) events.onPlace((place = here));
    updateCamera(dt, moving);
    right.setFromMatrixColumn(camera.matrixWorld, 0).applyQuaternion(inverse.copy(planet.quaternion).invert());
    sound.update({ position: player.position, right, aloft: drone.airborne ? 1 : 0, arrival, talking: talkingTo !== null }, dt);
    updateBubble();
    updateCursor();
    hideBeyondHorizon(camera.position, planet);

    // Nothing is in the way of the title shot, or of the drone.
    world.uFocus.value.set(focus.x, focus.y, focus.z, arrival < 1 || drone.airborne ? 0 : blend);
    pipeline.render(scene, camera);
    if ((sinceSave += dt) > SAVE_SECONDS) save();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  if (link) {
    events.onArrive();
    begin();
  } else input.enabled = false;
  frame();
  renderer.setAnimationLoop(frame);

  return {
    enter,
    returning: saved !== null,
    landed: Boolean(link),
    talk,
    endTalk,
    fly,
    sound: (on) => void (sound.on = on),
    volumes: (value) => void (sound.volumes = value),
    map,
    whereabouts: () => locate(player.position, player.heading, planet),
    rename: (name) => sites[TAPRI].rename?.(name),
    restart() {
      leaving = true;
      forget();
      memory.forget();
      window.location.reload();
    },
    dispose() {
      save();
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
      renderer.setAnimationLoop(null);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      wakers.forEach((type) => window.removeEventListener(type, sound.wake));
      sound.dispose();
      input.dispose();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const material = o.material as THREE.ShaderMaterial;
        (material.uniforms.uMap?.value as THREE.Texture | undefined)?.dispose();
        material.dispose();
      });
      sun.dispose();
      pipeline.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
