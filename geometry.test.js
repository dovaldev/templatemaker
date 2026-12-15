import test from "node:test";
import assert from "node:assert/strict";
import { models, make, labels } from "./geometry.js";
import { extra } from "./catalog.js";
import { pdf, svg, dxf, sheet } from "./files.js";
import { PDFDocument } from "pdf-lib";
import { coverage } from "./coverage.js";
import { bounds, dist } from "./drawing.js";
import { soma } from "./solids.js";
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-5, x + " != " + y);
const point = (p) => p.map((x) => Math.round(x * 1e5)).join(",");
const length = (lines) => lines.reduce((s, [u, v]) => s + dist(u, v), 0);
function check(g, k) {
  const edges = new Set(),
    degree = new Map();
  for (const [a, b] of [...g.cut, ...g.fold]) {
    assert.ok([...a, ...b].every(Number.isFinite));
    assert.ok(dist(a, b) > 1e-7);
    const id = [point(a), point(b)].sort().join(";");
    assert.ok(!edges.has(id), id);
    edges.add(id);
    for (const [x, y] of [a, b]) {
      assert.ok(x >= g.x - 1e-5 && x <= g.x + g.width + 1e-5);
      assert.ok(y >= g.y - 1e-5 && y <= g.y + g.height + 1e-5);
    }
  }
  for (const v of g.cut.flat())
    degree.set(point(v), (degree.get(point(v)) || 0) + 1);

  const odd = [...degree.values()].filter((n) => n % 2).length;
  assert.equal(odd, 0);
}
test("Cobertura de tipos y modelos adicionales", () => {
  const ids = Object.values(coverage).flatMap((v) => v.split(" "));
  assert.equal(Object.keys(coverage).length, 40);
  assert.equal(new Set(ids).size, 44);
  for (const id of ids) assert.ok(Object.hasOwn(models, id));
  assert.equal(Object.keys(models).length, 79);
});
for (const [k, [, v]] of Object.entries(models))
  test(k, async () => {
    const g = make(k, v),
      size = sheet(g, "A4");
    assert.equal(labels(k).length, v.length);
    assert.ok(size);
    check(g, k);
    if (!extra[k])
      assert.equal(
        g.fold.length,
        k === "estrella"
          ? 10
          : g.faces.length - (["tapa", "cajon"].includes(k) ? 2 : 1),
      );
    assert.ok(g.cut.length);
    assert.match(svg(g), /CC0/);
    assert.doesNotMatch(svg(g), /NaN|Infinity|undefined/);
    assert.match(dxf(g), /CC0/);
    assert.equal(
      dxf(g).split("LINE\r\n").length - 1,
      g.cut.length + g.fold.length,
    );
    const doc = await PDFDocument.load(await pdf(g, size));
    assert.match(doc.getSubject(), /CC0/);
    const sizes = Array.isArray(size[0]) ? size : [size];
    assert.equal(doc.getPageCount(), sizes.length);
    doc.getPages().forEach((p, i) => {
      near((p.getWidth() * 25.4) / 72, sizes[i][0]);
      near((p.getHeight() * 25.4) / 72, sizes[i][1]);
    });
  });
