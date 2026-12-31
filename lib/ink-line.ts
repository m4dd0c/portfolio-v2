/** Pen strokes of uneven length, so an outline reads as drawn and not as a ruled dotted line. */
export const DASHES = "19 6.5 12 6 27 7 9 6";

/**
 * A closed, slightly unsteady outline around a w × h box, starting at the middle of its bottom edge.
 * `seed` changes the hand that drew it. `tail` is the length of a speech bubble's tail, if it has one.
 */
export function inkPath(w: number, h: number, radius: number, seed: number, tail = 0) {
  const r = Math.min(radius, w / 2, h / 2);
  const flat = w - 2 * r, side = h - 2 * r, bend = (Math.PI / 2) * r;
  const length = 2 * (flat + side) + 4 * bend;
  const wobble = Math.min(1.5, h / 32);

  const at = (s: number): [number, number] => {
    const t = (s / length) * Math.PI * 2;
    const off = (Math.sin(t * 3 + seed * 1.7) * 0.6 + Math.sin(t * 5 + seed * 4.1) * 0.5 + Math.sin(t * 8 + seed * 2.3) * 0.25) * wobble;
    const corner = (cx: number, cy: number, from: number, d: number): [number, number] => {
      const a = from + (d / bend) * (Math.PI / 2);
      return [cx + Math.cos(a) * (r + off), cy + Math.sin(a) * (r + off)];
    };
    let d = s;
    if (d < flat / 2) return [w / 2 - d, h + off];
    if ((d -= flat / 2) < bend) return corner(r, h - r, Math.PI / 2, d);
    if ((d -= bend) < side) return [-off, h - r - d];
    if ((d -= side) < bend) return corner(r, r, Math.PI, d);
    if ((d -= bend) < flat) return [r + d, -off];
    if ((d -= flat) < bend) return corner(w - r, r, -Math.PI / 2, d);
    if ((d -= bend) < side) return [w + off, r + d];
    if ((d -= side) < bend) return corner(w - r, h - r, 0, d);
    return [w - r - (d - bend), h + off];
  };

  const gap = tail ? Math.min(8, flat / 2 + 2) : 0;
  const steps = Math.max(12, Math.round(length / 14));
  const points = Array.from({ length: steps + (tail ? 1 : 0) }, (_, i) => at(gap + ((length - 2 * gap) * i) / steps));
  const n = points.length;
  const p = (i: number) => (tail ? points[Math.max(0, Math.min(n - 1, i))] : points[(i + n) % n]);
  const f = (v: number) => v.toFixed(1);

  // A smooth curve through every point
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < (tail ? n - 1 : n); i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  if (tail) d += `Q${f(w / 2 + 4)} ${f(h + tail * 0.6)} ${f(w / 2 - 2)} ${f(h + tail)}Q${f(w / 2 - 5)} ${f(h + tail * 0.5)} ${f(points[0][0])} ${f(points[0][1])}`;
  return `${d}Z`;
}
