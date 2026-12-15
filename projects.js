// Original CC0 designs. Part coordinates and assembly offsets are in millimeters.
// Angles belong to the child panel, numbered in the same order as the net.
import { piece, box, seq, regular, add } from "./drawing.js";
import { craft } from "./crafts.js";
const WHD = ["Ancho", "Fondo", "Alto"];
export const projects = {},
  projectEnglish = {};
function define(id, es, en, defaults, labels, steps, english) {
  projects[id] = [es, defaults, steps, labels];
  projectEnglish[id] = [en, english];
}
define(
  "mochila",
  "Mochila",
  "Backpack",
  [52, 28, 64],
  WHD,
  "Levanta las cuatro paredes y pega las pestañas interiores de las esquinas. Abate la tapa y su solapa. Monta el bolsillo con la abertura hacia arriba, fíjalo al frente y dobla hacia fuera las pestañas de los tirantes y pégalas detrás.",
  "Raise the four walls and glue the corner tabs inside. Fold the top and the short flap over the front. Assemble the open pocket, glue it to the front and fold the strap tabs outward to glue them to the back.",
);
define(
  "bolso",
  "Bolso de regalo",
  "Gift handbag",
  [64, 32, 49, 21],
  [...WHD, "Subida asa"],
  "Recorta las dos asas y los ojales centrales. Levanta los laterales, une las esquinas por dentro y pasa una cinta por los dos ojales para cerrar.",
  "Cut out the handles and the two small eyelets. Raise the sides, glue the corner tabs inside and thread ribbon through the eyelets to close.",
);
define(
  "maleta",
  "Maleta vintage",
  "Vintage suitcase",
  [72, 48, 20, 1],
  [...WHD, "Holgura"],
  "Pega las pestañas de las esquinas por dentro de ambas bandejas. Encaja la mayor sobre la menor. Abre las dos pestañas del asa y pégalas al frontal y sujeta las dos correas al dorso. Pliega las correas sobre la tapa y fija sus extremos con puntos adhesivos.",
  "Glue the corner tabs inside both trays. Fit the larger one over the smaller one. Fold both handle tabs outward and glue them to the front. Secure the two straps at the back, fold them across the lid and fasten the ends with adhesive dots.",
);
define(
  "multicapa",
  "Caja sorpresa de tres niveles",
  "Three-layer explosion box",
  [54, 48, 15, 1],
  ["Lado", "Alto", "Alto tapa", "Holgura"],
  "Centra las tres cruces de mayor a menor y pega únicamente sus bases. Deja los lados libres. Pega las pestañas interiores de la tapa. Levanta los paneles desde dentro hacia fuera y coloca la tapa. Al quitarla, los niveles se abren.",
  "Center the three crosses from largest to smallest. Glue only their bases. Glue the lid corner tabs inside. Raise the loose panels starting with the smallest layer and slip on the lid. Lift it off to release the layers.",
);
define(
  "petalos",
  "Caja de pétalos",
  "Petal box",
  [47, 28],
  ["Lado", "Alto"],
  "Perfora los pétalos y los ocho ojales laterales. Levanta las paredes y ata los pares de ojales de las esquinas con hilo. Dobla los cuatro pétalos y pasa una cinta por sus extremos. Cierra con un lazo, sin pegamento.",
  "Cut the petal holes and eight side eyelets. Raise the walls and tie adjacent corner eyelets together with thread. Fold the four petals inward, lace the tips and tie a bow. No glue needed.",
);
define(
  "mariposa",
  "Caja mariposa",
  "Butterfly box",
  [54, 42, 30],
  WHD,
  "Recorta las alas y perfora los ojales. Levanta las paredes y pega las pestañas de las esquinas por dentro. Dobla las dos medias tapas hacia el centro y las alas hacia arriba por las líneas naranjas. Ata los ojales con un lazo.",
  "Cut the wings and punch the eyelets. Glue the wall tabs inside. Bring the two lid halves to the center, reverse-fold the wings up along the orange lines and tie the eyelets together.",
);
define(
  "adviento",
  "Calendario de Adviento",
  "Advent calendar",
  [28, 34, 25, 1],
  [...WHD, "Holgura"],
  "Cada pareja incluye un cajón y una funda. Numera los frentes del 1 al 24. Pega las cuatro pestañas de cada cajón. Cierra cada funda con su pestaña interior. Forma seis columnas de cuatro fundas con las aberturas al frente. Pega las fundas entre sí e introduce los cajones.",
  "Each pair makes one drawer and its sleeve. Number the fronts 1–24. Glue each drawer’s four corner tabs inside. Glue the seam tab inside each sleeve. Glue the sleeves together in six columns of four, openings facing forward. Slide the drawers in.",
);
define(
  "caramelo",
  "Envoltorio de caramelo",
  "Candy wrapper",
  [23, 74, 26],
  ["Lado", "Largo", "Frontal"],
  "Pega la pestaña lateral dentro del tubo hexagonal. Pliega los seis segmentos de cada extremo hacia el centro, abre las puntas por las líneas naranjas y ata cada cuello con cinta. Para dulces ya envueltos.",
  "Glue the side tab inside the hexagonal tube. Fold the six sections at each end inward. Reverse-fold the tips outward on the orange lines and tie a ribbon around each neck. Use with wrapped candy.",
);
define(
  "popup",
  "Tarjeta pop-up",
  "Pop-up card",
  [84, 65, 21],
  ["Ancho", "Alto", "Profundidad"],
  "Dobla la tarjeta en ángulo recto. Forma un escalón con la tira, pega sus pestañas al fondo y al suelo a una distancia del pliegue igual a la profundidad. Fija solo la parte inferior del corazón al frente del escalón. Comprueba el cierre antes de pegar.",
  "Fold the card to a right angle. Fold the strip into a step. Glue its tabs to the back and floor one step depth from the crease. Attach only the lower heart to the front of the step. Check that the card closes before gluing.",
);
define(
  "carrusel",
  "Carrusel de papel",
  "Paper carousel",
  [94, 62, 27],
  ["Diámetro", "Alto", "Tejado"],
  "Une los dos discos inferiores por el centro con un encuadernador de latón holgado. Pega la costura lateral de cada poste y abre hacia fuera las pestañas de ambos extremos. Pega las inferiores en los cuatro puntos cardinales del disco móvil, a un tercio del diámetro desde el centro. Pega el techo a las pestañas superiores, levanta los ocho triángulos y pega las pestañas por dentro. Gira a mano.",
  "Join the two bottom disks loosely at the center with a paper fastener. Glue each post closed and bend both pairs of end tabs outward. Glue the bottom tabs at the four compass points on the rotating disk, one third of the diameter from center. Glue the canopy to the top tabs, raise its eight triangles and glue the seams inside. Turn by hand.",
);
define(
  "fortaleza",
  "Castillo con murallas",
  "Castle with curtain walls",
  [32, 60, 55],
  ["Lado", "Largo", "Alto"],
  "Monta las cuatro torres y pega sus pestañas por dentro. Dobla las pestañas de las murallas hacia el patio. Pega cada muralla entre dos torres, centrada en sus lados. Deja el portón al frente.",
  "Build four towers and glue their corner tabs inside. Fold the wall tabs toward the courtyard. Attach each wall between two towers at the center of their sides. Keep the gateway at the front.",
);
define(
  "cuaderno",
  "Junk journal con bolsillos",
  "Pocket junk journal",
  [76, 102, 14],
  ["Ancho", "Alto", "Fondo"],
  "Dobla la cubierta por el lomo. Pliega los dos cuadernillos y cóselos por el centro a la cubierta con hilo. Dobla las tres pestañas de cada bolsillo hacia atrás y pégalas en el interior de las tapas. Deja libre la abertura. Rodea el diario con la banda y pega su pestaña interior.",
  "Fold the cover at the spine. Fold both signatures in half and sew their centers to the spine. Fold each pocket’s three tabs behind it and glue them inside the covers. Leave the opening free. Wrap the band around the journal and glue its seam tab inside.",
);