test("Escala y mosaico", async () => {
  const g = make("bandeja", [300, 150, 20]);
  assert.equal(sheet(g, "A4"), null);
  assert.deepEqual(sheet(g, "Libre"), [354, 204]);
  const doc = await PDFDocument.load(await pdf(g, sheet(g, "Mosaico A4")));
  assert.equal(doc.getPageCount(), 2);
  near(make("cilindro", [100, 80]).width, 100 * Math.PI + 10);
  assert.equal(sheet(make("paneles", [50, 50, 50]), "A4").length, 6);
});
test("Cierres poligonales sin cruces entre caras y pestañas", () => {
  for (let n = 3; n <= 24; n++) {
    const g = make("poligonal", [62, 66, n]);
    check(g, "poligonal");
    const cross = ([x, y], [a, b], [u, v]) =>
      (a - x) * (v - y) - (b - y) * (u - x);
    for (const [a, b] of g.cut)
      for (const [c, d] of g.cut)
        assert.ok(
          !(
            cross(a, b, c) * cross(a, b, d) < -1e-6 &&
            cross(c, d, a) * cross(c, d, b) < -1e-6
          ),
          "cruce en " + n,
        );
  }
});
test("Medidas de sólidos, gajos, bandas y corona circular", () => {
  for (const [k, n] of Object.entries({
    cubo: 6,
    tetraedro: 4,
    octaedro: 8,
    dodecaedro: 12,
    icosaedro: 20,
  })) {
    const g = make(k, [23]);
    const tabs = g.marks.length / 2;
    assert.equal(g.faces.length, n + tabs);
    assert.equal(g.fold.length, n - 1 + tabs);
    assert.equal(g.cut.length, 6 * tabs);
    for (const f of g.faces.slice(0, n))
      f.forEach((p, i) => near(dist(p, f[(i + 1) % f.length]), 23));
  }
  const blocks = make("soma", [15]);
  assert.equal(blocks.parts.length, 7);
  assert.equal(soma.flat().length, 27);
  assert.equal(blocks.faces.length, 122 + 129);
  for (const p of blocks.parts) assert.equal(p.marks.length, 2 * p.glue.length);
  const ball = make("esfera", [100, 6, 6]);
  assert.equal(ball.parts.length, 6);
  near(bounds(ball.parts[0].faces[0]).height, 50 * Math.PI);
  near(bounds(ball.parts[0].faces[0]).width * 6, 100 * Math.PI);
  for (const k of [
    "corazon",
    "huevo",
    "rombo",
    "redonda",
    "poligonalTapa",
    "elipse",
    "ataud",
    "porcion",
    "estrellaCaja",
  ]) {
    const { parts: p } = make(k, models[k][1]);
    for (const i of [0, 2])
      near(length(p[i].cut), dist(...p[i + 1].faces[0].slice(0, 2)));
  }
  const frustum = make("tronco", [80, 20, 60]);
  near(dist(frustum.faces[0][0], frustum.faces[0].at(-1)), Math.hypot(30, 60));
});
test("Valores inválidos y planos que se cruzan", () => {
  for (const [k, v] of [
    ["esfera", [12, 4.1, 10]],
    ["estrella", [50, Infinity]],
    ["inglete", [100, 10, 60, -60, 0]],
    ["oblicuo", [50, 50, 50, 20, 20, 145]],
    ["separador", [15, 15, 12, 100000, 1, 1]],
    ["marco", [30, 30, 10, 20]],
    ["inserto", [30, 30, 20, 15, 15, 10, 20]],
    ["almohada", [70, 50, 30, 10]],
  ])
    assert.throws(() => make(k, v), RangeError);
});
test("Caja que explota, almohada, bandeja, sobre, elipse y huevo", () => {
  const sample = (k) => make(k, models[k][1]);
  const [open, cover] = sample("explosiva").parts;
  assert.equal(open.faces.length, 7);
  assert.equal(cover.faces.length, 13);
  assert.ok(cover.faces[0][0][1] < open.faces[0][0][1]);
  assert.equal(sample("almohada").fold.length, 386);
  assert.equal(sample("inserto").parts.length, 2);
  assert.equal(sample("sobre").fold.length, 4);
  for (const k of ["elipse", "huevo"]) {
    const [base, , lid] = sample(k).parts;
    near(base.width, models[k][1][0]);
    near(lid.width - base.width, 2 * models[k][1][4]);
    near(lid.height - base.height, 2 * models[k][1][4]);
  }
  const star = make("estrella3d", [200, 76, 152, 5]);
  assert.equal(star.parts.length, 10);
});
test("Las curvas de hendido mantienen el patrón discontinuo en SVG", () => {
  const g = make("almohada", models.almohada[1]);
  const data = svg(g).split('id="fold"')[1].split("</g>")[0];
  assert.match(data, /stroke-dasharray/);
  const runs = data
    .split("M")
    .slice(1)
    .map((s) => s.split("L").length);
  assert.equal(
    runs.reduce((a, b) => a + b),
    g.fold.length,
  );
  assert.equal(
    runs.reduce((a, b) => a + Math.floor(b / 96), 0),
    4,
  );
});
test("Papelería con medidas reales y pliegues alternos", () => {
  const band = make("faja", [64, 48, 9]);
  near(band.width, 64 * Math.PI + 9);
  near(band.height, 48);
  const album = make("album", [43, 64, 6]);
  near(album.width, 258);
  assert.equal(album.reverse.length, 2);
  assert.equal(album.fold.length, 5);
  assert.match(dxf(album), /reverse/);
  assert.equal(make("esquinas", [28, 5]).parts.length, 4);
  assert.throws(() => make("mesa", [90, 46, 92]), RangeError);
  assert.throws(() => make("bolsillo", [90, 45, 24]), RangeError);
  assert.throws(() => make("botella", [62, 92, 55]), RangeError);
});
test("Separación íntegra de bandejas, tapas y fundas", () => {
  for (const id of ["tapa", "cajon"]) {
    const g = make(id, models[id][1]);
    assert.equal(g.parts.length, 2);
    for (const p of g.parts) check(p, id);
    for (const key of ["cut", "fold", "faces"])
      assert.equal(g.parts.flatMap((p) => p[key]).length, g[key].length);
  }
  const big = make("tapa", [120, 110, 50, 30, 1]);
  assert.equal(sheet(big, "A4"), null);
  assert.ok(sheet(big.parts[1], "A4"));
});
