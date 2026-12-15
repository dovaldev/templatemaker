import { labels, make, validate } from "./geometry.js";
import { clearance } from "./folding/fit.js";
import { model3d } from "./folding/engine.js";
import { covered } from "./folding/surfaces.js";
import { tr } from "./locale.js";

// Dimensions refer to the unobstructed faces away from local glue seams.
// Opposed walls consume one gauge, a floor below an open rim consumes half.
// Preserve non-dimensional controls and all flat artwork dimensions.
const rectangular = new Set(
  "caja tapa tarjetas curva correo baja paneles libro mochila mariposa".split(
    " ",
  ),
);
const open = new Set(
  "bandeja cajon bolsa expositor encajable cesta castillo vitrina bolso".split(
    " ",
  ),
);
const flat = new Set("estrella etiqueta botella album popup".split(" "));
const inradius = {
  cubo: 0.5,
  tetraedro: Math.sqrt(6) / 12,
  octaedro: Math.sqrt(6) / 6,
  dodecaedro: Math.sqrt(250 + 110 * Math.sqrt(5)) / 20,
  icosaedro: (Math.sqrt(3) * (3 + Math.sqrt(5))) / 12,
};
const rad = (x) => (x * Math.PI) / 180;
function compensate(k, v, t) {
  const [w, d, h, a, b, c] = v;
  function add(...factors) {
    factors.forEach((f, i) => (v[i] += t * f));
  }
  if (rectangular.has(k)) return add(1, 1, 1);
  if (open.has(k)) return add(1, 1, 0.5);
  if (Object.hasOwn(inradius, k)) return add(0.5 / inradius[k]);
  switch (k) {
    case "funda":
    case "sobre":
    case "separador":
      return add(1, 1);
    case "diario":
    case "cuaderno":
      return add(0, 0, 1);
    case "bolsillo":
      return add(1, 0.5);
    case "esquinas":
      return add(0.5);
    case "casita":
    case "leche":
    case "asa":
      return add(1, 1, 0.5);
    case "maleta":
    case "marco":
      return add(1, 1, 1);
    case "inserto":
      return add(0, 0, 1, 1, 1, 0.5);
    case "trapecio":
      return add(
        Math.hypot(1, (a - w) / (2 * h)),
        Math.hypot(1, (b - d) / (2 * h)),
        1,
        Math.hypot(1, (a - w) / (2 * h)),
        Math.hypot(1, (b - d) / (2 * h)),
      );
    case "cilindro":
    case "inglete":
    case "esfera":
    case "faja":
      return add(1);
    case "cono":
      return add(Math.hypot(1, w / (2 * d)));
    case "tronco":
    case "conoSesgado": {
      const f = Math.hypot(1, (w - d) / (2 * h));
      return add(f, f);
    }
    case "prisma":
    case "hexagono":
    case "farol":
      return add(
        Math.tan(Math.PI / (k === "prisma" ? 3 : k === "hexagono" ? 6 : 4)),
        k === "farol" ? 0 : 1,
      );
    case "poligonal":
    case "explosiva":
    case "poligonalTapa":
      return add(1 / Math.cos(Math.PI / (k === "poligonal" ? h : b)), 1);
    case "rombo":
      return add(1 / Math.sin(rad(b)), 1);
    case "redonda":
    case "estrellaCaja":
    case "multicapa":
      return add(1, 1);
    case "corazon":
    case "ataud":
    case "elipse":
    case "huevo":
    case "porcion":
      return add(1, 1, 1);
    case "adviento":
      return add(1, 0, 0.5);
    case "petalos":
      return add(1, 0.5);
    case "fortaleza":
      return add(1, 0, 0.5);
    case "caramelo":
      return add(Math.tan(Math.PI / 6));
    case "piramide":
    case "piramideRect":
    case "piramideN":
    case "gema": {
      const rect = k === "piramideRect",
        polygon = k === "piramideN" || k === "gema",
        gem = k === "gema";
      const x = (w / 2) * (polygon ? Math.cos(Math.PI / h) : 1),
        y = rect ? d / 2 : x,
        z = rect ? h : gem ? d / 2 : d;
      const radius = 1 / (Math.hypot(1 / x, 1 / z) + (gem ? 0 : 1 / z));
      const scale = t / (2 * radius);
      v[0] *= 1 + scale;
      if (rect) v[1] += t * (Math.hypot(1, y / z) + y / z);
      v[rect ? 2 : 1] *= 1 + scale;
      return;
    }
    case "oblicuo": {
      const [A, B, C] = [a, b, c].map(rad);
      const [x, y, z] = [A, B, C].map(Math.cos);
      const volume = Math.sqrt(1 + 2 * x * y * z - x * x - y * y - z * z);
      if (volume > 0)
        add(Math.sin(C) / volume, Math.sin(B) / volume, Math.sin(A) / volume);
      return;
    }
  }
}
export function forStock(
  k,
  requested,
  { stock: t, tolerance: r, innerStock } = { stock: 0.3, tolerance: 0.1 },
) {
  validate(k, requested);
  if (!(t >= 0.01 && t <= 5 && r >= 0 && r <= 5))
    throw new RangeError(
      tr("Revisa el grosor y la reserva.", "Check thickness and allowance."),
    );
  if (
    innerStock !== undefined &&
    (!["cuaderno", "soma"].includes(k) ||
      !Number.isFinite(innerStock) ||
      innerStock < 0.01 ||
      innerStock > t)
  )
    throw new RangeError(
      tr(
        "El grosor interior debe estar entre 0,01 mm y el exterior.",
        "Inner thickness must be between 0.01 mm and the outer thickness.",
      ),
    );
  const inner = innerStock ?? t;
  const v = requested.slice();
  compensate(k, v, t);
  const gapIndex = labels(k).indexOf("Holgura");
  // At least two layers plus the cutting allowance and 0.05 mm running clearance.
  const target = Math.max(2 * t + r + 0.05, requested[gapIndex] ?? 0);
  const profile = {
    stock: t,
    ...(innerStock !== undefined ? { innerStock } : {}),
    relief: ((k === "soma" ? (t + inner) / 2 : inner) + r) / 2,
    flat: flat.has(k),
    values: v,
  };
  if (gapIndex >= 0) v[gapIndex] = target;
  // The lid of a suitcase or layered explosion box sits above the walls.
  // Keep the underside of that lid at the requested internal height.
  if (k === "maleta" || k === "multicapa")
    v[k === "maleta" ? 2 : 1] -= v[gapIndex];

  if (k === "separador") v[5] = Math.max(0.1, t + r + 0.02);
  if (k === "casita") {
    // Keep the side windows free and retain a positive tip on the roof tabs.
    const [w, d, h, rise] = v;
    const standard = Math.min(7, h * 0.18, d * 0.16, w * 0.15);
    profile.tabDepth = Math.min(
      Math.max(standard, 2 * t + r + 0.5),
      h * 0.26,
      d * 0.24,
      w * 0.23,
      Math.hypot(w / 2, rise) * 0.36,
    );
  }
  if (k === "maleta")
    profile.skirt = Math.max(v[2] * 0.45, target + t + r + 0.25);
  if (k === "cajon") profile.gap = target;
  if (k === "cuaderno") profile.gap = Math.max(0.5, (t + inner) / 2 + r + 0.05);
  if (k === "carrusel") profile.gap = Math.max(1.5, t + r + 0.05);
  // On a polygon or a curved lid the radial expansion is not the shortest
  // distance between the walls. Measure the actual outlines before export.
  for (let pass = 0; pass < 6; pass++) {
    const g = make(k, v, profile);
    if (gapIndex >= 0) {
      profile.gap = v[gapIndex];
      if (covered.includes(k) || k === "explosiva") {
        const faces = model3d(k, v, g).draw(1);
        const side = clearance(
          faces[0].points,
          faces.find((f) => f.part === (k === "explosiva" ? 1 : 2)).points,
        );
        if (side < target - 1e-6 && side > 0 && pass < 5) {
          v[gapIndex] *= (target / side) * 1.001;
          continue;
        }
        profile.gap = side;
      }
    }
    if (innerStock !== undefined) {
      const cover = "Cover 1 / Cubierta 1 " + t + " mm";
      const pages = "Parts 2-6 / Piezas 2-6 " + inner + " mm";
      g.stockLabel =
        k === "soma"
          ? "Faces / Caras " +
            t +
            " mm - Separate strips / Tiras aparte " +
            inner +
            " mm"
          : cover + " - " + pages;
      g.parts.forEach((p, i) => {
        p.stockLabel = k === "soma" ? g.stockLabel : i ? pages : cover;
        if (k === "soma") {
          const block = "Block / Bloque " + (i + 1) + " - ";
          p.board.stockLabel = block + "Faces / Caras " + t + " mm";
          p.paper.stockLabel = block + "Strips / Tiras " + inner + " mm";
          p.sheets = [p.board, p.paper];
        }
      });
      g.splitStock = k === "cuaderno";
      if (k === "soma") g.sheets = g.parts.flatMap((p) => p.sheets);
    }
    g.adjustment = profile;
    return g;
  }
}
