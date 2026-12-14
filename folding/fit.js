import { covered } from "./surfaces.js";

// Measure clearance normal to the folded outlines, even on a concave lid.
// Check both sets of vertices and crossings of segment interiors.
export function clearance(inner, outer) {
  let gap = Infinity;
  function scan(A, B) {
    for (let i = 0; i < A.length; i++) {
      const a = A[i],
        b = A[(i + 1) % A.length],
        dx = b.x - a.x,
        dy = b.y - a.y;
      let inside = false;
      for (let j = 0; j < B.length; j++) {
        const p = B[j],
          q = B[(j + 1) % B.length],
          x = q.x - p.x,
          y = q.y - p.y;
        const u = a.x - p.x,
          v = a.y - p.y;
        if (p.y > a.y !== q.y > a.y && u < (x * v) / y) inside = !inside;
        const det = x * dy - y * dx;
        if (det) {
          const t = (y * u - x * v) / det,
            s = (dy * u - dx * v) / det;
          if (t > 0 && t < 1 && s > 0 && s < 1) return false;
        }
        const k = Math.max(
          0,
          Math.min(1, (x * u + y * v) / (x * x + y * y || 1)),
        );
        gap = Math.min(gap, Math.hypot(u - x * k, v - y * k));
      }
      if (A === inner && !inside) return false;
    }
    return true;
  }
  return scan(inner, outer) && scan(outer, inner) ? gap : 0;
}
export function seams(faces) {
  // Cluster near-equal coordinates without splitting points on a rounding boundary.
  const counts = new Map(),
    coords = new Map(),
    eps = 1e-7;
  function coordinate(x) {
    const key = Math.floor(x / eps);
    for (let i = key - 1; i <= key + 1; i++)
      if (Math.abs(coords.get(i) - x) < eps) return i;
    coords.set(key, x);
    return key;
  }
  const id = (p) =>
    [coordinate(p.x), coordinate(p.y), coordinate(p.z)].join(",");
  for (const { points } of faces)
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      if (a.distanceTo(b) < 1e-6) return;
      const key = [id(a), id(b)].sort().join(";");
      counts.set(key, (counts.get(key) || 0) + 1);
    });
  return {
    open: [...counts.values()].filter((n) => n === 1).length,
    paired: [...counts.values()].filter((n) => n >= 2).length,
  };
}
const mm = (x) =>
  x.toLocaleString("es-ES", { maximumFractionDigits: 3 }) + " mm";
