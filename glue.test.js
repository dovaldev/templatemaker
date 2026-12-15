import test from "node:test";
import assert from "node:assert/strict";
import { models, make } from "./geometry.js";
import { sheet } from "./files.js";
import { model3d } from "./folding/engine.js";
import { contacts } from "./folding/contact.js";
import { v } from "./folding/math.js";
import { added, methods } from "./qa/joins.js";
const curved = new Set(["esfera", "cono", "tronco", "inglete", "conoSesgado"]);
test("Todas las plantillas tienen un método de unión", () =>
  assert.deepEqual(Object.keys(methods).sort(), Object.keys(models).sort()));
for (const [k, [, values]] of Object.entries(models))
  test("Corte y unión · " + k, () => {
    const g = make(k, values),
      m = model3d(k, values, g),
      parts = g.parts || [g];
    for (const size of ["A4", "Carta"]) assert.ok(sheet(g, size));
    const total = parts.reduce((s, p) => s + (p.glue?.length || 0), 0);
    assert.equal(total, added[k] || 0);
    if (!total) {
      if (methods[k].startsWith("Existing") || methods[k] === "Glued overlap") {
        assert.ok(g.faces.length >= 2 && g.fold.length > 0);
        const fs = m.draw(1, 0, 0.3);
        assert.ok(contacts(fs, 0.315).length > 0);
      } else if (k === "separador") assert.equal(g.fold.length, 0);
      else assert.ok(g.cut.length > 0);
      return;
    }
    const flat = m.draw(0),
      fs = m.draw(1, 0, 0.3);
    const bodies = parts.map((_, i) =>
      fs.filter((f) => !f.glue && f.part === i),
    );
    // Probe 15 microns beyond the simulated skin to detect contact.
    const hits = contacts(fs, 0.315);
    for (const [i, p] of parts.entries())
      for (const [j, tab] of p.glue.entries()) {
        const poly = p.faces[p.faces.length - p.glue.length + j];
        const [a, b, c, d] = poly;
        assert.ok(tab.depth > 0);
        assert.ok(p.fold.some(([x, y]) => x === a && y === d));
        for (const [u, w] of [
          [a, b],
          [b, c],
          [c, d],
        ])
          assert.ok(p.cut.some(([x, y]) => x === u && y === w));
        const preview = flat
          .filter((f) => f.tab === tab)
          .flatMap((f) => f.points);
        for (const q of poly)
          assert.ok(
            preview.some(
              (point) => point.distanceTo(v(q).add(m.plans[i].start)) < 1e-6,
            ),
            k + " flat " + i + "." + j,
          );
        const support = bodies[tab.target][tab.receiver];
        assert.ok(support);
        assert.ok(
          hits.some(({ a, b }) => {
            const other =
              fs[a].tab === tab ? fs[b] : fs[b].tab === tab ? fs[a] : null;
            if (!other || other.glue || other.part !== tab.target) return false;
            return curved.has(k)
              ? other !== bodies[i][tab.face]
              : other === support;
          }),
          k + " receiving face " + i + "." + j,
        );
      }
  });
test("Las tapas, aberturas y piezas móviles no se pegan", () => {
  for (const [k, counts] of Object.entries({
    multicapa: [0, 0, 0, 4],
    cuaderno: [0, 0, 0, 3, 3, 1],
    carrusel: [0, 0, 5, 5, 5, 5, 8],
    mochila: [4, 4, 2, 2],
    maleta: [4, 4, 2, 0, 0],
    adviento: Array.from({ length: 48 }, (_, i) => (i % 2 ? 1 : 4)),
  })) {
    const g = make(k, models[k][1]);
    assert.deepEqual(
      g.parts.map((p) => p.glue.length),
      counts,
      k,
    );
  }
});
