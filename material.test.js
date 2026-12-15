import test from "node:test";
import assert from "node:assert/strict";
import { make, models, labels } from "./geometry.js";
import { forStock } from "./material.js";
import { model3d } from "./folding/engine.js";
import { contacts } from "./folding/contact.js";
import { inspect } from "./folding/fit.js";
import { svg, dxf, sheet } from "./files.js";
import { added } from "./qa/joins.js";
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, `${x} ≠ ${y}`);
const stockSet = [0.1, 0.3, 0.6, 1.2, 5];
for (const [k, [, defaults]] of Object.entries(models))
  test("Compensación de material · " + k, () => {
    const input = Object.freeze(defaults.slice());
    let first;
    for (const stock of stockSet) {
      const g = forStock(k, input, { stock, tolerance: 0.1 }),
        m = model3d(k, input, g);
      const report = inspect(m, stock, 0.1);
      const blocked = stock === 5 && ["soma", "cuaderno"].includes(k);
      assert.equal(report.limit < 1, blocked, k + stock + report.detail);
      if (report.limit < 1) assert.ok(report.warning);
      if (report.joint)
        assert.equal(report.joint.open, report.joint.expected, k);
      if (labels(k).includes("Holgura") || k === "cajon")
        assert.ok(g.adjustment.gap >= 2 * stock + 0.1, k);
      const fs = m.draw(report.limit, 0, stock);
      assert.ok(
        fs.every((f) =>
          f.points.every((p) => Number.isFinite(p.x + p.y + p.z)),
        ),
      );
      assert.deepEqual(
        contacts(fs, stock).filter((c) => c.kind !== "skin"),
        [],
        stock + " mm",
      );
      assert.equal(
        (g.parts || [g]).reduce((sum, p) => sum + (p.glue?.length || 0), 0),
        added[k] || 0,
      );
      assert.ok(sheet(g, "Libre"));
      if (stock <= 0.6)
        for (const size of ["A4", "Carta"]) assert.ok(sheet(g, size));
      const vector = svg(g);
      assert.doesNotMatch(vector + dxf(g), /NaN|Infinity|undefined/);
      if (g.adjustment.flat) assert.equal(vector, svg(make(k, input)));
      else if (first) assert.notEqual(first, vector);
      first ??= vector;
    }
    assert.equal(
      svg(forStock(k, input, { stock: 0.1, tolerance: 0.1 })),
      first,
    );
  });
test("Medidas interiores entre caras montadas y dimensiones útiles del cajón", () => {
  for (const t of stockSet)
    for (const k of ["libro", "tapa", "cajon", "bandeja", "caja"]) {
      const v = models[k][1],
        g = forStock(k, v, { stock: t, tolerance: 0.1 }),
        fs = model3d(k, v, g).draw(1, 0, t);
      const [base, right, back, left, front, top] =
        k === "caja"
          ? [4, 3, 6, 9, 0, 5]
          : k === "libro"
            ? [0, 2, 3, 4, 1, 5]
            : [0, 6, 2, 3, 1, 9];
      const distance = (i, j, axis) =>
        Math.abs(fs[i].points[0][axis] - fs[j].points[0][axis]);
      near(distance(right, left, "x") - t, v[0]);
      near(distance(back, front, "y") - t, v[1]);
      if (k === "bandeja" || k === "cajon")
        near(Math.max(...fs[right].points.map((p) => p.z)) - t / 2, v[2]);
      else near(distance(top, base, "z") - t, v[2]);
      if (k === "cajon") {
        near(distance(10, back, "y"), g.adjustment.gap);
        near(distance(9, base, "z"), g.adjustment.gap);
      }
    }
});
test("La reserva cambia la funda y las ranuras sin alterar la base ni los recuentos", () => {
  for (const t of stockSet) {
    const fit = (k, r) => forStock(k, models[k][1], { stock: t, tolerance: r });
    const a = fit("cajon", 0),
      b = fit("cajon", 0.4);
    assert.deepEqual(a.parts[0].faces[0], b.parts[0].faces[0]);
    near(b.parts[1].width - a.parts[1].width, 3.2);
    const s = fit("separador", 0.1);
    near(s.adjustment.values[5], t + 0.12);
    assert.deepEqual(s.adjustment.values.slice(3, 5), [3, 4]);
  }
});
test("Las medidas incorrectas no se vuelven válidas al sumar el grosor", () => {
  for (const stock of [0, 5.01, NaN])
    assert.throws(
      () => forStock("cubo", [30], { stock, tolerance: 0 }),
      RangeError,
    );
  assert.throws(
    () => forStock("cubo", [9.9], { stock: 1, tolerance: 0 }),
    RangeError,
  );
});

