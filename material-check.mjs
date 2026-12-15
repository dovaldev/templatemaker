import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { forStock } from "./material.js";
import { make, models } from "./geometry.js";
import { svg, dxf } from "./files.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 844 } });
  const base = process.argv[2] || "http://localhost:4173/";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  const download = async (ext) => {
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#" + ext),
    ]);
    return readFile(await dl.path(), "utf8");
  };
  await page.goto(base + "?modelo=libro&unidad=mm&vista=3d");
  await page.waitForSelector("#scene[width]");
  assert.ok(await page.isChecked("#autoFit"));
  const dims = () =>
    page
      .locator("#fields input")
      .evaluateAll((nodes) => nodes.map((el) => el.valueAsNumber));
  const v = models.libro[1];
  for (const stock of [1.2, 0.3]) {
    await page.fill("#stock", String(stock));
    assert.deepEqual(await dims(), v);
    assert.equal(await page.inputValue("#progress"), "100");
    assert.equal(
      await download("svg"),
      svg(forStock("libro", v, { stock, tolerance: 0.1 })),
    );
  }
  await page.uncheck("#autoFit");
  await page.reload();
  await page.waitForSelector("#scene[width]");
  assert.ok(!(await page.isChecked("#autoFit")));
  assert.equal(await download("dxf"), dxf(make("libro", v)));
  await page.goto(base + "?modelo=tapa&lang=es&unidad=mm&grosor=1.2&vista=3d");
  await page.waitForSelector("#scene[width]");
  assert.match(await page.innerText("#material"), /Ajuste automático/);
  assert.match(await page.innerText("#adjusted"), /2[.,]55 mm/);
  assert.deepEqual(await dims(), models.tapa[1]);
  await page.selectOption("#part", "1");
  const lid = forStock("tapa", models.tapa[1], { stock: 1.2, tolerance: 0.1 })
    .parts[1];
  assert.equal(await download("dxf"), dxf(lid));
  await page.click("#flat");
  await page.fill("#stock", "");
  for (const ext of ["svg", "dxf", "pdf"])
    assert.ok(await page.isDisabled("#" + ext));
  await page.fill("#stock", "0.3");
  await page.click("#expand");
  await page.click('[data-key="separador"]');
  await page.fill("#stock", "0.6");
  assert.equal((await dims()).at(-1), 0.72);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.click('[data-key="casita"]');
  await page.fill("#stock", "5");
  await page.click("#solid");
  for (const key of [
    "casita",
    "maleta",
    "estrella3d",
    "oblicuo",
    "octaedro",
    "icosaedro",
    "carrusel",
    "soma",
    "cuaderno",
  ]) {
    await page.locator('[data-key="' + key + '"]').evaluate((el) => el.click());
    const blocked = ["soma", "cuaderno"].includes(key);
    if (blocked) {
      await page.check("#mixed");
      await page.waitForSelector("#fit:not(.warn)");
      assert.deepEqual(await dims(), models[key][1]);
      assert.equal(await page.inputValue("#progress"), "100");
      assert.equal(
        await download("svg"),
        svg(
          forStock(key, models[key][1], {
            stock: 5,
            tolerance: 0.1,
            innerStock: 0.3,
          }),
        ),
      );
      if (key === "soma") {
        await page.selectOption("#part", "0");
        const part = forStock("soma", models.soma[1], {
          stock: 5,
          tolerance: 0.1,
          innerStock: 0.3,
        }).parts[0];
        for (const kind of ["board", "paper"]) {
          await page.selectOption("#vectorStock", kind);
          assert.equal(await download("svg"), svg(part[kind]));
          assert.equal(await download("dxf"), dxf(part[kind]));
        }
        await page.selectOption("#vectorStock", "all");
        for (const [pct, stage] of [
          [0, 1],
          [25, 2],
          [60, 3],
          [100, 3],
        ]) {
          await page.locator("#progress").evaluate((el, n) => {
            el.value = n;
            el.dispatchEvent(new Event("input"));
          }, pct);
          assert.ok(
            (await page.innerText("#stripStage")).startsWith(String(stage)),
          );
        }
        await page.selectOption("#part", "");
        assert.ok((await page.innerText("#stripStage")).startsWith("4"));
      }
      await page.fill("#innerStock", "0.25");
      await page.selectOption("#unit", "cm");
      assert.equal(await page.inputValue("#innerStock"), "0.025");
      await page.reload();
      await page.waitForSelector("#scene[width]");
      assert.ok(await page.isChecked("#mixed"));
      await page.selectOption("#unit", "mm");
      assert.equal(await page.inputValue("#innerStock"), "0.25");
      await page.fill("#innerStock", "5.1");
      assert.ok(await page.isDisabled("#pdf"));
      await page.fill("#innerStock", "0.3");
      await page.uncheck("#mixed");
    }
    await page.waitForSelector(blocked ? "#fit.warn" : "#fit:not(.warn)");
    assert.equal(await page.isVisible("#adjusted.warn"), blocked, key);
    assert.equal(
      Number(await page.inputValue("#progress")) < 100,
      blocked,
      key,
    );
    assert.equal(
      await download("svg"),
      svg(forStock(key, models[key][1], { stock: 5, tolerance: 0.1 })),
      key,
    );
    if (blocked) {
      await page.fill("#stock", key === "soma" ? "3" : "1.5");
      await page.waitForSelector("#fit:not(.warn)");
      assert.equal(await page.inputValue("#progress"), "100");
      await page.fill("#stock", "5");
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Inside dimensions, thickness, manual links, US/ES, SVG, DXF, separate lid, slots, invalid input and blocked closure OK",
  );
} finally {
  await browser.close();
}
