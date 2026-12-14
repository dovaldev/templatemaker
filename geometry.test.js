import test from "node:test";
import assert from "node:assert/strict";
import { models, make } from "./geometry.js";
import { pdf, svg, dxf, sheet } from "./files.js";
import { PDFDocument } from "pdf-lib";
for (const [k, [, v]] of Object.entries(models))
  test(k, async () => {
    const g = make(k, v),
      size = sheet(g, "A4");
    assert.ok(size);
    assert.equal(
      g.fold.length,
      k === "estrella"
        ? 10
        : g.faces.length - (["tapa", "cajon"].includes(k) ? 2 : 1),
    );
    assert.ok(g.cut.length);
    for (const line of [...g.cut, ...g.fold])
      assert.ok(line.flat().every(Number.isFinite));
    assert.match(svg(g), /CC0/);
    assert.equal(
      dxf(g).split("LINE\r\n").length - 1,
      g.cut.length + g.fold.length,
    );
    const doc = await PDFDocument.load(await pdf(g, size));
    assert.match(doc.getSubject(), /CC0/);
    assert.ok(
      Math.abs((doc.getPage(0).getWidth() * 25.4) / 72 - size[0]) < 0.001,
    );
  });
test("Escala y límites", () => {
  let g = make("bandeja", [300, 150, 20]);
  assert.equal(sheet(g, "A4"), null);
  assert.deepEqual(sheet(g, "Libre"), [354, 204]);
  assert.equal(make("cilindro", [100, 80]).width, 100 * Math.PI + 10);
});
