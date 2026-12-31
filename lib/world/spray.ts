import * as THREE from "three";
import { R } from "./planet";

const DROPS = 90, RINGS = 18;
/** Seconds a ring takes to spread and thin away. */
const FADE = 1.7;
const GRAVITY = 9;

/** Drops thrown up by hands and feet, and the rings they leave on the water. Lives in the planet's own space, so what a swimmer stirs up stays behind. */
export function createSpray() {
  const object = new THREE.Group();
  const plain = (vertexShader: string, body: string) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    vertexShader,
    // Opaque, because half-transparent pixels would upset the outlines.
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 oColor;
      layout(location = 1) out vec4 oInfo;
      varying vec2 vAt;
      varying vec2 vLife;
      varying float vDepth;
      void main() {
        ${body}
        oColor = vec4(1.0, 0.93, 0.78, 90.0);
        oInfo = vec4(1.0 / vDepth, 0.0, 0.0, 0.0);
      }`,
  });
  const place = /* glsl */ `
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;`;
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), plain(`
      varying vec2 vAt; varying vec2 vLife; varying float vDepth;
      void main() { vAt = vec2(0.0); vLife = vec2(0.0);${place} }`, ""), DROPS);
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  /** How far through its life each ring is, and a number of its own. */
  const life = new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 2).fill(1), 2);
  flat.setAttribute("aLife", life);
  const rings = new THREE.InstancedMesh(flat, plain(`
      attribute vec2 aLife;
      varying vec2 vAt; varying vec2 vLife; varying float vDepth;
      void main() { vAt = position.xz; vLife = aLife;${place} }`, /* glsl */ `
        float r = length(vAt), a = atan(vAt.y, vAt.x), left = 1.0 - vLife.x;
        float wobble = 0.05 * sin(a * 3.0 + vLife.y * 9.0) + 0.025 * sin(a * 7.0 - vLife.y * 5.0);
        float gaps = 0.55 + 0.45 * sin(a * 2.0 + vLife.y * 20.0);
        float outer = abs(r - 0.88 - wobble) - 0.055 * left * gaps;
        float inner = abs(r - 0.5 - wobble) - 0.045 * (left - 0.35) * (1.0 - gaps * 0.6);
        if (min(outer, inner) > 0.0) discard;`), RINGS);
  for (const mesh of [drops, rings]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    object.add(mesh);
  }

  const drop = Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0 }));
  const ring = Array.from({ length: RINGS }, () => ({ p: new THREE.Vector3(0, R, 0), age: FADE, size: 0 }));
  let nextDrop = 0, nextRing = 0;
  const up = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const between = (a: number, b: number) => a + Math.random() * (b - a);

  return {
    object,
    /** Something meets the water at `p`. `force` is about 1 for a hand; `along` is how fast it was moving over the surface. */
    splash(p: THREE.Vector3, force: number, along: THREE.Vector3, spread = true) {
      up.copy(p).normalize();
      for (let i = 0, n = Math.round(6 * force); i < n; i++) {
        const d = drop[(nextDrop = (nextDrop + 1) % DROPS)];
        d.v.randomDirection();
        d.v.addScaledVector(up, -d.v.dot(up)).multiplyScalar(between(0.25, 0.75) * Math.sqrt(force)).addScaledVector(up, between(0.7, 1.7) * Math.sqrt(force)).addScaledVector(along, between(0.2, 0.6));
        d.p.copy(up).multiplyScalar(R + 0.01).addScaledVector(d.v, 0.02);
        d.size = between(0.006, 0.015);
      }
      if (!spread) return;
      const r = ring[(nextRing = (nextRing + 1) % RINGS)];
      r.p.copy(up).multiplyScalar(R + 0.022);
      r.age = 0;
      r.size = 0.3 + 0.28 * force;
      life.setY(nextRing, Math.random());
    },
    update(dt: number) {
      drop.forEach((d, i) => {
        if (d.size > 0) {
          d.v.addScaledVector(up.copy(d.p).normalize(), -GRAVITY * dt);
          d.p.addScaledVector(d.v, dt);
          if (d.p.length() < R) d.size = 0;
        }
        drops.setMatrixAt(i, M.compose(d.p, Q.identity(), S.setScalar(d.size)));
      });
      ring.forEach((r, i) => {
        r.age = Math.min(FADE, r.age + dt);
        const t = r.age / FADE;
        life.setX(i, t);
        rings.setMatrixAt(i, M.compose(r.p, Q.setFromUnitVectors(Y, up.copy(r.p).normalize()), S.setScalar(t < 1 ? r.size * (0.25 + 0.75 * Math.sqrt(t)) : 0)));
      });
      drops.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = life.needsUpdate = true;
    },
  };
}
