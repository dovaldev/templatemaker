import { strips } from "./soma-strips.js";
import { tr } from "./locale.js";
import { bounds, layout, dist } from "./drawing.js";
import { model3d } from "./folding/engine.js";
import { edgeFrame } from "./folding/tabs.js";
import { v, V, sub, avg, edge } from "./folding/math.js";

// Only permanent seams belong here. Keep hinged lids, drawer openings,
// lacing holes and the loose walls of the explosion box free.
export const seamsToGlue = new Set(
  "cono encajable trapecio inserto marco piramideRect piramideN gema tronco inglete conoSesgado esfera estrella3d oblicuo cubo tetraedro octaedro dodecaedro icosaedro soma mochila bolso maleta multicapa mariposa adviento caramelo carrusel cuaderno".split(
    " ",
  ),
);
function wanted(k, a, b) {
  if (k === "marco") return a.face % 2 === 1 && b.face % 2 === 1;
  const last = Math.max(a.face, b.face);
  if (k === "trapecio" || k === "piramideRect")
    return last < (k === "trapecio" ? 5 : 4);
  if (k === "multicapa") return a.part === 3;
  if (k === "mariposa")
    return ![2, 3, 6, 7].includes(a.face) && ![2, 3, 6, 7].includes(b.face);
  if (k === "mochila" && a.part === 0)
    return ![4, 5].includes(a.face) && ![4, 5].includes(b.face);
  if (k === "caramelo") return a.face === 0 && b.face === 25;
  return true;
}
const xy = (p) => [p.x, p.y];
const side = ([x, y], [u, z], [a, b]) => (u - x) * (b - y) - (z - y) * (a - x);
function crosses(a, b, c, d) {
  return (
    side(a, b, c) * side(a, b, d) < -1e-8 &&
    side(c, d, a) * side(c, d, b) < -1e-8
  );
}
function inside(poly, p) {
  let hit = false;
  for (let j = 0; j < poly.length; j++) {
    const a = poly[j],
      b = poly[(j + 1) % poly.length];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])
    )
      hit = !hit;
  }
  return hit;
}
function fits(poly, p) {
  const [a, b, c, d] = poly;
  const center = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
  if (p.faces.some((f) => inside(f, center) || inside(f, b) || inside(f, c)))
    return false;
  for (const [u, z] of p.cut)
    if (crosses(u, z, a, b) || crosses(u, z, b, c) || crosses(u, z, c, d))
      return false;
  return true;
}
function descriptor(f, j) {
  const a = f.points[j],
    axis = sub(f.points[(j + 1) % f.points.length], a).normalize();
  let ref = 0,
    best = 0;
  f.points.forEach((p, i) => {
    const d = sub(p, a).cross(axis).length();
    if (d > best) {
      ref = i;
      best = d;
    }
  });
  return ref;
}
function install(p, source, tab, poly) {
  const idx = p.cut.indexOf(source);
  if (idx < 0) throw Error("Duplicate glue edge");
  const [a, b, c, d] = poly;
  const [u, z] =
    dist(source[0], a) < dist(source[0], d) ? source : [source[1], source[0]];
  p.cut.splice(idx, 1, [u, a], [a, b], [b, c], [c, d], [d, z]);
  p.fold.push([a, d]);
  if (tab.angle > 1e-6 !== tab.reverse && Math.abs(tab.angle) > 1e-6)
    p.reverse.push([a, d]);
  p.faces.push(poly);
  p.glue.push(tab);
}
function candidate(k, e, r, parts, base, closed, relief) {
  const p = parts[e.part],
    f = base[e.i],
    ref = descriptor(f, e.j);
  const { a, b, axis, rad } = edgeFrame(f, e.j, ref);
  const { axis: n, rad: inward } = edgeFrame(closed[e.i], e.j, ref);
  const landing =
    r.landing || edgeFrame(closed[r.i], r.j, descriptor(base[r.i], r.j)).rad;
  const outer = inward.clone().negate(),
    normal = n.clone().cross(landing);
  const angle =
    r.angle ??
    Math.atan2(n.dot(outer.clone().cross(landing)), outer.dot(landing));
  let sign = r.sign ?? (normal.dot(inward) >= 0 ? 1 : -1);
  if (["cono", "tronco", "conoSesgado", "inglete"].includes(k)) sign *= -1;
  if (k === "soma") {
    const face = closed[r.i],
      mid = avg(face.points),
      along = normal.clone().multiplyScalar(sign);
    let count = 0;
    for (const other of closed) {
      if (other.part !== r.part || other === face) continue;
      const q = sub(avg(other.points), mid);
      if (q.dot(along) > 1e-5 && q.cross(along).length() < 1e-5) count++;
    }
    if (count % 2 === 0) sign *= -1;
  }
  const len = a.distanceTo(b);
  const start =
    r.depth ??
    Math.min(
      7,
      len * 0.18,
      k === "adviento" ? 3.8 : Infinity,
      k === "carrusel" && e.part !== 6 ? 2.5 : Infinity,
      k === "estrella3d" ? len * 0.084 : Infinity,
      k === "esfera" ? len * 0.17 : Infinity,
    );
  const taper = ["tetraedro", "octaedro", "icosaedro", "carrusel"].includes(k)
    ? 1.52
    : 1.04;
  // Thick tabs on facets meeting at a vertex need a clear run from
  // both ends of the edge. Leave enough width for the sloping shoulders.
  const inset =
    k === "estrella3d"
      ? 6.5 * relief
      : ["oblicuo", "octaedro", "icosaedro", "soma"].includes(k) ||
          (k === "carrusel" && e.part === 6)
        ? 4 * relief
        : 0;
  const reverse = axis.clone().cross(rad).z < 0;
  for (const factor of [1, 0.75, 0.5, 0.32, 0.2]) {
    const depth = start * factor,
      offset = r.depth
        ? len * 0.095
        : Math.max(len * 0.13, depth * 0.78, Math.min(len * 0.34, inset)),
      bevel = Math.min(
        len * 0.47 - offset,
        inset > len * 0.13 ? depth : Infinity,
        (r.depth ? Math.min(depth * 1.12, len * 0.12) : depth * taper) +
          Math.min(relief, depth * 0.5),
      );
    const pt = (s, d) =>
      xy(sub(a, e.shift).addScaledVector(axis, s).addScaledVector(rad, -d));
    const poly = [
      pt(offset, 0),
      pt(offset + bevel, depth),
      pt(len - offset - bevel, depth),
      pt(len - offset, 0),
    ];
    if (!fits(poly, p)) continue;
    if (
      !r.depth &&
      !["esfera", "cono", "tronco", "inglete", "conoSesgado"].includes(k)
    ) {
      const root = closed[e.i].points[e.j];
      const shape = closed[r.i].points.map((q) => [
        sub(q, root).dot(n),
        sub(q, root).dot(landing),
      ]);
      const x = offset + bevel;
      if (!inside(shape, [x, depth]) || !inside(shape, [len - x, depth]))
        continue;
    }
    const tab = {
      face: e.face,
      j: e.j,
      ref,
      angle,
      offset,
      depth,
      bevel,
      sign,
      reverse,
      target: r.part,
      receiver: r.face,
    };
    return { depth, tab, poly, p, source: e.source };
  }
}
// Match two different cut edges by their position after folding. Internal
// scores cannot be matched because they are absent from the cutting paths.
export function withTabs(k, values, g, { relief = 0, stock, innerStock } = {}) {
  const loose = k === "soma" && innerStock !== undefined;
  if (!seamsToGlue.has(k)) return g;
  const parts = g.parts || [g],
    m = model3d(k, values, g),
    flat = m.draw(0),
    closed = m.draw(1);
  const borders = parts.map(
    (p) => new Map(p.cut.map((line) => [edge(...line.map(v)), line])),
  );
  const counts = parts.map(() => 0),
    pairs = new Map();
  for (const p of parts) {
    p.glue = [];
    p.reverse ??= [];
  }
  flat.forEach((f, i) => {
    const part = f.part,
      face = counts[part]++,
      shift = m.plans[part].start;
    f.points.forEach((a, j) => {
      const next = (j + 1) % f.points.length,
        b = f.points[next];
      if (a.distanceTo(b) < 1e-6) return;
      const source = borders[part].get(edge(sub(a, shift), sub(b, shift)));
      if (!source) return;
      const key =
        (["esfera", "gema", "estrella3d", "oblicuo"].includes(k)
          ? ""
          : part + ":") + edge(closed[i].points[j], closed[i].points[next]);
      const e = { part, face, shift, i, j, source };
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push(e);
    });
  });
  for (const pair of pairs.values()) {
    if (pair.length !== 2) continue;
    const [a, b] = pair;
    if (!wanted(k, a, b)) continue;
    const options = [
      candidate(k, a, b, parts, flat, closed, relief),
      candidate(k, b, a, parts, flat, closed, relief),
    ].filter(Boolean);
    const pick = options.sort((a, b) => {
      if (
        k === "estrella3d" &&
        a.tab.target >= values[3] &&
        b.tab.target >= values[3]
      )
        return a.tab.target - b.tab.target;
      // At reentrant corners the face arriving last must slide over the tab.
      // Keys are block, first local face and second local face in the Soma net.
      if (
        k === "soma" &&
        [
          "1:9:16",
          "2:8:11",
          "3:8:11",
          "3:14:15",
          "3:14:17",
          "3:9:17",
          "4:12:14",
          "5:8:14",
          "6:8:14",
          "5:15:17",
          "6:15:17",
        ].includes(
          [
            a.tab.target,
            Math.min(a.tab.face, b.tab.face),
            Math.max(a.tab.face, b.tab.face),
          ].join(":"),
        )
      )
        return b.tab.face - a.tab.face;
      if (k === "esfera" || k === "carrusel")
        return Math.abs(a.tab.j - 1) - Math.abs(b.tab.j - 1);
      return Math.round((b.depth - a.depth) * 1e6);
    })[0];
    if (!pick) noRoom();
    if (loose) {
      const mid = avg(pick.source.map(v));
      const nearest = pick.p.marks.reduce((a, b) =>
        v(a.at).distanceTo(mid) < v(b.at).distanceTo(mid) ? a : b,
      );
      pick.tab.label = nearest.label;
      pick.p.glue.push(pick.tab);
    } else install(pick.p, pick.source, pick.tab, pick.poly);
  }
  function noRoom() {
    throw new RangeError(
      tr(
        "No caben las pestañas. Cambia las proporciones.",
        "No room for glue tabs. Adjust the proportions.",
      ),
    );
  }
  // Mounts land on a face, not another cut edge.
  function mount(part, face, j, target, receiver, landing, depth, angle, sign) {
    const i = flat.findIndex((f) => f.part === part) + face,
      shift = m.plans[part].start;
    const pts = flat[i].points;
    const source = borders[part].get(
      edge(sub(pts[j], shift), sub(pts[(j + 1) % pts.length], shift)),
    );
    const pick =
      source &&
      candidate(
        k,
        { part, face, j, i, shift, source },
        { part: target, face: receiver, landing, depth, angle, sign },
        parts,
        flat,
        closed,
        relief,
      );
    if (!pick) noRoom();
    install(pick.p, pick.source, pick.tab, pick.poly);
  }
  if (k === "inserto")
    for (const side of [0, 1])
      mount(
        1,
        1 + side,
        side * 2,
        0,
        0,
        V(0, side ? 1 : -1),
        Math.min(6, (values[1] - values[4]) * 0.35),
      );
  if (k === "mochila" || k === "maleta") {
    const bag = k === "mochila";
    for (const part of bag ? [2, 3] : [2])
      for (const side of [-1, 1])
        mount(
          part,
          side < 0 ? 1 : 2,
          side < 0 ? 3 : 1,
          0,
          bag ? 3 : 1,
          bag ? V(0, 0, side) : V(side),
          Math.min(5, bag ? values[2] * 0.12 : values[0] * 0.15),
        );
  }
  if (k === "carrusel")
    for (let i = 2; i <= 5; i++) {
      const post = closed.filter((f) => f.part === i),
        center = avg(post.flatMap((f) => f.points));
      for (const face of [0, 2])
        for (const j of [0, 2])
          mount(
            i,
            face,
            j,
            j ? 6 : 1,
            0,
            sub(avg(post[face].points), center).normalize(),
            values[0] * 0.04,
          );
    }
  if (k === "cuaderno")
    for (const part of [3, 4])
      for (const j of [0, 2, 3]) {
        const f = closed.find((f) => f.part === part),
          { rad, axis } = edgeFrame(f, j, descriptor(f, j));
        const side = Math.sign(axis.cross(rad).x) * (part === 3 ? -1 : 1);
        mount(
          part,
          0,
          j,
          0,
          part - 2,
          rad,
          Math.min(5, values[0] * 0.06, values[1] * 0.06),
          -side * Math.PI,
          side,
        );
      }
  for (const p of parts) Object.assign(p, bounds(p.cut.flat()));
  if (!g.parts) return g;
  if (loose) for (const p of parts) strips(p, values[0], stock, innerStock);
  const net = layout(parts);
  if (k === "adviento") net.drawerPairs = true;
  return net;
}