test("Cartón de 5 mm · las pestañas llegan a las caras de destino", () => {
  for (const k of [
    "estrella3d",
    "oblicuo",
    "octaedro",
    "icosaedro",
    "maleta",
    "carrusel",
  ]) {
    const v = models[k][1],
      g = forStock(k, v, { stock: 5, tolerance: 0.1 });
    const m = model3d(k, v, g),
      fs = m.draw(1, 0, 5),
      hits = contacts(fs, 5.015);
    const parts = m.plans.map(({ i }) =>
      fs.filter((f) => !f.glue && f.part === i),
    );
    for (const [i, f] of fs.entries()) {
      if (!f.glue) continue;
      const j = fs.indexOf(parts[f.tab.target][f.tab.receiver]);
      assert.ok(
        j >= 0 &&
          hits.some(({ a, b }) => (i === a && j === b) || (i === b && j === a)),
        k + " " + i,
      );
    }
  }
});
test("Cartón de 5 mm · solape de la maleta y pestañas de la casa", () => {
  for (const k of ["maleta", "casita"]) {
    const v = models[k][1],
      g = forStock(k, v, { stock: 5, tolerance: 0.1 });
    const fs = model3d(k, v, g).draw(1, 0, 5);
    const p = fs[0].points;
    near(p[0].distanceTo(p[1]) - 5, v[0]);
    near(p[1].distanceTo(p[2]) - 5, v[1]);
    if (k === "maleta") {
      const top = fs.find((f) => f.part === 1).points[0].z;
      near(top - p[0].z - 5, v[2]);
      const bottom = Math.min(
        ...fs
          .filter((f) => f.part === 1 && !f.glue)
          .flatMap((f) => f.points.map((p) => p.z)),
      );
      assert.ok(g.adjustment.values[2] - bottom > 5.1);
    } else {
      near(g.adjustment.values[2] - 2.5, v[2]);
      for (const face of g.parts[0].faces.slice(-9)) {
        const [a, b, , c] = face;
        const area = Math.abs(
          (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]),
        );
        near(
          area / Math.hypot(...a.map((x, j) => x - c[j])),
          g.adjustment.tabDepth,
        );
        assert.ok(g.adjustment.tabDepth > 10.1);
      }
    }
  }
});
test("Alternativas de menor espesor con las mismas cotas", () => {
  for (const [k, stock] of [
    ["soma", 3],
    ["cuaderno", 1.5],
  ]) {
    const v = models[k][1],
      m = model3d(k, v, forStock(k, v, { stock, tolerance: 0.1 }));
    assert.equal(inspect(m, stock, 0.1).limit, 1);
    for (let i = 0; i <= 100; i++)
      assert.ok(
        !contacts(m.draw(i / 100, 0, stock), stock).some(
          (hit) => hit.kind === "cross",
        ),
      );
    const thick = model3d(k, v, forStock(k, v, { stock: 5, tolerance: 0.1 }));
    assert.ok(inspect(thick, 5, 0.1).margin < 0);
  }
});
for (const k of ["soma", "cuaderno"])
  test("Exterior de 5 mm y papel interior · " + k, () => {
    const v = Object.freeze(models[k][1].slice());
    const opts = { stock: 5, tolerance: 0.1, innerStock: 0.3 };
    const g = forStock(k, v, opts),
      m = model3d(k, v, g);
    assert.deepEqual(
      m.values,
      forStock(k, v, { stock: 5, tolerance: 0.1 }).adjustment.values,
    );
    assert.equal(inspect(m, 5, 0.1).limit, 1);
    for (let i = 0; i <= 100; i++)
      assert.deepEqual(
        contacts(m.draw(i / 100, 0, 5), 5).filter((c) => c.kind !== "skin"),
        [],
        k + " " + i,
      );
    const fs = m.draw(1, 0, 5);
    if (k === "cuaderno") {
      near(Math.abs(fs[2].points[0].x - fs[1].points[0].x) - 5, v[2]);
      for (const type of ["A4", "Carta", "Libre"])
        assert.equal(sheet(g, type).length, 6);
    } else near(m.values[0] - 5, 7);
    const touch = contacts(
      fs.map((f) => ({ ...f, gauge: (f.gauge ?? 5) + 0.015 })),
      5.015,
    ).filter((c) => c.kind === "layers");
    assert.equal(
      fs.filter((f) => f.glue).length,
      added[k] * (k === "soma" ? 2 : 1),
    );
    fs.forEach((f, i) => {
      const thin = f.glue || (k === "cuaderno" && f.part !== 0);
      near(f.gauge ?? 5, thin ? 0.3 : 5);
      if (f.glue)
        assert.ok(
          touch.some(
            ({ a, b }) => (a === i && !fs[b].glue) || (b === i && !fs[a].glue),
          ),
          k + " tab " + i,
        );
    });
    for (const piece of [g, ...g.parts]) {
      assert.ok(svg(piece).includes(piece.stockLabel));
      assert.ok(dxf(piece).includes(piece.stockLabel));
    }
    for (const innerStock of [0, 5.1, NaN])
      assert.throws(() => forStock(k, v, { ...opts, innerStock }), RangeError);
  });
