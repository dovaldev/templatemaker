import { Vector3, Matrix4, Quaternion } from "three";
import { seq } from "../drawing.js";
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z),
  X = V(1),
  Y = V(0, 1),
  Z = V(0, 0, 1);
export const v = (p) => V(...p),
  sub = (a, b) => a.clone().sub(b),
  sum = (a, b) => a.clone().add(b),
  mul = (a, n) => a.clone().multiplyScalar(n);
export const avg = (arr) =>
  arr.reduce((s, p) => s.add(p), V()).divideScalar(arr.length);
export const pi = Math.PI,
  half = pi / 2,
  turn = pi * 2,
  polar = (r, a, z = 0) => V(r * Math.cos(a), r * Math.sin(a), z);
export const id = (p) =>
  [p.x, p.y, p.z].map((x) => Math.round(x * 1e5)).join(",");
export const edge = (a, b) => [id(a), id(b)].sort().join(";");
export function basis(x, y) {
  const u = x.clone().normalize(),
    n = u.clone().cross(y).normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(u, n.clone().cross(u), n),
  );
}
export function frame(a, b, c, A, B, C) {
  const q = basis(sub(B, A), sub(C, A)).multiply(
    basis(sub(b, a), sub(c, a)).invert(),
  );
  return { q, o: sub(A, a.clone().applyQuaternion(q)) };
}
export function pose(o = V(), x = X, y = Y) {
  return { o, q: basis(x, y) };
}
export function panel(points, holes = [], style = 0, outline = true) {
  return { points, holes, style, outline };
}
export function faces(p) {
  return p.faces.map((f, i) => {
    const pts = f.map(v);
    const inside = ([x, y]) => {
      let odd = false;
      for (let j = 0; j < f.length; j++) {
        const [a, b] = f[j],
          [c, d] = f[(j + 1) % f.length];
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
          odd = !odd;
      }
      return odd;
    };
    return panel(
      pts,
      (p.windows || []).filter((h) => inside(h[0])).map((h) => h.map(v)),
      i % 3,
    );
  });
}
export function mapFace(f, fn) {
  return {
    ...f,
    points: f.points.map(fn),
    holes: f.holes.map((h) => h.map(fn)),
  };
}
export function tree(list) {
  const edges = new Map(),
    adj = list.map(() => []);
  list.forEach(({ points }, i) =>
    points.forEach((a, j) => {
      const b = points[(j + 1) % points.length],
        key = edge(a, b);
      if (a.distanceTo(b) < 1e-7) return;
      if (edges.has(key)) {
        const other = edges.get(key);
        adj[i].push([other, a, b]);
        adj[other].push([i, a, b]);
      } else edges.set(key, i);
    }),
  );
  const seen = new Set(),
    joints = [];
  function visit(i) {
    seen.add(i);
    for (const [j, a, b] of adj[i]) {
      if (seen.has(j)) continue;
      const axis = sub(b, a).normalize();
      const sign =
        Math.sign(axis.clone().cross(sub(avg(list[j].points), a)).z) || 1;
      joints.push({ i, j, a, b, axis, sign, key: edge(a, b) });
      visit(j);
    }
  }
  visit(0);
  return joints;
}
export function rigid(list, joints, t, timing) {
  const m = list.map(() => new Matrix4());
  for (const { a, i, j, axis, angle } of joints) {
    const r = new Matrix4().makeRotationAxis(
      axis,
      (timing ? timing(j, t) : t) * angle,
    );
    r.setPosition(sub(a, a.clone().applyMatrix4(r)));
    m[j] = m[i].clone().multiply(r);
  }
  return list.map((f, i) => mapFace(f, (p) => p.clone().applyMatrix4(m[i])));
}
export const steps = (n, fn) => seq(n, (i) => fn(i / n, (i + 1) / n, i));
