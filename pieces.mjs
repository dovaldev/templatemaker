import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { make, models } from "./geometry.js";
import { svg, dxf } from "./files.js";
import { PDFDocument } from "pdf-lib";
const browser = await chromium.launch({ channel: "chrome" });
const home = process.argv[2] || "http://localhost:4173";
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 844 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(10000);
  await p.goto(home + "/?ajuste=manual");
  await p.click("#expand");
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  let total = 0;
  for (const [id, [, v]] of Object.entries(models)) {
    const g = make(id, v);
    if (!g.parts || g.parts.length === 1) continue;
    await p.click('[data-key="' + id + '"]');
    const i = g.parts.length - 1;
    await p.selectOption("#part", String(i));
    assert.equal(new URL(p.url()).searchParams.get("pieza"), String(i + 1));
    const part = g.parts[i];
    for (const ext of ["svg", "dxf", "pdf"]) {
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#" + ext),
      ]);
      assert.equal(
        dl.suggestedFilename(),
        "pliega-" + id + "-pieza-" + (i + 1) + "-CC0." + ext,
      );
      const content = await readFile(await dl.path());
      if (ext === "pdf")
        assert.equal((await PDFDocument.load(content)).getPageCount(), 1);
      else
        assert.equal(content.toString(), ext === "svg" ? svg(part) : dxf(part));
      total++;
      await new Promise((resolve) => setTimeout(resolve, 130));
    }
  }
  await p.goto(
    home + "/?ajuste=manual&modelo=tapa&pieza=2&m0=120&m1=110&m2=50&m3=30&m4=1",
  );
  await p.waitForSelector("#view svg");
  assert.equal(await p.inputValue("#part"), "1");
  assert.ok(await p.isEnabled("#pdf"));
  await p.click("#share");
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), p.url());
  await p.selectOption("#part", "");
  assert.ok(await p.isDisabled("#pdf"));
  assert.ok(!new URL(p.url()).searchParams.has("pieza"));
  await p.goto(home + "/?modelo=esquinas&pieza=999");
  await p.waitForSelector("#view svg");
  assert.equal(await p.inputValue("#part"), "");
  assert.deepEqual(errors, []);
  console.log(total, "descargas de piezas verificadas");
} finally {
  await browser.close();
}
