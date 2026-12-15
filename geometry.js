import { withTabs } from "./glue.js";
import { bounds as extent } from "./drawing.js";
import { extra, generate, dimension } from "./catalog.js";
export const models = {
  caja: [
    "Caja de regalo",
    [55, 35, 65],
    "Pega la pestaña lateral por dentro. Dobla primero las solapas pequeñas y pega las grandes sobre ellas en la base. Deja libre la tapa.",
  ],
  tapa: [
    "Caja con tapa",
    [85, 55, 22, 14.3, 1],
    "Monta las dos bandejas pegando las esquinas por dentro. La holgura se añade por cada lado.",
  ],
  sobre: [
    "Sobre",
    [115, 75],
    "Pliega los laterales, pega sobre ellos el borde de la solapa inferior y cierra el sobre.",
  ],
  bandeja: [
    "Bandeja",
    [100, 70, 25],
    "Levanta los cuatro lados y pega las pestañas en la cara interior.",
  ],
  funda: [
    "Funda",
    [65, 30, 95],
    "Une los extremos por la pestaña lateral. Los dos extremos del tubo quedan abiertos.",
  ],
  prisma: [
    "Prisma triangular",
    [45, 95],
    "Cierra el tubo y pega las pestañas de los triángulos por dentro.",
  ],
  hexagono: [
    "Caja hexagonal",
    [32, 55],
    "Une la banda lateral y pega las dos bases por sus pestañas.",
  ],
  piramide: [
    "Pirámide",
    [55, 58],
    "Levanta los triángulos y pega cada pestaña bajo la cara contigua.",
  ],
  cono: [
    "Cono",
    [85, 105],
    "Curva el papel y pega la pestaña curvada sobre el otro borde recto.",
  ],
  cilindro: [
    "Cilindro",
    [65, 80],
    "Enrolla la banda y pega la pestaña. Los extremos quedan abiertos.",
  ],
  estrella: [
    "Estrella",
    [120, 5],
    "Recorta el contorno. Alterna pliegues de montaña en las puntas y de valle en los entrantes.",
  ],
  cajon: [
    "Caja de cerillas",
    [85, 50, 24],
    "Monta la bandeja y pega la banda alrededor sin fijarla al cajón. Deja libre el cajón para que se deslice.",
  ],
  ...extra,
};
export function labels(k) {
  if (k === "tapa") return ["Ancho", "Fondo", "Alto", "Alto tapa", "Holgura"];
  if (extra[k]) return extra[k][3];
  if (k === "estrella") return ["Diámetro", "Puntas"];
  if (["cono", "cilindro"].includes(k)) return ["Diámetro", "Alto"];
  if (["prisma", "hexagono", "piramide"].includes(k)) return ["Lado", "Alto"];
  return ["Ancho", "Fondo", "Alto"].slice(0, models[k][1].length);
}
const seq = (n) => Array.from({ length: n }, (_, i) => i);
export function make(k, v, profile) {
  return withTabs(k, v, net(k, v, profile), profile);
}
function net(k, v, profile) {
  if (k === "tapa" && v.length === 3) v = [...v, v[2] * 0.65, 1];
  validate(k, v);
  return build(k, v, profile);
}
export function validate(k, v) {
  if (!Object.hasOwn(models, k) || v.length !== models[k][1].length)
    throw new RangeError("Revisa las medidas.");
  labels(k).forEach((name, i) => {
    const [lo, hi, integer, mm] = dimension(name);
    if (
      !Number.isFinite(v[i]) ||
      v[i] < lo ||
      v[i] > hi ||
      (integer && !Number.isInteger(v[i]))
    )
      throw new RangeError(
        name +
          " debe estar entre " +
          lo +
          " y " +
          hi +
          (mm ? " mm" : "") +
          (integer ? " (número entero)" : "") +
          ".",
      );
  });
}
function build(k, v, profile) {
  if (extra[k]) return generate(k, v, profile);
  const [w, d, h] = v;
  const edges = new Map(),
    fold = [],
    faces = [];
  // Opposite edges of adjacent faces become one crease.
  function face(p) {
    faces.push(p);
    p.forEach((a, i) => {
      let b = p[(i + 1) % p.length],
        id = [a, b]
          .map((v) => v.map((t) => Math.round(t * 1e5)).join(","))
          .sort()
          .join(":");
      if (edges.delete(id)) fold.push([a, b]);
      else edges.set(id, [a, b]);
    });
  }
  function rect(x, y, a, b) {
    face([
      [x, y],
      [x + a, y],
      [x + a, y + b],
      [x, y + b],
    ]);
  }
  function tab([x, y], [u, v], depth) {
    let l = Math.hypot(u - x, v - y),
      a = (u - x) / l,
      b = (v - y) / l,
      t = Math.min(depth, l * 0.25),
      bevel = Math.min(l * 0.4, t + (profile?.relief || 0));
    face([
      [x, y],
      [x + a * bevel + b * t, y + b * bevel - a * t],
      [u - a * bevel + b * t, v - b * bevel - a * t],
      [u, v],
    ]);
  }
  function tray(a, b, c, y = 0) {
    rect(0, y, a, b);
    rect(0, y - c, a, c);
    rect(0, y + b, a, c);
    for (let x of [-c, a]) {
      rect(x, y, c, b);
      tab([x, y], [x + c, y], a * 0.35);
      tab([x + c, y + b], [x, y + b], a * 0.35);
    }
  }
  function band(widths, height, y = 0, closed = false) {
    let x = 0;
    for (let a of widths) {
      rect(x, y, a, height);
      if (closed) {
        let t = a === w ? d / 2 : Math.min(w, d) * 0.48;
        for (let [j, s] of [
          [y, -1],
          [y + height, 1],
        ])
          face([
            [x, j],
            [x + a, j],
            [x + a - Math.min(a * 0.04, t * 0.06), j + s * t],
            [x + Math.min(a * 0.04, t * 0.06), j + s * t],
          ]);
      }
      x += a;
    }
    tab([x, y], [x, y + height], Math.min(10, widths[0] * 0.4));
  }
  if (["bandeja", "tapa", "cajon"].includes(k)) {
    tray(w, d, h);
    if (k === "tapa") tray(w + 2 * v[4], d + 2 * v[4], v[3], d + h + v[3] + 8);
    const play = 2 * (profile?.gap ?? 1);
    if (k === "cajon")
      band([d + play, h + play, d + play, h + play], w, d + h + 8);
  } else if (["caja", "funda"].includes(k))
    band([w, d, w, d], h, 0, k === "caja");
  else if (k === "cilindro") band([Math.PI * w], d);
  else if (k === "sobre") {
    rect(0, 0, w, d);
    for (let s of [-1, 1]) {
      let x = s < 0 ? 0 : w,
        t = Math.min(w * 0.2, d * 0.25);
      face([
        [x, 0],
        [x + s * t, t * 0.5],
        [x + s * t, d - t * 0.5],
        [x, d],
      ]);
      let y = s < 0 ? 0 : d,
        z = y + s * d * (s < 0 ? 0.45 : 0.75);
      face([
        [0, y],
        [w, y],
        [w - t * 0.43, z],
        [t * 0.43, z],
      ]);
    }
  } else if (k === "prisma" || k === "hexagono") {
    let n = k === "prisma" ? 3 : 6;
    band(Array(n).fill(w), d);
    for (let s of [-1, 1]) {
      let p = [
        [w, s < 0 ? 0 : d],
        [2 * w, s < 0 ? 0 : d],
      ];
      for (let i = 1; i < n - 1; i++) {
        let [x, y] = p.at(-1),
          a = (i * 2 * Math.PI) / n;
        p.push([x + w * Math.cos(a), y + s * w * Math.sin(a)]);
      }
      face(p);
      for (let i = 1; i < n; i++) {
        let a = p[i],
          b = p[(i + 1) % n];
        s > 0 ? tab(a, b, 8) : tab(b, a, 8);
      }
    }
  } else if (k === "piramide") {
    rect(0, 0, w, w);
    const t = Math.hypot(w / 2, d);
    let base = faces[0];
    [
      [w / 2, -t],
      [w + t, w / 2],
      [w / 2, w + t],
      [-t, w / 2],
    ].forEach((a, i) => {
      let b = base[i];
      face([b, a, base[(i + 1) % 4]]);
      tab(b, a, Math.min(w * 0.12, 8, d * 0.15));
    });
  } else if (k === "cono") {
    let r = Math.hypot(w / 2, d);
    face([
      [0, 0],
      ...seq(361).map((i) => {
        let a = ((Math.PI * w) / r) * (i / 360 - 0.5);
        return [r * Math.cos(a), r * Math.sin(a)];
      }),
    ]);
  } else if (k === "estrella") {
    let p = seq(2 * d).map((i) => {
      let a = Math.PI * (i / d - 0.5),
        r = w * (i % 2 ? 0.24 : 0.5);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    face(p);
    p.forEach((a) => fold.push([[0, 0], a]));
  } else throw Error("Modelo desconocido");
  const bounds = [0, 1].map((i) => {
    let a = faces.flat().map((p) => p[i]);
    return [Math.min(...a), Math.max(...a)];
  });
  const [[x, X], [y, Y]] = bounds;
  const result = {
    x,
    y,
    width: X - x,
    height: Y - y,
    faces,
    cut: [...edges.values()],
    fold,
  };

  if (k === "tapa" || k === "cajon") {
    // The original two-piece layouts reserve an 8 mm gap below the tray.
    result.parts = [true, false].map((first) => {
      const pick = (p) => p[0][1] < d + h + 4 === first;
      const cut = result.cut.filter(pick);
      return {
        ...extent(cut.flat()),
        cut,
        faces: faces.filter(pick),
        fold: fold.filter(pick),
      };
    });
  }
  return result;
}