test("Soma · 129 tiras independientes numeradas con dos alas apoyadas", () => {
  const v = [12],
    g = forStock("soma", v, { stock: 5, innerStock: 0.3, tolerance: 0.1 });
  for (const format of ["A4", "Carta", "Libre"])
    assert.equal(sheet(g, format).drawings.length, 14);
  assert.equal(sheet(g, "Mosaico A4").tiles.length, 14);
  assert.equal(
    g.parts.reduce((sum, p) => sum + p.paper.fold.length, 0),
    113,
  );
  const m = model3d("soma", v, g);
  const fs = m.draw(1, 0, 5);
  const pairs = contacts(
    fs.map((f) => ({ ...f, gauge: (f.gauge ?? 5) + 0.01 })),
    5.01,
  ).filter((c) => c.kind === "layers");
  for (const [i, p] of g.parts.entries()) {
    const { board, paper } = p;
    assert.equal(board.faces.length, board.voxels.length);
    assert.equal(paper.faces.length, p.glue.length * 2);
    assert.equal(new Set(paper.marks.map((m) => m.label)).size, p.glue.length);
    const body = fs.filter((f) => !f.glue && f.part === i);
    for (const tab of p.glue) {
      assert.equal(board.marks.filter((m) => m.label === tab.label).length, 2);
      const wings = fs.filter((f) => f.tab === tab);
      assert.equal(wings.length, 2);
      for (const wing of wings) {
        const idx = fs.indexOf(wing),
          target = fs.indexOf(body[wing.side ? tab.receiver : tab.face]);
        assert.ok(
          pairs.some(
            ({ a, b }) =>
              (a === idx && b === target) || (a === target && b === idx),
          ),
        );
      }
    }
    const single = model3d("soma", v, g, i);
    for (let j = 0; j <= 100; j++)
      assert.deepEqual(
        contacts(single.draw(j / 100, 0, 5), 5).filter(
          (c) => c.kind !== "skin",
        ),
        [],
      );
  }
  for (let j = 0; j <= 1000; j++)
    assert.deepEqual(
      contacts(m.draw(j / 1000, 0, 5), 5).filter((c) => c.kind !== "skin"),
      [],
      String(j),
    );
});
test("Soma · tiras en módulos de 10 y 16 mm", () => {
  for (const w of [10, 16]) {
    const v = [w],
      g = forStock("soma", v, { stock: 5, innerStock: 0.3, tolerance: 0.1 });
    const m = model3d("soma", v, g);
    assert.equal(inspect(m, 5, 0.1).limit, 1);
  }
});