export function inspect(model, stock, tolerance) {
  const {
    k,
    values: [w, d, h, a, b, c],
  } = model;
  const faces = model.draw(1);
  const joint = closure(k, model.values, faces);
  const group = (i) => faces.filter((f) => f.part === i);
  let margin = null,
    warning = false,
    notes = [];
  function check(label, gap, layers, action) {
    const usable = gap - stock * layers - tolerance;
    margin = margin === null ? usable : Math.min(margin, usable);
    notes.push(
      label +
        " de " +
        mm(gap) +
        " − " +
        mm(stock * layers) +
        " de papel − " +
        mm(tolerance) +
        " de reserva = " +
        mm(usable) +
        ".",
    );
    if (usable < 1e-7) {
      warning = true;
      notes.push(action);
    }
  }
  if (["explosiva", "tapa", ...covered].includes(k)) {
    const cover = covered.includes(k) ? 2 : 1;
    const gap = clearance(group(0)[0].points, group(cover)[0].points);
    check(
      "Separación mínima lateral",
      gap,
      2,
      "Aumenta la holgura o usa papel más fino.",
    );
    notes.push("Incluye una capa extra en la unión de la tapa.");
    const lid =
      cover === 2 ? model.plans[3].p.faces[0][2][1] : k === "tapa" ? a : h;
    const height =
      cover === 2 ? model.plans[1].p.faces[0][2][1] : k === "tapa" ? h : d;
    if (lid > height) {
      warning = true;
      notes.push("El faldón de la tapa sobrepasa el fondo. Reduce su altura.");
    }
  } else if (k === "cajon") {
    check(
      "Juego por lado de la funda",
      1,
      2,
      "Usa papel más fino en la costura de la funda.",
    );
  } else if (k === "separador") {
    check("Ancho de ranura", c, 1, "Ensancha la ranura.");
    if (c > stock * 2 + tolerance) notes.push("La ranura puede quedar floja.");
  } else if (k === "inserto") {
    check(
      "Espacio bajo el fondo",
      h - c,
      1,
      "Reduce la profundidad del hueco.",
    );
    notes.push(
      "Hueco interior estimado de " +
        mm(a - stock) +
        " × " +
        mm(b - stock) +
        ".",
    );
  } else if (k === "almohada") {
    const width = faces[96].points[0].distanceTo(faces[191].points[1]);
    notes.push(
      "Ancho curvado aproximado de " +
        mm(width) +
        ". Los arcos se modelan sin calcular la deformación de las solapas.",
    );
    if (2 * h >= w) {
      warning = true;
      notes.push(
        "Reduce el arco por debajo de medio ancho para poder curvar el papel.",
      );
    }
  } else if (k === "album")
    notes.push(
      "Pila de " + h + " hojas de unos " + mm(stock * h) + " sin compresión.",
    );
  else if (k === "etiqueta")
    notes.push("Pieza plana de " + mm(stock) + " sin pliegues.");
  else if (k === "soma") {
    warning = true;
    notes.push(
      "Los bloques comparten caras sin holgura. El grosor puede impedir el encaje.",
    );
  } else if (
    [
      "caja",
      "tarjetas",
      "bandeja",
      "baja",
      "funda",
      "correo",
      "paneles",
      "marco",
      "bolsa",
      "asa",
      "leche",
    ].includes(k)
  ) {
    const inner = [w, d, h].map((n) => n - stock);
    notes.push(
      "Entre caras interiores, aprox. " +
        inner.map(mm).join(" × ") +
        ", sin solapes.",
    );
    if (Math.min(...inner) <= tolerance) {
      warning = true;
      notes.push("Falta espacio interior.");
    }
  } else if (["cilindro", "faja", "inglete"].includes(k))
    notes.push("Diámetro interior estimado de " + mm(w - stock) + ".");
  else notes.push("Espesor representado de " + mm(stock) + ".");
  if (margin === null && k !== "etiqueta")
    notes.push("Sin cálculo de holgura para esta unión.");
  if (joint) {
    if (joint.open !== joint.expected) {
      warning = true;
      notes.push("Hay bordes que no coinciden en el montaje.");
    } else
      notes.push(
        k === "separador"
          ? "Coinciden los centros de las ranuras."
          : k === "almohada"
            ? "Coinciden los bordes longitudinales."
            : "Coinciden las aristas comprobadas del cuerpo sin espesor.",
      );
  }
  return { margin, warning, joint, detail: notes.join(" ") };
}

