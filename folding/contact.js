import earcut from "earcut";
import { sub, V, X, Z } from "./math.js";
const eps = 1e-6;
// Split each real outline, with its windows, in the panel's own plane.
function triangles({ points, holes, outline }) {
  const all = points.slice(),
    starts = [];
  for (const h of holes) {
    starts.push(all.length);
    all.push(...h);
  }
  let n = V();
  for (let i = 1; i < points.length - 1; i++)
    n.add(sub(points[i], points[0]).cross(sub(points[i + 1], points[0])));
  n.normalize();
  const u = n
      .clone()
      .cross(Math.abs(n.z) < 0.9 ? Z : X)
      .normalize(),
    v = n.clone().cross(u);
  const indices =
    !outline && !holes.length && points.length === 4
      ? [0, 1, 2, 0, 2, 3]
      : earcut(
          all.flatMap((p) => [p.dot(u), p.dot(v)]),
          starts,
        );
  const result = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = all[indices[i]],
      b = all[indices[i + 1]],
      c = all[indices[i + 2]],
      edges = [sub(b, a), sub(c, b), sub(a, c)];
    const normal = edges[0].clone().cross(edges[1]);
    if (normal.length() < eps) continue;
    normal.normalize();
    edges.forEach((e) => e.normalize());
    edges.push(normal);
    result.push({ a, b, c, normal, edges });
  }
  return result;
}
function interval(t, n) {
  const a = t.a.dot(n),
    b = t.b.dot(n),
    c = t.c.dot(n);
  return [Math.min(a, b, c), Math.max(a, b, c)];
}
// Separating axes for two triangular prisms, extruded symmetrically in mm.
// Track strict midsurface penetration independently of a skin-only contact.
function overlap(a, b, stockA, stockB) {
  let through = true;
  function axis(n) {
    if (n.lengthSq() < 1e-16) return true;
    n.normalize();
    const [l, h] = interval(a, n),
      [r, s] = interval(b, n);
    const depth = Math.min(h - r, s - l);
    if (depth <= eps) through = false;
    return (
      depth +
        0.5 *
          (stockA * Math.abs(a.normal.dot(n)) +
            stockB * Math.abs(b.normal.dot(n))) >
      eps
    );
  }
  if (!axis(a.normal) || !axis(b.normal)) return;
  const parallel = Math.abs(a.normal.dot(b.normal)) > 1 - 1e-10;
  let area = true;
  for (const t of [a, b])
    for (let i = 0; i < 3; i++) {
      const n = V().crossVectors(t.normal, t.edges[i]);
      if (!axis(n)) return;
      if (parallel) {
        const [l, h] = interval(a, n),
          [r, s] = interval(b, n);
        if (Math.min(h - r, s - l) <= eps) area = false;
      }
    }
  // Two almost coplanar facets meeting only at a score or mesh edge
  // can touch through the thickness without sharing any projected area.
  if (parallel && area) return "layers";
  for (const e of a.edges)
    for (const d of b.edges) if (!axis(V().crossVectors(e, d))) return;
  return through ? "cross" : "skin";
}
export function contacts(faces, stock) {
  const boxes = faces
    .map((f, i) => {
      const lo = V(Infinity, Infinity, Infinity),
        hi = V(-Infinity, -Infinity, -Infinity);
      for (const p of f.points) {
        lo.min(p);
        hi.max(p);
      }
      return { lo, hi, i, f };
    })
    .sort((a, b) => a.lo.x - b.lo.x);
  const hits = [];
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (b.lo.x > a.hi.x + stock) break;
      if (
        b.lo.y > a.hi.y + stock ||
        a.lo.y > b.hi.y + stock ||
        b.lo.z > a.hi.z + stock ||
        a.lo.z > b.hi.z + stock
      )
        continue;
      a.tris ??= triangles(a.f);
      b.tris ??= triangles(b.f);
      let kind;
      scan: for (const t of a.tris)
        for (const q of b.tris) {
          const hit = overlap(t, q, a.f.gauge ?? stock, b.f.gauge ?? stock);
          if (hit === "cross") {
            kind = hit;
            break scan;
          }
          if (hit && kind !== "layers") kind = hit;
        }
      if (kind)
        hits.push({ a: Math.min(a.i, b.i), b: Math.max(a.i, b.i), kind });
    }
  }
  return hits;
}
