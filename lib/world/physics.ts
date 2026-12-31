/**
 * Small, dependency-free collision for a mostly flat world.
 * Solids are upright boxes that may be turned around the y axis. A mover is an
 * upright cylinder: it slides along sides, steps up kerbs and lands on tops.
 */
export type Solid = {
  x: number;
  z: number;
  /** Half sizes. */
  hx: number;
  hz: number;
  top: number;
  bottom: number;
  cos: number;
  sin: number;
};

export type Body = { x: number; y: number; z: number; vy: number; grounded: boolean };

export const STEP = 0.28;
const GRAVITY = 15;
/** Rock higher than this is out of bounds: patient feet find a way round any slope. */
const SUMMIT = 5;

export function solid(x: number, z: number, width: number, depth: number, top: number, turn = 0, bottom = 0): Solid {
  return { x, z, hx: width / 2, hz: depth / 2, top, bottom, cos: Math.cos(turn), sin: Math.sin(turn) };
}

/** World offset to the box's own axes, matching three.js rotation.y. */
const toLocal = (s: Solid, dx: number, dz: number) => [dx * s.cos - dz * s.sin, dx * s.sin + dz * s.cos] as const;
const toWorld = (s: Solid, lx: number, lz: number) => [lx * s.cos + lz * s.sin, -lx * s.sin + lz * s.cos] as const;

/** Pushes a circle out of anything too tall to step on. Returns the push direction, if any. */
export function pushOut(p: { x: number; y: number; z: number }, radius: number, height: number, solids: Solid[]) {
  let nx = 0;
  let nz = 0;
  for (const s of solids) {
    if (s.top <= p.y + STEP || s.bottom >= p.y + height) continue;
    const [lx, lz] = toLocal(s, p.x - s.x, p.z - s.z);
    const cx = Math.max(-s.hx, Math.min(s.hx, lx));
    const cz = Math.max(-s.hz, Math.min(s.hz, lz));
    const dx = lx - cx;
    const dz = lz - cz;
    const distance = Math.hypot(dx, dz);
    if (distance >= radius) continue;
    let ox: number;
    let oz: number;
    if (distance > 1e-6) {
      ox = (dx / distance) * (radius - distance);
      oz = (dz / distance) * (radius - distance);
    } else if (s.hx - Math.abs(lx) < s.hz - Math.abs(lz)) {
      // Centre is inside: leave through the nearest side.
      ox = (Math.sign(lx) || 1) * (s.hx - Math.abs(lx) + radius);
      oz = 0;
    } else {
      ox = 0;
      oz = (Math.sign(lz) || 1) * (s.hz - Math.abs(lz) + radius);
    }
    const [wx, wz] = toWorld(s, ox, oz);
    p.x += wx;
    p.z += wz;
    const length = Math.hypot(wx, wz) || 1;
    nx = wx / length;
    nz = wz / length;
  }
  return nx || nz ? { nx, nz } : null;
}

export function floorAt(x: number, y: number, z: number, solids: Solid[], margin = 0.08, ground = 0) {
  let floor = ground;
  for (const s of solids) {
    if (s.top > y + STEP || s.top <= floor) continue;
    const [lx, lz] = toLocal(s, x - s.x, z - s.z);
    if (Math.abs(lx) <= s.hx + margin && Math.abs(lz) <= s.hz + margin) floor = s.top;
  }
  return floor;
}

export function move(b: Body, vx: number, vz: number, dt: number, radius: number, height: number, solids: Solid[], ground: (x: number, z: number) => number = () => 0) {
  // Never travel further than half a radius at once, so thin walls can't be skipped.
  const steps = Math.max(1, Math.ceil((Math.hypot(vx, vz) * dt) / (radius * 0.5)));
  const slopeAt = (x: number, z: number) => ({ gx: (ground(x + 0.06, z) - ground(x - 0.06, z)) / 0.12, gz: (ground(x, z + 0.06) - ground(x, z - 0.06)) / 0.12 });
  for (let i = 0; i < steps; i++) {
    const x = b.x, z = b.z;
    let dx = (vx * dt) / steps, dz = (vz * dt) / steps;
    const tooSteep = () => {
      const height = ground(x + dx, z + dz);
      return height > SUMMIT || (height > 0.3 && height - b.y > 0.03 + 1.5 * Math.hypot(dx, dz));
    };
    if (tooSteep()) {
      // A cliff: keep only the part of the step that runs along it.
      const { gx, gz } = slopeAt(x + dx, z + dz);
      const into = (dx * gx + dz * gz) / (gx * gx + gz * gz || 1);
      dx -= into * gx;
      dz -= into * gz;
      if (tooSteep()) dx = dz = 0;
    }
    b.x += dx;
    b.z += dz;
    // Twice, so corners where two boxes meet settle.
    pushOut(b, radius, height, solids);
    pushOut(b, radius, height, solids);
  }
  const floor = floorAt(b.x, b.y, b.z, solids, undefined, ground(b.x, b.z));
  if (!(b.grounded && b.vy <= 0 && b.y - floor <= STEP)) {
    b.vy -= GRAVITY * dt;
    b.y += b.vy * dt;
    // Jumping uphill, the slope can rise faster than you do.
    if (b.y < ground(b.x, b.z)) b.y = ground(b.x, b.z);
    b.grounded = b.vy <= 0 && b.y <= floor;
    if (!b.grounded) return;
  }
  b.y = floor;
  b.vy = 0;
  if (floor <= 0.3 || floor !== ground(b.x, b.z)) return;
  const { gx, gz } = slopeAt(b.x, b.z);
  const steep = Math.hypot(gx, gz);
  if (steep <= 1.9) return;
  // Nobody can stand on a cliff face, so slide off it. There is nothing to jump from either, or you could hop all the way up.
  b.x -= (gx / steep) * 3 * dt;
  b.z -= (gz / steep) * 3 * dt;
  b.grounded = false;
}

/** Is this point inside, or within `pad` of, a solid? Keeps the camera out of walls. */
export function occupied(x: number, y: number, z: number, solids: Solid[], pad: number) {
  return solids.some((s) => {
    if (y > s.top + pad || y < s.bottom - pad) return false;
    const [lx, lz] = toLocal(s, x - s.x, z - s.z);
    return Math.abs(lx) < s.hx + pad && Math.abs(lz) < s.hz + pad;
  });
}
