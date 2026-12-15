import test from "node:test";
import assert from "node:assert/strict";
import { make, models } from "./geometry.js";
import { model3d } from "./folding/engine.js";
import { inspect } from "./folding/fit.js";
import { panel, V } from "./folding/math.js";
import { contacts } from "./folding/contact.js";

const model = (k, v = models[k][1]) => model3d(k, v, make(k, v));
const square = (z, r = 5) => [
  V(-r, -r, z),
  V(r, -r, z),
  V(r, r, z),
  V(-r, r, z),
];
test("Discrimina intersecciones, ventanas y espesor sin contar el contacto tangente", () => {
  const a = panel(square(0)),
    b = panel(square(0.4)),
    window = panel(square(0), [square(0, 2)]),
    blade = panel([V(0.5, -1, -1), V(0.5, 1, -1), V(0.5, 1, 1), V(0.5, -1, 1)]);
  assert.equal(contacts([a, blade], 0.3)[0].kind, "cross");
  assert.deepEqual(contacts([window, blade], 0.3), []);
  assert.deepEqual(contacts([a, b], 0.4), []);
  assert.equal(contacts([a, b], 0.41)[0].kind, "layers");
});
test("Casita con cuatro esquinas, cuatro faldones y cumbrera en el plano y el montaje", () => {
  for (const v of [
    [50, 42, 40, 18],
    [60, 38, 33, 12],
    [32, 50, 45, 24],
  ]) {
    const m = model("casita", v),
      fs = m.draw(1);
    assert.equal(m.g.fold.length, 15);
    assert.equal(fs.length, 16);
    const glue = contacts(fs, 0.001)
      .filter((c) => c.kind === "layers")
      .map(({ a, b }) => [a, b])
      .sort((a, b) => a[1] - b[1]);
    assert.deepEqual(glue, [
      [5, 7],
      [6, 8],
      [3, 9],
      [2, 10],
      [2, 11],
      [3, 12],
      [6, 13],
      [5, 14],
      [6, 15],
    ]);
    for (const stock of [0.1, 0.3, 0.6, 1.2]) {
      for (let i = 0; i <= 100; i++) {
        const c = contacts(m.draw(i / 100, 0, stock), stock);
        assert.ok(
          !c.some((x) => x.kind === "cross"),
          v + " @ " + i + "%, " + stock + " mm",
        );
      }
    }
  }
});
test("Las piezas independientes se pueden previsualizar con espesor", () => {
  for (const [k, [, v]] of Object.entries(models)) {
    const g = make(k, v);
    if (g.parts?.length > 1)
      g.parts.forEach((p, i) => {
        const f = model3d(k, v, g, i).draw(1, 0, 0.3);
        assert.ok(f.length && f.every((x) => x.part === i), k);
      });
  }
});
for (const k of Object.keys(models))
  test("Encaje 3D con cinco grosores · " + k, () => {
    const m = model(k);
    for (const stock of [0.1, 0.3, 0.6, 1.2, 5]) {
      const report = inspect(m, stock, 0.1);
      if (stock <= 0.3) assert.equal(report.limit, 1, k);
      if (report.limit < 1) assert.ok(report.warning);
      const hits = contacts(m.draw(report.limit, 0, stock), stock);
      assert.deepEqual(
        hits.filter((c) => c.kind !== "skin"),
        [],
        k + " " + stock,
      );
    }
  });
test("El visor no fuerza la tapa, las ranuras ni los cajones", () => {
  for (const k of [
    "tapa",
    "cajon",
    "adviento",
    "separador",
    "maleta",
    "multicapa",
    "elipse",
  ]) {
    assert.ok(inspect(model(k), 1.2, 0.1).limit < 1, k);
  }
});
