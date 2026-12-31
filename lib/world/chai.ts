import * as THREE from "three";
import { Kit } from "./kit";
import { pouring } from "./motion";
import type { createPerson } from "./person";

const CHAI = "#b8703a", STEEL = "#c9c6cf", DARK = "#33222e";

/** The high pour: a pan in one hand, a glass in the other, and the chai in between. */
export function createChai(material: THREE.Material, person: ReturnType<typeof createPerson>) {
  const pan = new Kit()
    .tube(0.1, 0.085, 0.13, STEEL, { at: [-0.19, 0, 0.03] })
    .tube(0.088, 0.088, 0.01, CHAI, { at: [-0.19, 0.062, 0.03], ink: 0.4 })
    .line([[0.01, 0.01, 0], [-0.1, 0.03, 0.02]], 0.015, DARK)
    .mesh(material);
  const glass = new Kit().tube(0.05, 0.04, 0.11, CHAI, { at: [0.045, 0.03, 0.03] }).tube(0.052, 0.05, 0.03, "#f3e6cf", { at: [0.045, 0.085, 0.03], ink: 0.5 }).mesh(material);
  const stream = new Kit().tube(1, 0.8, 1, CHAI, { at: [0, 0.5, 0], ink: 0.35 }, 8).mesh(material);
  person.object.add(pan, glass, stream);
  const lip = new THREE.Vector3(), rim = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    update(time: number) {
      const { high, flowing } = pouring(time);
      person.hand(1, pan.position);
      person.hand(0, glass.position);
      const tilt = flowing ? 0.5 + high * 0.45 : 0;
      pan.rotation.z += (tilt - pan.rotation.z) * 0.18;
      glass.rotation.z = -high * 0.12;
      stream.visible = flowing && pan.rotation.z > 0.4;
      if (!stream.visible) return;
      pan.updateMatrix();
      glass.updateMatrix();
      lip.set(-0.29, 0.055, 0.03).applyMatrix4(pan.matrix);
      rim.set(0.045, 0.06, 0.03).applyMatrix4(glass.matrix);
      stream.position.copy(rim);
      lip.sub(rim);
      // A long fall draws the stream out thin.
      const width = 0.015 - high * 0.005;
      stream.scale.set(width, lip.length(), width);
      stream.quaternion.setFromUnitVectors(up, lip.normalize());
    },
  };
}