// Exclude glue tabs. Open containers have one free edge per side.
export function closure(k, values, faces) {
  const group = (i) => faces.filter((f) => f.part === i);
  const surface = (fs, expected = 0) => ({ ...seams(fs), expected });
  const choose = (fs, idx) => idx.map((i) => fs[i]);
  if (
    [
      "cubo",
      "tetraedro",
      "octaedro",
      "icosaedro",
      "dodecaedro",
      "soma",
      "esfera",
      "gema",
      "oblicuo",
      "estrella3d",
      "piramideN",
    ].includes(k)
  )
    return surface(faces);
  if (covered.includes(k)) {
    const walls = [0, 2].flatMap((i) => {
      const base = group(i)[0];
      return [base, ...group(i + 1).slice(0, base.points.length)];
    });
    return surface(walls, walls.length - 2);
  }
  if (k === "bolsillo") return surface(faces, 55);
  if (k === "almohada") {
    // Only the two longitudinal edges. End flaps bow and overlap.
    const sides = [faces.slice(96, 192), faces.slice(384, 480)];
    const edges = sides.map((side) => [
      side[0].points[0],
      side[0].points[3],
      side.at(-1).points[1],
      side.at(-1).points[2],
    ]);
    const open = edges[0].filter(
      (p, i) => p.distanceTo(edges[1][(i + 2) % 4]) > 1e-6,
    ).length;
    return { open, expected: 0 };
  }
  if (k === "separador") {
    const [, , , cols, rows] = values;
    let open = 0;
    function slot(i, j) {
      const pts = faces[i].points;
      return pts[3 + 4 * j].clone().lerp(pts[4 + 4 * j], 0.5);
    }
    for (let i = 0; i < cols - 1; i++)
      for (let j = 0; j < rows - 1; j++) {
        if (slot(i, j).distanceTo(slot(cols - 1 + j, i)) > 1e-6) open++;
      }
    return { open, expected: 0 };
  }
  if (k === "inserto") return surface(group(0), 4);
  if (k === "piramideRect") return surface(faces.slice(0, 5));
  if (k === "piramide") return surface(choose(faces, [0, 1, 3, 5, 7]));
  if (k === "paneles")
    return surface(Array.from({ length: 6 }, (_, i) => group(i)[0]));
  if (["prisma", "hexagono", "poligonal"].includes(k)) {
    const n = k === "prisma" ? 3 : k === "hexagono" ? 6 : values[2];
    return surface([...faces.slice(0, n), faces[n + 1], faces[2 * n + 1]]);
  }
  if (["bandeja", "tapa", "cajon"].includes(k)) {
    const tray = (i) => choose(group(i), [0, 1, 2, 3, 6]);
    return k === "tapa"
      ? surface([...tray(0), ...tray(1)], 8)
      : k === "cajon"
        ? surface([...tray(0), ...group(1).slice(0, 4)], 12)
        : surface(tray(0), 4);
  }
  if (k === "explosiva")
    return surface(
      [...group(0), ...group(1).filter((_, i) => !i || i % 2)],
      values[4] * 2,
    );
  if (k === "cesta" || k === "marco")
    return surface(choose(group(0), [0, 1, 3, 5, 7]), 4);
  if (k === "expositor") return surface(choose(faces, [0, 1, 2, 3, 6]), 4);
  if (k === "tarjetas") return surface(choose(faces, [0, 3, 6, 9]), 29);
  if (k === "bolsa") return surface(choose(faces, [0, 3, 6, 9]), 8);
  if (k === "asa" || k === "leche")
    return surface(choose(faces, [0, 4, 13, 17]), 8);
  if (k === "curva")
    return surface(
      faces.slice(8).filter((_, j) => j < 144 || (j - 144) % 2 === 0),
      8,
    );
  if (k === "estrella") return surface(faces, values[1] * 2);
  if (k === "sobre") return surface(faces, 12);
  if (k === "botella") return surface(faces, 9);
  if (k === "esquinas") return surface(faces, 20);
  if (k === "album") return surface(faces, 0);
  if (k === "caja") return surface(choose(faces, [0, 3, 6, 9]), 8);
  if (k === "funda" || k === "farol") return surface(faces.slice(0, 4), 8);
  if (k === "correo" || k === "baja")
    return surface(
      choose(faces, k === "correo" ? [0, 1, 2, 4, 6, 8] : [0, 1, 2, 4, 5, 9]),
    );
  if (k === "encajable") return surface(faces, 4);
  if (k === "trapecio") return surface(faces.slice(0, 6));
  if (k === "mesa") return surface(faces.slice(0, 3), 6);
  if (k === "cilindro" || k === "faja")
    return surface(faces.slice(0, 128), 256);
  if (k === "inglete") return surface(faces, 480);
  if (k === "cono") return surface(faces, 360);
  if (k === "tronco" || k === "conoSesgado") return surface(faces, 720);
  return null;
}
