import * as THREE from "three";
import { deckAt } from "./land";
import { HILL, R, toFlat } from "./planet";
import { inland, seaAt } from "./shore";
import { WALL } from "./water";

const COLUMNS = 28;
const HALF_WIDTH = 2.1;
const HEIGHT = 1.9;
/** Metres from the wall at which it starts to show. */
const SHOWS = 1.1;

/**
 * The wall that keeps everyone out of the sea. You see straight through it: only a few pen strokes
 * appear where you are about to touch it, and vanish as you walk off. Lives in the planet's own space.
 */
export function createSeaWall() {
  const geometry = new THREE.PlaneGeometry(1, 1, COLUMNS, 1);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const along = new Float32Array(position.count);
  geometry.setAttribute("aAlong", new THREE.BufferAttribute(along, 1));
  const uniforms = { uNear: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aAlong;
      varying vec3 vP;
      varying vec2 vAt;
      varying float vDepth;
      void main() {
        vP = position;
        vAt = vec2(aAlong, uv.y * ${HEIGHT.toFixed(2)});
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 oColor;
      layout(location = 1) out vec4 oInfo;
      varying vec3 vP;
      varying vec2 vAt;
      varying float vDepth;
      uniform float uNear;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        // Slanted strokes in rows. The pattern belongs to the ball, so it stays put while you slide along.
        vec3 on = normalize(vP) * ${R.toFixed(1)};
        float row = floor(vAt.y / 0.34);
        float across = (on.x + on.y * 0.9 - on.z * 0.35) * 2.6 + vAt.y * 0.9 + row * 0.37;
        float pick = hash(vec2(floor(across), row));
        vec2 cell = vec2(fract(across) - 0.5, fract(vAt.y / 0.34) - 0.5);
        float middle = length(vec2(vAt.x / 1.75, (vAt.y - 0.95) / 1.0));
        float show = uNear * (1.0 - smoothstep(0.25, 1.0, middle));
        float half_ = (0.12 + 0.3 * pick) * smoothstep(0.0, 0.5, show);
        if (pick < 0.25 || abs(cell.y) > half_ || abs(cell.x) > 0.045 * smoothstep(half_ + 0.02, half_ * 0.5, abs(cell.y))) discard;
        oColor = vec4(1.0, 0.93, 0.78, 90.0);
        oInfo = vec4(1.0 / vDepth, 0.0, 0.0, 0.0);
      }`,
  });
  const object = new THREE.Mesh(geometry, material);
  object.frustumCulled = false;
  object.visible = false;

  const back = new THREE.Vector3(), side = new THREE.Vector3(), foot = new THREE.Vector3(), p = new THREE.Vector3();
  return {
    object,
    update(player: THREE.Vector3) {
      const away = seaAt(player) - WALL;
      const flat = player.x < -0.2 * R ? toFlat(HILL, player) : null;
      object.visible = away < SHOWS && !(flat && deckAt(flat.x, flat.z) > 0);
      if (!object.visible) return;
      uniforms.uNear.value = THREE.MathUtils.smoothstep(SHOWS - away, 0, SHOWS * 0.8);
      inland(player, back, seaAt);
      foot.copy(player).addScaledVector(back, -away).setLength(R);
      side.crossVectors(foot, back).normalize();
      for (let i = 0; i <= COLUMNS; i++) {
        const d = ((i / COLUMNS) * 2 - 1) * HALF_WIDTH;
        p.copy(foot).addScaledVector(side, d).setLength(R);
        // Follow the curve of the shore.
        for (let n = 0; n < 2; n++) p.addScaledVector(back, THREE.MathUtils.clamp(WALL - seaAt(p), -0.8, 0.8)).setLength(R);
        along[i] = along[i + COLUMNS + 1] = d;
        p.setLength(R + HEIGHT);
        position.setXYZ(i, p.x, p.y, p.z);
        p.setLength(R);
        position.setXYZ(i + COLUMNS + 1, p.x, p.y, p.z);
      }
      position.needsUpdate = true;
      geometry.attributes.aAlong.needsUpdate = true;
    },
  };
}
