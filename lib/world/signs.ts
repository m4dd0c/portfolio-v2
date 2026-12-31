import * as THREE from "three";
import { toon } from "./materials";
import { paint, type Vec3 } from "./kit";

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, font: string) => void;

/** A hand-painted sign: drawn on a canvas, then lit like everything else. */
export function sign(
  font: string,
  width: number,
  height: number,
  place: { at: Vec3; rot?: Vec3; ink?: number },
  draw: Draw,
) {
  const canvas = document.createElement("canvas");
  const pixelsPerMetre = Math.min(512, 1024 / Math.max(width, height));
  canvas.width = Math.round(width * pixelsPerMetre);
  canvas.height = Math.round(height * pixelsPerMetre);
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const map = new THREE.CanvasTexture(canvas);
  const redraw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx, canvas.width, canvas.height, font);
    map.needsUpdate = true;
  };
  redraw();
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    paint(new THREE.PlaneGeometry(width, height), "#ffffff", place.ink ?? 0),
    toon({ defines: { SIGN: "" }, uniforms: { uMap: { value: map } }, dissolve: true }),
  );
  mesh.position.set(...place.at);
  if (place.rot) mesh.rotation.set(...place.rot);
  mesh.receiveShadow = true;
  /** For the few signs whose words change. */
  mesh.userData.redraw = redraw;
  return mesh;
}

/** Fits text to a width, so signs survive a fallback font. */
export function text(
  ctx: CanvasRenderingContext2D,
  font: string,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  maxWidth: number,
  shadow?: string,
) {
  ctx.font = `${size}px ${font}`;
  const measured = ctx.measureText(value).width;
  if (measured > maxWidth) ctx.font = `${(size * maxWidth) / measured}px ${font}`;
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(value, x + size * 0.05, y + size * 0.05);
  }
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
