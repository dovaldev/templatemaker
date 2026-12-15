import { contacts } from "./contact.js";
import { tr, units } from "../locale.js";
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
export function inspect(model, stock, tolerance, unit = "mm") {
  const mm = (x) =>
    (x / units[unit]).toLocaleString(tr("es-ES", "en-US"), {
      maximumFractionDigits: unit === "mm" ? 3 : 6,
    }) +
    " " +
    unit;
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
  const inner = model.g.adjustment?.innerStock ?? stock;
  function check(label, gap, layers, action, gauge = stock) {
    const usable = gap - gauge * layers - tolerance;
    margin = margin === null ? usable : Math.min(margin, usable);
    notes.push(
      label +
        tr(" de ", " of ") +
        mm(gap) +
        " − " +
        mm(gauge * layers) +
        tr(" de papel − ", " of paper − ") +
        mm(tolerance) +
        tr(" de reserva = ", " allowance = ") +
        mm(usable) +
        ".",
    );
    if (usable < 1e-7) {
      warning = true;
      notes.push(action);
    }
  }
  if (model.g.adjustment && k === "cuaderno") {
    // Two folded signatures, plus one pocket and its folded tab on
    // each cover. All eight layers share the pocket margins.
    check(
      tr(
        "Espacio interior del lomo para hojas y bolsillos",
        "Inside spine for pages and pockets",
      ),
      h - stock,
      8,
      tr(
        "Usa material más fino para conservar el lomo.",
        "Use thinner stock to keep the spine size.",
      ),
      inner,
    );
  }
  if (model.g.adjustment && k === "soma") {
    check(
      tr(
        "Espacio entre paredes para dos pestañas opuestas",
        "Space between walls for two opposing tabs",
      ),
      w - stock,
      2,
      tr(
        "Usa material más fino para conservar la arista.",
        "Use thinner stock to keep the edge length.",
      ),
      inner,
    );
  }
  if (k === "casita") {
    const usable =
      model.g.adjustment?.tabDepth ?? Math.min(7, h * 0.18, d * 0.16, w * 0.15);
    check(
      tr("Ancho de las pestañas", "Glue tab width"),
      usable,
      2,
      tr(
        "Usa papel más fino para poder doblar las pestañas.",
        "Use thinner stock to allow the tabs to fold.",
      ),
    );
  } else if (
    ["adviento", "maleta", "multicapa", "cuaderno", "carrusel"].includes(k)
  ) {
    const gap =
      model.g.adjustment?.gap ??
      (k === "cuaderno" ? 0.5 : k === "carrusel" ? 1.5 : a);
    check(
      tr("Separación entre piezas", "Gap between parts"),
      gap,
      1,
      tr(
        "Usa papel más fino o aumenta la separación.",
        "Use thinner stock or increase the gap.",
      ),
      (stock + inner) / 2,
    );
  } else if (["explosiva", "tapa", ...covered].includes(k)) {
    const cover = covered.includes(k) ? 2 : 1;
    const gap = clearance(group(0)[0].points, group(cover)[0].points);
    check(
      tr("Separación mínima lateral", "Minimum side gap"),
      gap,
      2,
      tr(
        "Aumenta la holgura o usa papel más fino.",
        "Increase clearance or use thinner paper.",
      ),
    );
    notes.push(
      tr(
        "Incluye una capa extra en la unión de la tapa.",
        "Includes an extra layer at the lid seam.",
      ),
    );
    const lid =
      cover === 2 ? model.plans[3].p.faces[0][2][1] : k === "tapa" ? a : h;
    const height =
      cover === 2 ? model.plans[1].p.faces[0][2][1] : k === "tapa" ? h : d;
    if (lid > height) {
      warning = true;
      notes.push(
        tr(
          "El faldón de la tapa sobrepasa el fondo. Reduce su altura.",
          "The lid extends past the base. Reduce the lid height.",
        ),
      );
    }
  } else if (k === "cajon") {
    check(
      tr("Juego por lado de la funda", "Sleeve gap per side"),
      model.g.adjustment?.gap ?? 1,
      2,
      tr(
        "Usa papel más fino en la costura de la funda.",
        "Use thinner stock at the sleeve seam.",
      ),
    );
  } else if (k === "separador") {
    check(
      tr("Ancho de ranura", "Slot width"),
      c,
      1,
      tr("Ensancha la ranura.", "Widen the slot."),
    );
    if (c > stock * 2 + tolerance)
      notes.push(tr("La ranura puede quedar floja.", "The slot may be loose."));
  } else if (k === "inserto") {
    check(
      tr("Espacio bajo el fondo", "Space under the insert"),
      h - c,
      1,
      tr("Reduce la profundidad del hueco.", "Reduce the recess depth."),
    );
    notes.push(
      tr("Hueco interior estimado de ", "Estimated inside opening of ") +
        mm(a - stock) +
        " × " +
        mm(b - stock) +
        ".",
    );
  } else if (k === "almohada") {
    const width = faces[96].points[0].distanceTo(faces[191].points[1]);
    notes.push(
      tr("Ancho curvado aproximado de ", "Approximate curved width of ") +
        mm(width) +
        tr(
          ". Los arcos se modelan sin calcular la deformación de las solapas.",
          ". The arcs do not account for flap deformation.",
        ),
    );
    if (2 * h >= w) {
      warning = true;
      notes.push(
        tr(
          "Reduce el arco por debajo de medio ancho para poder curvar el papel.",
          "Keep the arc height below half the width.",
        ),
      );
    }
  } else if (k === "album")
    notes.push(
      tr("Pila de ", "Stack of ") +
        h +
        tr(" hojas de unos ", " sheets measuring about ") +
        mm(stock * h) +
        tr(" sin compresión.", " before compression."),
    );
  else if (k === "etiqueta")
    notes.push(
      tr("Pieza plana de ", "Flat piece measuring ") +
        mm(stock) +
        tr(" sin pliegues.", " thick with no folds."),
    );
  else if (k === "soma") {
    notes.push(
      tr(
        "Los siete bloques se separan según el grosor. El conjunto puede sobresalir del cubo ideal.",
        "The seven blocks are spaced by stock thickness. The assembly can extend beyond the ideal cube.",
      ),
    );
  } else if (
    [
      "caja",
      "tarjetas",
      "bandeja",
      "libro",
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
    const inner = [w, d, h].map(
      (n, i) =>
        n -
        stock *
          (i === 2 && ["bandeja", "bolsa", "asa", "leche"].includes(k)
            ? 0.5
            : 1),
    );
    notes.push(
      tr(
        "Entre caras interiores, aprox. ",
        "Approximate inside dimensions of ",
      ) +
        inner.map(mm).join(" × ") +
        tr(", sin solapes.", ", excluding overlaps."),
    );
    if (Math.min(...inner) <= tolerance) {
      warning = true;
      notes.push(tr("Falta espacio interior.", "Insufficient interior space."));
    }
  } else if (["cilindro", "faja", "inglete"].includes(k))
    notes.push(
      tr("Diámetro interior estimado de ", "Estimated inside diameter of ") +
        mm(w - stock) +
        ".",
    );
  else
    notes.push(
      tr("Espesor representado de ", "Simulated thickness of ") +
        mm(stock) +
        ".",
    );
  if (margin === null && k !== "etiqueta")
    notes.push(
      tr(
        "Sin cálculo de holgura para esta unión.",
        "Clearance is not calculated for this joint.",
      ),
    );
  if (joint) {
    if (
      joint.open !== joint.expected ||
      joint.parts?.some((c) => c.open !== c.expected)
    ) {
      warning = true;
      notes.push(
        tr(
          "Hay bordes que no coinciden en el montaje.",
          "Some edges do not line up.",
        ),
      );
    } else
      notes.push(
        k === "separador"
          ? tr("Coinciden los centros de las ranuras.", "Slot centers line up.")
          : k === "almohada"
            ? tr("Coinciden los bordes longitudinales.", "Long edges line up.")
            : tr(
                "Coinciden las aristas comprobadas del cuerpo sin espesor.",
                "The checked edges line up before adding thickness.",
              ),
      );
  }
  if (k === "maleta" && model.g.adjustment)
    check(
      tr("Solape vertical de la tapa", "Vertical lid overlap"),
      (model.g.adjustment.skirt ?? h * 0.45) - a,
      1,
      tr(
        "Aumenta la altura o reduce el grosor.",
        "Increase the height or use thinner stock.",
      ),
    );
  const final = model.draw(1, 0, stock);
  const conflicts = contacts(final, stock).filter((c) => c.kind !== "skin");
  // Once the clearance falls below one sheet thickness, the spring
  // motion can cross an opposite tab even when the final pose fits.
  let travelLimit = 1;
  if (k === "soma" && model.g.adjustment && w <= 4 * stock + tolerance) {
    let clear = 0;
    for (let i = 1; i <= (model.g.sheets ? 100 : 72); i++) {
      const hits = contacts(model.draw(i / 100, 0, stock), stock);
      if (hits.every((hit) => hit.kind === "skin")) clear = i;
      if (hits.some((hit) => hit.kind === "cross")) {
        travelLimit = clear / 100;
        notes.push(
          tr("Las pestañas se cruzan al plegar.", "Tabs cross during folding."),
        );
        break;
      }
    }
  }
  const blocked =
    travelLimit < 1 ||
    conflicts.length > 0 ||
    (margin !== null && margin < 1e-7);
  let limit = 1;
  if (blocked) {
    warning = true;
    // Stop before insertion, not at an invented percentage of allowable force.
    limit = [
      "tapa",
      "cajon",
      "explosiva",
      "multicapa",
      "adviento",
      "separador",
      ...covered,
    ].includes(k)
      ? 0.7
      : model.plans.length > 1
        ? 0.36
        : 0.5;
    if (travelLimit < 1) limit = travelLimit;
    else if (conflicts.some(({ a, b }) => final[a].glue || final[b].glue)) {
      // Thick tabs can collide well before the usual insertion stage.
      // Stop at the last clear slider position, including along the reverse path.
      let lastClear = 0;
      for (let i = 1; i <= Math.round(limit * 100); i++) {
        const frame = model.draw(i / 100, 0, stock);
        const hits = contacts(frame, stock);
        if (hits.every((c) => c.kind === "skin")) lastClear = i;
        if (hits.some((c) => c.kind === "cross")) {
          limit = lastClear / 100;
          break;
        }
      }
      limit = Math.min(limit, lastClear / 100);
    }
    if (conflicts.length) {
      const { a, b } = conflicts[0],
        x = final[a].part + 1,
        y = final[b].part + 1;
      notes.push(
        x === y
          ? tr("Solape dentro de la pieza ", "Overlap within part ") + x + "."
          : tr(
              "Interferencia entre las piezas ",
              "Interference between parts ",
            ) +
              x +
              tr(" y ", " and ") +
              y +
              ".",
      );
    }
    notes.push(
      tr(
        "Vista detenida antes del cierre. Reduce el grosor o revisa las medidas.",
        "Preview stopped before closure. Reduce thickness or check dimensions.",
      ),
    );
  }
  return { margin, warning, joint, conflicts, limit, detail: notes.join(" ") };
}

// Exclude glue tabs. Open containers have one free edge per side.
export function closure(k, values, faces) {
  faces = faces.filter((f) => !f.glue);
  const group = (i) => faces.filter((f) => f.part === i);
  const surface = (fs, expected = 0) => ({ ...seams(fs), expected });
  // Count open boundaries per part. Matching edges on two separate parts
  // (e.g. the strap resting on a lid) are not seams within either net.
  const boundaries = {
    mochila: [3, 4, 8, 8],
    bolso: [8],
    maleta: [4, 4, 8, 8, 8],
    multicapa: [4, 4, 4, 4],
    petalos: [4 * 24],
    mariposa: [2 * 10 + 6],
    caramelo: [2 * 6],
    popup: [6, 10, 64],
    carrusel: [8, 8, 8, 8, 8, 8, 0],
    fortaleza: [52, 52, 52, 52, 24, 24, 24, 24],
    cuaderno: [8, 6, 6, 4, 4, 8],
  };
  if (k === "adviento" || Object.hasOwn(boundaries, k)) {
    const expected =
      k === "adviento"
        ? Array.from({ length: 48 }, (_, i) => (i % 2 ? 8 : 4))
        : boundaries[k];
    const checks = expected.map((n, i) =>
      surface(k === "fortaleza" && i < 4 ? group(i).slice(0, 5) : group(i), n),
    );
    return {
      open: checks.reduce((n, c) => n + c.open, 0),
      paired: checks.reduce((n, c) => n + c.paired, 0),
      expected: expected.reduce((a, b) => a + b),
      parts: checks,
    };
  }
  if (k === "casita") return surface(faces.slice(0, 7));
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
  // Four crenellated parapets (seven horizontal, six vertical edges each),
  // three open journal edges per cover plus the two spine ends, or four frame lips.
  if (k === "castillo") return surface(faces.slice(0, 5), 4 * 13);
  if (k === "diario") return surface(faces, 8);
  if (k === "vitrina") return surface(faces.slice(0, 9), 4);
  if (k === "libro") return surface(faces.slice(0, 6));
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