const right = Math.PI / 2;
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  down = [0, 0, -1];
function finish(
  p,
  at = [0, 0, 0],
  x = X,
  y = Y,
  angles = {},
  lift = [0, 0, 0],
) {
  const g = p.end();
  g.rig = { at, x, y, angles, lift };
  g.reverse = g.fold.filter(([a, b]) =>
    g.faces.some(
      (face, j) => angles[j] < 0 && face.includes(a) && face.includes(b),
    ),
  );
  return g;
}
function hole(p, x, y, r) {
  p.hole(regular(16, r).map((v) => add(v, [x, y])));
}
function tray(w, d, h, decorate = () => {}) {
  const p = piece(),
    base = box(0, 0, w, d);
  p.face(base);
  base.forEach((a, i) => {
    const b = base[(i + 1) % 4],
      len = i % 2 ? d : w;
    const at = (u, v) => [
      a[0] + ((b[0] - a[0]) * u + (b[1] - a[1]) * v) / len,
      a[1] + ((b[1] - a[1]) * u - (b[0] - a[0]) * v) / len,
    ];
    const [c, e] = p.flap(a, b, h);
    decorate(p, i, len, at, c, e);
  });
  return p;
}
function arch(length, width, rise, at, x, y, lift) {
  const p = piece();
  p.rect(0, 0, length, width);
  p.rect(-rise, 0, rise, width);
  p.rect(length, 0, rise, width);
  return finish(p, at, x, y, {}, lift);
}
function sleeve(w, d, h, at) {
  const p = piece();
  p.rect(0, 0, w, d);
  p.rect(-h, 0, h, d);
  p.rect(w, 0, h, d);
  p.rect(w + h, 0, w, d);
  return finish(p, at);
}
function bags(k, w, d, h, a, skirt) {
  if (k === "bolso")
    return [
      finish(
        tray(w, d, h, (p, i, l, at, c, e) => {
          if (i % 2) return;
          p.face([c, at(0.16 * w, h + a), at(0.84 * w, h + a), e]);
          p.hole(
            box(0.26 * w, h + 0.21 * a, 0.48 * w, 0.56 * a).map((v) =>
              at(...v),
            ),
          );
          hole(p, ...at(w / 2, h * 0.85), Math.min(w, h) * 0.044);
        }),
        undefined,
        X,
        Y,
        { 2: Math.atan2(0.38 * d, a), 5: Math.atan2(0.38 * d, a) },
      ),
    ];
  if (k === "mochila") {
    const body = tray(w, d, h, (p, i, l, at, c, e) => {
      if (i === 2) {
        const [f, g] = p.flap(c, e, d);
        p.flap(f, g, h * 0.24, w * 0.12);
      }
    });
    // Pocket back is vertical. The fourth wall is omitted at the opening.
    const pw = w * 0.72,
      ph = h * 0.42,
      pd = d * 0.33;
    const pocket = piece();
    pocket.rect(0, 0, pw, ph);
    pocket.rect(0, -pd, pw, pd);
    pocket.rect(0, -pd - ph, pw, ph);
    pocket.rect(-pd, 0, pd, ph);
    pocket.rect(pw, 0, pd, ph);
    return [
      finish(body),
      finish(pocket, [w * 0.14, -0.5, h * 0.1], X, Z, {}, [0, -d, 0]),
      ...[0.32, 0.82].map((x) =>
        arch(
          h * 0.68,
          w * 0.14,
          d * 0.35,
          [w * x, d + d * 0.35, h * 0.16],
          Z,
          [-1, 0, 0],
        ),
      ),
    ];
  }
  const W = w + 2 * a,
    D = d + 2 * a,
    H = skirt ?? h * 0.45;
  const lid = finish(
    tray(W, D, H),
    [-a, -a, h + a],
    X,
    Y,
    { 1: -right, 2: -right, 3: -right, 4: -right },
    [0, 0, h * 1.4],
  );
  return [
    finish(tray(w, d, h)),
    lid,
    arch(
      0.36 * w,
      h * 0.18,
      0.18 * d,
      [0.32 * w, -0.18 * d, 0.32 * h],
      X,
      down,
    ),
    ...[0.13, 0.77].map((x) =>
      arch(D, 0.1 * w, H * 0.9, [x * w, -a, h + a + 0.35], Y, X, lid.rig.lift),
    ),
  ];
}
function explosion(w, h, r, gap) {
  const layers = [1, 0.72, 0.44].map((s, i) =>
    finish(tray(w * s, w * s, h * s), [
      (w * (1 - s)) / 2,
      (w * (1 - s)) / 2,
      0,
    ]),
  );
  const lid = finish(
    tray(w + 2 * gap, w + 2 * gap, Math.min(r, h)),
    [-gap, -gap, h + gap],
    X,
    Y,
    { 1: -right, 2: -right, 3: -right, 4: -right },
    [0, 0, h * 1.2],
  );
  return [...layers, lid];
}
function closures(k, w, d, h) {
  const petal = k === "petalos";
  if (petal) {
    h = d;
    d = w;
  }
  const angles = {};
  let n = 0;
  const p = tray(w, d, h, (p, i, l, at, c, e) => {
    n++;
    if (petal) {
      for (const u of [0.09, 0.91])
        hole(p, ...at(w * u, h * 0.78), Math.min(w, h) * 0.045);
      const length = w * 0.49;
      const arc = seq(25, (j) =>
        at(
          (w / 2) * (1 - Math.cos((Math.PI * j) / 24)),
          h + length * Math.sin((Math.PI * j) / 24),
        ),
      );
      p.face(arc);
      n++;
      hole(p, ...at(w / 2, h + w * 0.415), w * 0.035);
    } else if (i % 2 === 0) {
      const [f, g] = p.flap(c, e, d / 2);
      n++;
      const wing = [
        [0, 0],
        [0.01, 0.22],
        [0.06, 0.38],
        [0.16, 0.45],
        [0.32, 0.42],
        [0.5, 0.28],
        [0.68, 0.42],
        [0.84, 0.45],
        [0.94, 0.38],
        [0.99, 0.22],
        [1, 0],
      ];
      p.face(wing.map(([u, v]) => at(u * w, h + d / 2 + v * w)));
      angles[++n] = -Math.PI * 0.61;
      hole(p, ...at(w * 0.5, h + d / 2 + w * 0.085), w * 0.032);
    }
  });
  return [finish(p, undefined, X, Y, angles)];
}
function advent(w, d, h, gap) {
  const W = w + gap * 2,
    H = h + gap * 2,
    pieces = [];
  for (let i = 0; i < 24; i++) {
    const x = (i % 6) * (W + 1),
      z = Math.floor(i / 6) * (H + 1);
    const drawer = tray(w, d, h);
    hole(drawer, w / 2, -h * 0.7, Math.min(w, h) * 0.1);
    const g = finish(drawer, [x + gap, 0, z + gap], X, Y, {}, [
      0,
      -d * 1.12,
      0,
    ]);
    g.marks = [
      {
        at: [w / 2, -h * 0.3],
        size: Math.min(w, h) * 0.23,
        label: String(i + 1),
      },
    ];
    pieces.push(g, sleeve(W, d, H, [x, 0, z]));
  }
  return pieces;
}
function candy(w, h, f) {
  const p = piece(),
    angles = {},
    neck = 0.32 * w,
    run = 0.68 * w,
    slant = Math.hypot(run, (Math.sqrt(3) * (w - neck)) / 2);
  const slope = Math.atan2((Math.sqrt(3) * (w - neck)) / 2, run);
  let n = 0;
  for (let i = 0; i < 6; i++) {
    const x = w * i;
    p.rect(x, 0, w, h);
    angles[n++] = Math.PI / 3;
    for (const s of [-1, 1]) {
      const y = s === -1 ? 0 : h,
        A = [x + (w - neck) / 2, y + s * slant],
        B = [x + (w + neck) / 2, y + s * slant];
      p.face([[x, y], A, B, [x + w, y]]);
      angles[n++] = slope;
      const flare = Math.atan2((Math.sqrt(3) * (w - neck)) / 2, f);
      const length = Math.hypot(f, (Math.sqrt(3) * (w - neck)) / 2);
      p.face([A, [x, A[1] + s * length], [x + w, B[1] + s * length], B]);
      angles[n++] = -(slope + flare);
    }
  }
  return [finish(p, [-w / 2, (-Math.sqrt(3) * w) / 2, h], X, down, angles)];
}
function pop(w, d, s) {
  const p = piece();
  p.rect(0, 0, w, d);
  p.rect(0, -d, w, d);
  // The two attachment tabs point away from the raised square step.
  const q = piece(),
    width = w * 0.46,
    tab = s * 0.24;
  q.rect(0, 0, width, s);
  q.rect(0, -tab, width, tab);
  q.rect(0, s, width, s);
  q.rect(0, 2 * s, width, tab);
  const card = finish(p),
    step = finish(q, [(w - width) / 2, 0, s], X, Y, {
      1: right,
      2: -right,
      3: right,
    });
  const cut = piece(),
    r = Math.min(0.16 * w, 0.56 * s);
  cut.face(
    seq(64, (j) => {
      const a = (2 * Math.PI * j) / 64;
      return [
        r * Math.sin(a) ** 3,
        (r *
          (13 * Math.cos(a) -
            5 * Math.cos(2 * a) -
            2 * Math.cos(3 * a) -
            Math.cos(4 * a))) /
          16,
      ];
    }),
  );
  return [card, step, finish(cut, [w / 2, s + 0.4, s], X, Z, {}, [0, s, 0])];
}
function merry(d, h, r, gap = 1.5, stock = 0) {
  const R = d / 2,
    rad = R * Math.cos(Math.PI / 8),
    rim = regular(8, R, Math.PI / 8);
  const parts = [];
  for (let i = 0; i < 2; i++) {
    const p = piece();
    p.face(rim);
    hole(p, 0, 0, Math.min(1.7, d * 0.04));
    parts.push(finish(p, [0, 0, i * gap], X, Y, {}, [0, 0, i * h * 0.3]));
  }
  const a = Math.max(d * 0.075, 2 * stock + 0.5);
  for (const [x, y] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    const post = piece();
    for (let j = 0; j < 4; j++) post.rect(j * a, 0, a, h);
    parts.push(
      finish(
        post,
        [(x * d) / 3 - a / 2, (y * d) / 3 - a / 2, gap],
        X,
        Z,
        { 1: -right, 2: -right, 3: -right },
        [0, 0, h * 0.3],
      ),
    );
  }
  const p = piece(),
    angles = {};
  p.face(rim);
  rim.forEach((v, i) => {
    const u = rim[(i + 1) % 8],
      length = Math.hypot(rad, r);
    const mid = add(v, u).map((s) => (s * (1 + length / rad)) / 2);
    p.face([v, mid, u]);
    angles[i + 1] = Math.PI - Math.atan2(r, rad);
  });
  parts.push(finish(p, [0, 0, h + gap], X, Y, angles, [0, 0, h]));
  return parts;
}
function fortress(w, d, h) {
  const span = w + d,
    result = [];
  for (const x of [0, span])
    for (const y of [0, span]) {
      const [tower] = craft("castillo", [w, w, h]);
      tower.rig = { at: [x, y, 0], x: X, y: Y };
      result.push(tower);
    }
  const top = h * 0.68,
    b = Math.min(w * 0.2, d * 0.15);
  const walls = [
    [[w, w / 2, 0], X],
    [[span + w / 2, w, 0], Y],
    [
      [span, span + w / 2, 0],
      [-1, 0, 0],
    ],
    [
      [w / 2, span, 0],
      [0, -1, 0],
    ],
  ];
  walls.forEach(([at, x], i) => {
    const p = piece(),
      poly = [
        [0, 0],
        [d, 0],
      ];
    for (let n = 9; n > 0; n--) {
      const y = n % 2 ? top : top * 0.85;
      poly.push([(n * d) / 9, y], [((n - 1) * d) / 9, y]);
    }
    p.face(poly);
    p.rect(-b, 0, b, top);
    p.rect(d, 0, b, top);
    if (!i) p.hole(box(0.32 * d, 0.03 * top, 0.36 * d, 0.66 * top));
    result.push(finish(p, at, x, Z, { 1: -right, 2: -right }));
  });
  return result;
}
function journal(w, h, d, gap = 0.5) {
  const [cover] = craft("diario", [w, h, d]);
  cover.rig = { at: [0, 0, 0], x: X, y: Y };
  const result = [cover];
  for (const x of [0.33 * d, 0.67 * d]) {
    const p = piece();
    p.rect(0, 0, w * 0.9, h * 0.9);
    p.rect(-w * 0.9, 0, w * 0.9, h * 0.9);
    // Center crease lies along +Y. Fold the left leaf toward the right.
    const a = Math.atan2(d * 0.105, w * 0.9);
    result.push(
      finish(p, [x, 0.05 * h, gap], [Math.sin(a), 0, Math.cos(a)], Y, {
        1: Math.PI - 2 * a,
      }),
    );
  }
  for (const x of [0.6, d - 0.6]) {
    const p = piece();
    p.rect(0, 0, w * 0.38, h * 0.74);
    result.push(finish(p, [x, h * 0.13, w * 0.53], Z, Y));
  }
  result.push(
    sleeve(d + 4 * gap, h * 0.14, w + 4 * gap, [-2 * gap, 0.43 * h, -2 * gap]),
  );
  return result;
}
export function project(k, v, profile) {
  switch (k) {
    case "bolso":
    case "mochila":
    case "maleta":
      return bags(k, ...v, profile?.skirt);
    case "multicapa":
      return explosion(...v);
    case "petalos":
    case "mariposa":
      return closures(k, ...v);
    case "adviento":
      return advent(...v);
    case "caramelo":
      return candy(...v);
    case "popup":
      return pop(...v);
    case "carrusel":
      return merry(...v, profile?.gap, profile?.stock);
    case "fortaleza":
      return fortress(...v);
    case "cuaderno":
      return journal(...v, profile?.gap);
    default:
      return null;
  }
}
