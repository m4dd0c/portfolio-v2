import * as THREE from "three";
import { Kit } from "./kit";

const BIRDS = 6;
/** How far round it starts, how wide it circles, how high, how fast. */
const FLOCKS = [
  [0, 15, 5, 0.075],
  [1.05, 19, 5.6, 0.06],
  [2.1, 16, 4.4, 0.07],
  [3.15, 20, 6, 0.055],
  [4.2, 17, 4.8, 0.065],
  [5.25, 18, 5.4, 0.06],
] as const;

/**
 * Pigeons wheeling over the rooftops. The player is always at the top of the ball, so flocks that circle
 * that point, one in every direction, are in view more often than not.
 */
export function createPigeons(material: THREE.Material) {
  const object = new THREE.Group();
  // Three drawings of the wings, flicked through like a cartoon
  const poses = [0.75, 0.1, -0.5].map((lift) => {
    const kit = new Kit()
      .ball(0.085, "#8f93ad", { scale: [0.85, 0.8, 1.7] })
      .ball(0.05, "#5f7a86", { at: [0, 0.045, 0.14] })
      .cut([[-0.035, 0], [0.035, 0], [0.075, -0.17], [-0.075, -0.17]], 0.015, "#5a5a75", { at: [0, 0, -0.1], rot: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) {
      const wing: [number, number][] = [[0, 0.1], [s * 0.2, 0.12], [s * 0.42, -0.04], [s * 0.2, -0.08], [0, -0.1]];
      kit.cut(wing, 0.014, "#c5c8d8", { at: [s * 0.04, 0.03, 0], rot: [Math.PI / 2, s * lift, 0] });
    }
    return kit.mesh(material).geometry;
  });

  const flocks = FLOCKS.map(([start, wide, high, pace], f) => ({
    start, wide, high, pace,
    birds: Array.from({ length: BIRDS }, (_, i) => {
      const mesh = new THREE.Mesh(poses[0], material);
      mesh.scale.setScalar(1.75);
      mesh.rotation.order = "YXZ";
      object.add(mesh);
      // A ragged bunch behind the first one
      return { mesh, behind: i * 0.62 + ((i * 7 + f) % 3) * 0.25, aside: ((i % 2) * 2 - 1) * (0.35 + i * 0.28), beat: 8.5 + ((i * 5 + f) % 4) * 0.7 };
    }),
  }));

  return {
    object,
    update(time: number) {
      for (const { start, wide, high, pace, birds } of flocks) {
                birds.forEach(({ mesh, behind, aside, beat }, i) => {
          const angle = start + time * pace - behind / wide;
          const r = wide + aside + Math.sin(time * 0.31 + i) * 0.35 + Math.sin(angle * 3) * 1.6;
          mesh.position.set(Math.sin(angle) * r, high + Math.sin(angle * 2 + start) * 1.1 + Math.sin(time * 0.9 + i * 1.7) * 0.2, Math.cos(angle) * r);
          mesh.rotation.set(0, angle + Math.PI / 2, -0.22);
          // A burst of flapping, then a glide
          const gliding = Math.sin(time * 0.7 + i * 0.9 + start) > 0.35;
          mesh.geometry = poses[gliding ? 1 : [0, 1, 2, 1][Math.floor(time * beat + i) % 4]];
        });
      }
    },
  };
}
