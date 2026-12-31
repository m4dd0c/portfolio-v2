/** Pen strokes of uneven length, so an outline reads as drawn and not as a ruled dotted line. */
export const DASHES = "19 6.5 12 6 27 7 9 6";

/**
 * A piece of card around a w × h box, cut by hand: sharp corners, and no two sides quite parallel.
 * `seed` changes the hand that cut it. `tail` is the length of a speech bubble's tail, if it has one.
 * `line` is the same outline for the pen. It sets off from every corner, so dashes never leave one open.
 */
export function cutCard(w: number, h: number, seed: number, tail = 0) {
  const slip = Math.min(3.5, h * 0.07);
  const off = (n: number) => Math.sin(seed * 12.9 + n * 4.7) * slip;
  const corners = [[off(1), off(2)], [w + off(3), off(4)], [w + off(5), h + off(6)], [off(7), h + off(8)]];
  const between = ([ax, ay]: number[], [bx, by]: number[], t: number) => [ax + (bx - ax) * t, ay + (by - ay) * t];
  const f = ([x, y]: number[]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  const [a, b, c, d] = corners;
  const mouth = tail ? [between(c, d, 0.5 - 9 / w), [w / 2 - 3, h + tail], between(c, d, 0.5 + 5 / w)] : [];
  const shape = `M${[a, b, c, ...mouth, d].map(f).join("L")}Z`;

  const sides: number[][][] = [[a, b], [b, c], [d, a]];
  if (tail) sides.push([c, mouth[0]], [mouth[0], mouth[1]], [mouth[1], mouth[2]], [mouth[2], d]);
  else sides.push([c, d]);
  const line = sides.map(([from, to]) => {
    const middle = f(between(from, to, 0.5));
    return `M${f(from)}L${middle}M${f(to)}L${middle}`;
  }).join("");
  return { shape, line };
}
