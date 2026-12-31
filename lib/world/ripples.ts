import * as THREE from "three";
import { world } from "./materials";
import { R } from "./planet";
import { bankAt } from "./water";

/** Rings spreading over the water around someone wading, who is always at the top of the ball. */
export function createRipples() {
  const uniforms = { uTime: world.uTime, uReach: { value: 0 }, uStrength: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      varying float vDepth;
      void main() {
        vAt = position.xz;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    // Fine opaque strokes, because half-transparent pixels would upset the outlines.
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 oColor;
      layout(location = 1) out vec4 oInfo;
      varying vec2 vAt;
      varying float vDepth;
      uniform float uTime, uReach, uStrength;
      void main() {
        float r = length(vAt);
        if (r > uReach) discard;
        float phase = r * 2.4 - uTime * 0.9;
        float ring = abs(fract(phase) - 0.5) / 2.4;
        float gaps = 0.55 + 0.45 * sin(atan(vAt.y, vAt.x) * 3.0 + floor(phase) * 2.4);
        if (ring > 0.03 * uStrength * gaps * smoothstep(1.7, 0.4, r)) discard;
        oColor = vec4(1.0, 0.93, 0.78, 90.0);
        oInfo = vec4(1.0 / vDepth, 0.0, 0.0, 0.0);
      }`,
  });
  const disc = new THREE.RingGeometry(0.01, 1.7, 40, 6).rotateX(-Math.PI / 2);
  const at = disc.attributes.position;
  // Curved like the ball it lies on.
  for (let i = 0; i < at.count; i++) at.setY(i, Math.sqrt(R * R - at.getX(i) ** 2 - at.getZ(i) ** 2) - R);
  const object = new THREE.Mesh(disc, material);
  object.position.y = 0.02;
  object.visible = false;
  return {
    object,
    update(position: THREE.Vector3, speed: number, swim: number) {
      const bank = bankAt(position);
      const wet = bank < -0.1 && position.length() < R;
      object.visible = wet;
      uniforms.uReach.value = -bank;
      // Someone swimming along leaves rings behind instead; see spray.ts.
      uniforms.uStrength.value = (0.5 + Math.min(speed / 3, 1) * 0.5) * (1 - swim * Math.min(speed, 1));
    },
  };
}
