import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
const folder = await mkdtemp(tmpdir() + "/pliega-");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 960 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:4173");
  p.setDefaultTimeout(5000);
  await p.waitForSelector("#view svg");
  for (const w of [1366, 375]) {
    await p.setViewportSize({ width: w, height: 960 });
    await p.screenshot({ path: folder + "/" + w + ".png", fullPage: true });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  for (const button of await p.locator("#gallery button").all()) {
    await button.click();
    assert.equal(
      await p.locator("#title").innerText(),
      await button.innerText(),
    );
    for (const id of ["pdf", "svg", "dxf"]) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      let [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#" + id),
      ]);
      let path = folder + "/" + dl.suggestedFilename();
      await dl.saveAs(path);
      let data = await readFile(path);
      assert.ok(data.length > 300);
      assert.ok(data.includes(id === "pdf" ? "%PDF" : "CC0"));
    }
  }
  await p.fill("input", "600");
  assert.ok(await p.isDisabled("#pdf"));
  await p.selectOption("#paper", "Libre");
  await p.reload();
  await p.waitForSelector("#view svg");
  assert.equal(await p.inputValue("input"), "600");
  assert.ok(await p.isEnabled("#pdf"));
  assert.deepEqual(errors, []);
  console.log(folder);
} finally {
  await browser.close();
}
