import { hingeTime } from "./sequence.js";
import {
  V,
  X,
  Y,
  Z,
  v,
  sum,
  mul,
  pi,
  half,
  turn,
  polar,
  frame,
  pose,
  faces,
  tree,
  rigid,
} from "./math.js";
import solution from "./solution.json" with { type: "json" };
const solidAngles = {
  cubo: half,
  tetraedro: Math.acos(-1 / 3),
  octaedro: Math.acos(1 / 3),
  dodecaedro: Math.acos(1 / Math.sqrt(5)),
  icosaedro: Math.acos(Math.sqrt(5) / 3),
};
function voxel(p, i, w) {
  const [x, y, z, o] = solution[i].map(v);
  return sum(
    o,
    sum(mul(x, p[0]), sum(mul(y, p[1]), mul(z, p[2]))),
  ).multiplyScalar(w);
}
function assembly(k, [w, d, h, a, b, c], i, p, list) {
  const negY = mul(Y, -1),
    negZ = mul(Z, -1);
  if (k === "soma")
    return frame(
      ...list[0].points.slice(0, 3),
      ...p.voxels[0].slice(0, 3).map((u) => voxel(u, i, w)),
    );
  if (k === "tapa" && i) return pose(V(-b, -b - p.faces[0][0][1], h));
  if (k === "explosiva" && i) return pose(V(0, 0, d));
  if (k === "cajon" && i) {
    const gap = (p.faces[0][1][0] - d) / 2;
    return pose(V(-p.faces[0][0][1], -gap, -gap), Y, X);
  }
  if (k === "separador")
    return i < a - 1
      ? pose(V((i + 1) * w, 0, h), Y, negZ)
      : pose(V(0, (i - a + 2) * d, h), X, negZ);
  if (k === "inserto")
    return i ? pose(V((w - a) / 2, (d - b) / 2, h - c)) : pose(V(0, 0, h));
  if (k === "marco") return i ? pose() : pose(V(0, 0, h));
  if (k === "paneles")
    return [
      pose(V(0, 0, h), X, negZ),
      pose(V(w, 0, h), Y, negZ),
      pose(V(w, d, h), mul(X, -1), negZ),
      pose(V(0, d, h), negY, negZ),
      pose(),
      pose(V(0, 0, h)),
    ][i];
  if (k === "esquinas")
    return pose(
      [V(), V(4 * w, 0), V(4 * w, 3 * w), V(0, 3 * w)][i],
      polar(1, i * half),
      polar(1, (i + 1) * half),
    );
  if (k === "oblicuo") {
    const A = (a * pi) / 180,
      B = (b * pi) / 180,
      C = (c * pi) / 180;
    const y = (Math.cos(C) - Math.cos(A) * Math.cos(B)) / Math.sin(A);
    const axes = [
      mul(X, w),
      polar(d, A),
      mul(
        V(Math.cos(B), y, Math.sqrt(Math.max(0, Math.sin(B) ** 2 - y * y))),
        h,
      ),
    ];
    const [u, r, l] = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 2, 0],
    ][i >> 1];
    return pose(i % 2 ? axes[l] : V(), axes[u], axes[r]);
  }
  if (k === "gema") {
    const s = i ? 1 : -1,
      z = d / 2,
      r = w / 2,
      theta = pi / h;
    const center = V(0, 0, -s * z);
    return frame(
      ...list[0].points,
      center,
      polar(r, -s * theta),
      polar(r, s * theta),
    );
  }
  if (k === "estrella3d") {
    const s = i < a ? 1 : -1,
      theta = ((i % a) * turn) / a;
    return frame(
      ...list[0].points,
      V(0, 0, (s * h) / 2),
      polar(d / 2, theta - pi / a),
      polar(w / 2, theta),
    );
  }
  if (
    [
      "caja",
      "tarjetas",
      "farol",
      "funda",
      "prisma",
      "hexagono",
      "poligonal",
    ].includes(k)
  )
    return pose(V(), X, negZ);
  return pose();
}
function angle(k, [w, d, h, a, b], part, p, { a: u, b: z, i, j }) {
  const vertical = Math.abs(u.x - z.x) < 1e-5;
  if (k === "casita") {
    if (j === 15) return 2 * Math.atan2(a, w / 2);
    if (j === 3 || j === 6) return half - Math.atan2(a, w / 2);
    return half;
  }
  if (solidAngles[k]) return solidAngles[k];
  if (k === "soma") return 0;
  if (
    (k === "tapa" && part) ||
    (k === "inserto" && !part) ||
    k === "marco" ||
    (k === "paneles" && part === 5)
  )
    return -half;
  if (k === "explosiva") return (part ? -1 : 1) * (i === 0 ? half : turn / b);
  if (k === "cajon" && part) return -half;
  if (k === "sobre" || k === "bolsillo" || k === "esquinas") return pi;
  if (k === "album") return (j % 2 ? 1 : -1) * pi;
  if (k === "mesa") {
    const slope = Math.acos(h / (2 * d));
    return j === 2 ? 2 * slope : pi - slope;
  }
  if (k === "trapecio" || k === "encajable") {
    const slope =
      k === "encajable"
        ? half - (a * pi) / 180
        : Math.atan2(h, vertical ? (a - w) / 2 : (b - d) / 2);
    return i === 0 ? slope : pi - slope;
  }
  if (k === "prisma" || k === "hexagono" || k === "poligonal") {
    const n = k === "prisma" ? 3 : k === "hexagono" ? 6 : h;
    return i < n && vertical ? turn / n : half;
  }
  if (k === "piramide")
    return i === 0
      ? pi - Math.atan2(d, w / 2)
      : Math.acos((w * w) / (w * w + 4 * d * d));
  if (k === "gema" || k === "piramideN" || k === "piramideRect") {
    const n = k === "piramideRect" ? 4 : h;
    const height = k === "piramideRect" ? h : k === "gema" ? d / 2 : d;
    const r = k === "piramideRect" ? d / 2 : (w / 2) * Math.cos(pi / n);
    const s = k === "piramideRect" ? w / 2 : r;
    if (j >= n) return pi - Math.atan2(height, r);
    return Math.acos(
      (r * s + height * height * Math.cos(turn / n)) /
        (Math.hypot(r, height) * Math.hypot(s, height)),
    );
  }
  if (k === "estrella3d") {
    const R = w / 2,
      T = d / 2,
      H = h / 2;
    const dx = T * Math.cos(pi / a),
      dy = T * Math.sin(pi / a);
    return (
      (part < a ? -1 : 1) * 2 * Math.atan2(H * (R - dx), dy * Math.hypot(R, H))
    );
  }
  if (k === "botella") return -half;
  return half;
}
export function prepare(k, values, part, p) {
  const list = faces(p),
    joints = tree(list);
  const target = p.rig
    ? pose(v(p.rig.at), v(p.rig.x), v(p.rig.y))
    : assembly(k, values, part, p, list);
  for (const joint of joints) {
    joint.angle =
      joint.sign *
      (p.rig
        ? (p.rig.angles?.[joint.j] ?? half)
        : angle(k, values, part, p, joint));
    if (k === "soma") {
      // Recover the signed fold from the actual voxel surface, including reflex edges.
      const { i, j, axis } = joint;
      const q = (index) =>
        frame(
          ...list[index].points.slice(0, 3),
          ...p.voxels[index].slice(0, 3).map((u) => voxel(u, part, values[0])),
        ).q;
      const relative = q(i).invert().multiply(q(j));
      const rotated = Z.clone().applyQuaternion(relative);
      joint.angle = Math.atan2(axis.dot(Z.clone().cross(rotated)), rotated.z);
    }
  }
  return {
    target,
    joints,
    list,
    draw: (t) =>
      rigid(list, joints, t, (j, t) =>
        k === "soma" &&
        [
          [2, 15],
          [3, 16],
          [4, 14],
        ].some(([i, n]) => part === i && j === n)
          ? Math.min(1, t * 3)
          : hingeTime(k, j, t),
      ),
  };
}
