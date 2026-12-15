import { contacts } from "./contact.js";
import { V, sub, avg } from "./math.js";

// Only stack material that occupies the same plane in the zero-gauge net.
// Never move panels to hide an undersized opening or a transverse crossing.
export function allowance(k, faces, wrap) {
  const shifts = faces.map(() => V());
  if (["sobre", "bolsillo", "album", "multicapa", "soma"].includes(k))
    return shifts;
  if (k === "marco") {
    if (shifts.length === 10) shifts[9].z = -1;
    return shifts;
  }
  if (k === "casita") {
    for (const i of [2, 3, 5, 6]) {
      const [a, b, c] = faces[i].points;
      const normal = sub(b, a).cross(sub(c, b)).normalize();
      if (normal.dot(sub(a, avg(faces[0].points))) < 0) normal.negate();
      shifts[i] = normal;
    }
    return shifts;
  }
  if (k === "almohada") {
    for (let i = 288; i < 576; i++)
      if (i < 384 || i >= 480) shifts[i].z = i < 384 ? 1.5 : -1.5;
    return shifts;
  }
  if (k === "curva") {
    for (let i = 153; i < 248; i += 2) shifts[i].y = -1.05;
    shifts[0].z = 1;
    shifts[4].z = -1;
    shifts[1].y = 1.05;
    shifts[5].y = -2.1;
    return shifts;
  }
  if (["leche", "asa", "bolsa"].includes(k)) {
    const bag = k === "bolsa";
    shifts[1].z = -1;
    shifts[bag ? 7 : 14].z = -2;
    if (bag) {
      shifts[2].y = -1;
      shifts[5].x = 1;
      shifts[8].y = 1;
      shifts[11].x = -1;
      for (let i = 12; i < faces.length; i++) shifts[i].y = i < 14 ? -3 : -2;
    } else {
      for (const i of [3, 2]) shifts[i].y = -2;
      for (const i of [16, 15]) shifts[i].y = 2;
      for (const i of [7, 8, 23, 24]) shifts[i].y = i < 9 ? -1 : 0;
      for (const i of [10, 11, 20, 21]) shifts[i].y = i < 12 ? 0 : 1;
      for (let i = 26; i < faces.length; i++)
        shifts[i].y = i < 28 ? -3 : i === 28 ? -4 : -1;
    }
    return shifts;
  }
  if (["caja", "tarjetas"].includes(k)) {
    shifts[1].z = 1;
    shifts[k === "caja" ? 8 : 7].z = -1;
    shifts[12].y = -1;
    if (k === "caja") {
      shifts[2].z = -1;
      shifts[7].z = 1;
    } else {
      shifts[2].y = 1;
      shifts[8].y = -2;
    }
    return shifts;
  }
  if (k === "baja") {
    shifts[3].y = 1;
    shifts[6].y = 1;
    shifts[10].y = 1;
    shifts[7].y = -1;
    shifts[11].y = -1;
    shifts[8].x = -1;
    shifts[12].x = 1;
    return shifts;
  }
  if (k === "correo") {
    shifts[5].z = 1;
    shifts[2].z = 2;
    shifts[3].y = 1;
    return shifts;
  }
  if (k === "poligonal") {
    const n = (faces.length - 1) / 3;
    shifts[n].y = -1;
    shifts[n + 1].z = 1;
    shifts[2 * n + 1].z = -1;
    return shifts;
  }
  const pairs = contacts(faces, 1e-4).filter((c) => c.kind === "layers");
  const center = avg(faces.flatMap((f) => f.points));
  const links = new Map();
  for (const { a, b } of pairs) {
    if (wrap) {
      if (faces[a].part === faces[b].part) {
        const last = faces[b + 1]?.part !== faces[b].part ? b : a;
        const [p, q, r] = faces[last].points;
        const n = sub(q, p).cross(sub(r, q)).normalize();
        if (n.dot(sub(p, center)) < 0) n.negate();
        shifts[last] = n;
      }
      continue;
    }
    if (k === "fortaleza" && faces[a].part === faces[b].part) {
      const points = faces[a].points;
      const n = sub(points[1], points[0])
        .cross(sub(points[2], points[1]))
        .normalize();
      const inside = avg(faces.find((f) => f.part === faces[a].part).points);
      if (n.dot(sub(inside, points[0])) < 0) n.negate();
      shifts[b] = n;
      continue;
    }
    for (const [i, j] of [
      [a, b],
      [b, a],
    ]) {
      if (!links.has(i)) links.set(i, new Set());
      links.get(i).add(j);
    }
  }
  const list = [...links.keys()]
    .map((i) => {
      const { points } = faces[i],
        normal = V();
      for (let j = 2; j < points.length; j++)
        normal.add(
          sub(points[j - 1], points[0]).cross(sub(points[j], points[0])),
        );
      const area = normal.length();
      normal.normalize();
      if (normal.dot(sub(points[0], center)) < 0) normal.negate();
      return { i, area, normal };
    })
    .sort(
      (a, b) =>
        Math.round(b.area * 1e5) - Math.round(a.area * 1e5) || a.i - b.i,
    );
  const placed = new Set();
  for (const { i, normal } of list) {
    const neighbors = [...links.get(i)].filter((j) => placed.has(j));
    let level = 0;
    while (
      neighbors.some((j) => Math.abs(shifts[j].dot(normal) - level) < 0.999999)
    )
      level++;
    if (
      [
        "castillo",
        "libro",
        "vitrina",
        "bandeja",
        "expositor",
        "tapa",
        "cajon",
        "cesta",
      ].includes(k) &&
      !(k === "cajon" && faces[i].part === 1)
    )
      level *= -1;
    shifts[i] = normal.multiplyScalar(level);
    placed.add(i);
  }
  return shifts;
}
