import { piece, add, seq, regular, dist, tau, polar } from "./drawing.js";

// Points of regular solids, in arbitrary units. Group supporting planes into faces.
function hull(points) {
  const faces = new Map();
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      for (let k = j + 1; k < points.length; k++) {
        const u = points[j].map((x, t) => x - points[i][t]),
          v = points[k].map((x, t) => x - points[i][t]);
        const n = seq(
          3,
          (t) =>
            u[(t + 1) % 3] * v[(t + 2) % 3] - u[(t + 2) % 3] * v[(t + 1) % 3],
        );
        if (Math.hypot(...n) < 1e-6) continue;
        const ds = points.map((p) =>
          p.reduce((s, x, t) => s + (x - points[i][t]) * n[t], 0),
        );
        if (Math.min(...ds) < -1e-6 && Math.max(...ds) > 1e-6) continue;
        const ids = points
          .map((_, t) => t)
          .filter((t) => Math.abs(ds[t]) < 1e-6);
        const key = ids.join();
        if (faces.has(key)) continue;
        const order = [ids.shift()];
        while (ids.length) {
          const last = points[order.at(-1)];
          const length = (t) =>
            Math.hypot(...points[t].map((x, a) => x - last[a]));
          ids.sort(
            (a, b) =>
              Math.round(length(a) * 1e9) - Math.round(length(b) * 1e9) ||
              a - b,
          );
          order.push(ids.shift());
        }
        faces.set(key, order);
      }
  return [...faces.values()];
}
const phi = (1 + Math.sqrt(5)) / 2;
const cube = [-1, 1].flatMap((x) =>
  [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])),
);
const rotations = (p) => [p, [p[1], p[2], p[0]], [p[2], p[0], p[1]]];
const ring = (u, v) =>
  [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => rotations([0, x * u, y * v])));
