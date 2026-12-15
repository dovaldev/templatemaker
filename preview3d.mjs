import { chromium } from "playwright";
import { models } from "./geometry.js";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  const base = process.argv[2] || "http://localhost:4173/";
  await page.goto(base + "?modelo=explosiva&vista=3d&unidad=mm");
  await page.waitForSelector("#scene[width]");
  const image = () => page.locator("#scene").evaluate((c) => c.toDataURL());
  const click = (id) => page.click("#" + id);
  if (process.env.PICS)
    await page
      .locator("article")
      .screenshot({ path: process.env.PICS + "/studio.png" });
  await click("expand");
  for (const k of Object.keys(models)) {
    await page.locator('[data-key="' + k + '"]').evaluate((e) => e.click());
    await page.waitForFunction(
      () => !document.querySelector("#fit").textContent.includes("Cargando"),
    );
    const pixels = await page
      .locator("#scene")
      .evaluate(
        (c) =>
          new Uint32Array(
            c.getContext("2d").getImageData(0, 0, c.width, c.height).data
              .buffer,
          ).filter((x) => x).length,
      );
    assert.ok(pixels > 200, k);
    if (process.env.PICS)
      await page
        .locator("#scene")
        .screenshot({ path: process.env.PICS + "/" + k + ".png" });
    const end = await image();
    for (const n of [50, 0, 100]) {
      await page.locator("#progress").evaluate((e, n) => {
        e.value = n;
        e.dispatchEvent(new Event("input"));
      }, n);
      assert.equal((await image()) === end, n === 100, k + " " + n);
    }
  }
  console.log("79 modelos en 3D");
  await page.locator("[data-key=tapa]").evaluate((e) => e.click());
  await click("unfold");
  await page.waitForFunction(
    () => +document.querySelector("#progress").value < 90,
  );
  await click("pause");
  const paused = await image();
  await page.waitForTimeout(180);
  assert.equal(paused === (await image()), true);
  await click("unfold");
  await page.waitForFunction(
    () => +document.querySelector("#progress").value === 0,
  );
  await click("assemble");
  await page.waitForFunction(
    () => +document.querySelector("#progress").value === 100,
  );
  const assembled = await image();
  await click("apart");
  assert.ok(assembled !== (await image()));
  await page.fill("#stock", "1.2");
  await page.waitForSelector("#fit:not(.warn)");
  assert.equal(await page.inputValue("#progress"), "100");
  await page.uncheck("#autoFit");
  await page.waitForSelector("#fit.warn");
  await page.reload();
  await page.waitForSelector("#fit.warn");
  assert.equal(await page.inputValue("#stock"), "1.2");
  await page.selectOption("#part", "1");
  assert.ok(await page.locator("#apart").isHidden());
  await page.setViewportSize({ width: 360, height: 800 });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= 360),
  );
  await click("flat");
  await page.waitForSelector("#view svg");
  assert.deepEqual(errors, []);
  console.log("Animación, pausa, separación, grosor, enlace y móvil OK");
} finally {
  await browser.close();
}
