import { soma } from "../solids.js";
// Exact cover of 27 cells. Only proper rotations are allowed.
const axes = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const dirs = axes.flatMap((p) => [p, p.map((x) => -x)]);
const cross = ([x, y, z], [a, b, c]) => [
  y * c - z * b,
  z * a - x * c,
  x * b - y * a,
];
export function transform([a, b, c, o], p) {
  return o.map((x, i) => x + a[i] * p[0] + b[i] * p[1] + c[i] * p[2]);
}
const choices = soma.map((cells) => {
  const result = new Map();
  for (const x of dirs)
    for (const y of dirs) {
      const z = cross(x, y);
      if (!z.some(Boolean)) continue;
      const basis = [x, y, z, [0, 0, 0]];
      const rotated = cells.map((p) =>
        transform(
          basis,
          p.map((x) => x + 0.5),
        ),
      );
      const start = axes.map(
        (_, i) => 0.5 - Math.min(...rotated.map((p) => p[i])),
      );
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++)
          for (let c = 0; c < 3; c++) {
            const offset = [a, b, c].map((x, i) => x + start[i]);
            const placed = rotated.map((p) =>
              p.map((x, i) => x + offset[i] - 0.5),
            );
            if (placed.flat().some((x) => x > 2)) continue;
            let mask = 0;
            for (const [u, v, w] of placed) mask |= 1 << (u + 3 * v + 9 * w);
            result.set(mask, [x, y, z, offset]);
          }
    }
  return result;
});
function solve(i, mask) {
  if (i === 7) return [];
  for (const [bits, t] of choices[i])
    if (!(bits & mask)) {
      const rest = solve(i + 1, mask | bits);
      if (rest) return [t, ...rest];
    }
}
console.log(JSON.stringify(solve(0, 0)));