const vertices = {
  tetraedro: cube.filter(([x, y, z]) => x * y * z > 0),
  cubo: cube,
  octaedro: [...rotations([1, 0, 0]), ...rotations([-1, 0, 0])],
  dodecaedro: [...cube, ...ring(1 / phi, phi)],
  icosaedro: ring(1, phi),
};
export const soma = [
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [1, 1, 0],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [2, 1, 0],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 0, 1],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 0, -1],
  ],
];
function surface(cells) {
  const sides = new Map();
  for (const cell of cells)
    for (let axis = 0; axis < 3; axis++)
      for (const end of [0, 1]) {
        const face = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([u, v]) =>
          rotations([end, u, v])
            [axis].map((x, i) => x + cell[i])
            .join(","),
        );
        const key = face.slice().sort().join(";");
        if (!sides.delete(key)) sides.set(key, face);
      }
  return [...sides.values()];
}
// Place regular faces on the far side of a common edge. Reject intersections
// and accidental contacts along an entire edge unrelated to the 3D seam.
function unfold(faces, cells) {
  const n = faces[0].length,
    step = tau / n;
  const center = (p) => [0, 1].map((i) => p.reduce((s, x) => s + x[i], 0) / n);
  function place(face, a, b, x, y) {
    const i = face.indexOf(a),
      dir = face[(i + 1) % n] === b ? 1 : -1;
    const p = [];
    let angle = Math.atan2(y[1] - x[1], y[0] - x[0]);
    p[i] = x;
    p[(i + dir + n) % n] = y;
    for (let j = 2; j < n; j++) {
      angle += step;
      p[(i + dir * j + n) % n] = add(
        p[(i + dir * (j - 1) + n) % n],
        polar(1, angle),
      );
    }
    return p;
  }
  const neighbours = faces.map((f) =>
    f.map((a, i) =>
      faces.findIndex(
        (g) => g !== f && g.includes(a) && g.includes(f[(i + 1) % n]),
      ),
    ),
  );
  const min = 1 / Math.tan(step / 2);
  function clashes(p, q) {
    // For the triangular, square and pentagonal nets use separating axes.
    for (const shape of [p, q])
      for (let i = 0; i < n; i++) {
        const a = shape[i],
          b = shape[(i + 1) % n];
        const proj = ([x, y]) => x * (b[1] - a[1]) - y * (b[0] - a[0]);
        const U = p.map(proj),
          V = q.map(proj);
        if (
          Math.max(...U) < Math.min(...V) - 1e-6 ||
          Math.max(...V) < Math.min(...U) - 1e-6
        )
          return false;
        if (
          Math.abs(Math.max(...U) - Math.min(...V)) < 1e-6 ||
          Math.abs(Math.max(...V) - Math.min(...U)) < 1e-6
        ) {
          return p.some((a, i) =>
            q.some(
              (b, j) =>
                dist(a, b) < 1e-6 &&
                (dist(p[(i + 1) % n], q[(j + 1) % n]) < 1e-6 ||
                  dist(p[(i + 1) % n], q[(j + n - 1) % n]) < 1e-6),
            ),
          );
        }
      }
    return true;
  }
  let tries = 0;
  function grow(placed) {
    if (placed.size === faces.length) return placed;
    if (++tries > 4000) return;
    let choices = [];
    for (const [id, p] of placed)
      for (const [i, target] of neighbours[id].entries()) {
        if (placed.has(target)) continue;
        const a = p[i],
          b = p[(i + 1) % n],
          f = faces[id];
        const cc = center(p);
        const positive =
          (b[0] - a[0]) * (cc[1] - a[1]) - (b[1] - a[1]) * (cc[0] - a[0]) > 0;
        const q = positive
          ? place(faces[target], f[(i + 1) % n], f[i], b, a)
          : place(faces[target], f[i], f[(i + 1) % n], a, b);
        if (
          [...placed].some(
            ([j, v]) =>
              j !== id &&
              dist(center(q), center(v)) < min * 2 + 1 &&
              clashes(q, v),
          )
        )
          continue;
        choices.push({ target, q, score: Math.hypot(...center(q)) });
      }
    for (const { target, q } of choices.sort(
      (a, b) =>
        Math.round(a.score * 1e9) - Math.round(b.score * 1e9) ||
        a.target - b.target,
    )) {
      placed.set(target, q);
      const result = grow(placed);
      if (result) return result;
      placed.delete(target);
    }
  }
  // Keep every stored polygon in the orientation of its indexed face.
  // The next neighbour must be drawn on the opposite side regardless of winding.
  const start = regular(
    n,
    0.5 / Math.sin(step / 2),
    n === 4 ? -Math.PI / 4 : 0,
  );
  const result = grow(new Map([[0, start]]));
  if (!result) throw Error("No se pudo desplegar la superficie");
  const lines = [],
    flat = [],
    reverse = [],
    edges = new Map();
  for (const [id, p] of result) {
    const f = faces[id];
    p.forEach((a, i) => {
      const b = p[(i + 1) % n],
        key = [f[i], f[(i + 1) % n]].sort().join("|");
      if (!edges.has(key)) edges.set(key, []);
      edges.get(key).push([a, b]);
    });
  }
  for (const [key, [u, v]] of edges) {
    if (!v) throw Error("Arista sin pareja");
    if (dist(center2(u), center2(v)) > 1e-5) lines.push([u, v]);
    else if (cells) {
      const points = key.split("|").map((s) => s.split(",").map(Number));
      const count = cells.filter((c) =>
        points.every((p) => p.every((v, i) => c[i] === v || c[i] + 1 === v)),
      ).length;
      if (count === 2) flat.push(u);
      if (count === 3) reverse.push(u);
    }
  }
  return {
    faces: [...result.values()],
    lines,
    flat,
    reverse,
    source: cells
      ? [...result.keys()].map((i) =>
          faces[i].map((key) => key.split(",").map(Number)),
        )
      : null,
  };
}
const center2 = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const cache = new Map();
export function solids(k, w) {
  if (!Object.hasOwn(vertices, k) && k !== "soma") return;
  if (!cache.has(k))
    cache.set(
      k,
      (k === "soma" ? soma.map(surface) : [hull(vertices[k])]).map((faces, i) =>
        unfold(faces, k === "soma" ? soma[i] : null),
      ),
    );
  return cache.get(k).map((net) => {
    const p = piece(),
      scale = ([x, y]) => [x * w, y * w];
    for (const f of net.faces) p.face(f.map(scale));
    const g = p.end();
    if (net.source) g.voxels = net.source;
    g.fold = g.fold.filter(
      (edge) =>
        !net.flat.some((u) => dist(center2(edge), scale(center2(u))) < 1e-5),
    );
    g.reverse = net.reverse.map((u) => u.map(scale));
    g.marks = net.lines.flatMap((pair, i) =>
      pair.map(([a, b]) => {
        const f = net.faces.find((f) => f.includes(a) && f.includes(b));
        const mid = center2([a, b]);
        const centroid = [0, 1].map(
          (t) => f.reduce((s, p) => s + p[t], 0) / f.length,
        );
        return {
          at: scale(mid.map((x, t) => x + (centroid[t] - x) * 0.31)),
          size: Math.min(w * 0.16, 3),
          label: String(i + 1),
        };
      }),
    );
    return g;
  });
}
