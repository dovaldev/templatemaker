import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
const folder = await mkdtemp(tmpdir() + "/pliega-");
console.log(folder);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 960 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto((process.argv[2] || "http://localhost:4173") + "/?lang=es");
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
  await p.fill("#search", "corazon");
  assert.equal(await p.locator("#gallery button:visible").count(), 1);
  await p.fill("#search", "");
  const keys = new Set();
  for (const category of (
    await p.locator("#category option").allTextContents()
  ).slice(1)) {
    await p.selectOption("#category", category);
    for (const el of await p.locator("#gallery button:visible").all()) {
      const k = await el.getAttribute("data-key");
      assert.ok(!keys.has(k));
      keys.add(k);
    }
  }
  assert.equal(keys.size, 62);
  await p.selectOption("#category", "");
  await p.click("#expand");
  const urls = [];
  for (const button of await p.locator("#gallery button").all()) {
    await button.click();
    assert.equal(
      await p.locator("#title").innerText(),
      await button.innerText(),
    );
    const key = await button.getAttribute("data-key");
    console.log(key);
    assert.equal(new URL(p.url()).searchParams.get("modelo"), key);
    urls.push(p.url());
    assert.ok(await p.isEnabled("#pdf"));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (await p.isVisible("#part")) {
      await p.selectOption("#part", "0");
      await p.selectOption("#part", "");
    }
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
  assert.equal(urls.length, 62);
  await p.setViewportSize({ width: 1366, height: 930 });
  await p.goto(
    urls.find((url) => new URL(url).searchParams.get("modelo") === "caja"),
  );
  await p.waitForSelector("#view svg");
  await p.fill("#fields input:first-of-type >> nth=0", "600");
  assert.ok(await p.isDisabled("#pdf"));
  await p.selectOption("#paper", "Libre");
  await p.reload();
  await p.waitForSelector("#view svg");
  assert.equal(await p.locator("#fields input").first().inputValue(), "600");
  assert.ok(await p.isEnabled("#pdf"));
  await p.selectOption("#paper", "Mosaico A4");
  assert.match(await p.innerText("#notice"), /hojas/);
  const [tile] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#pdf"),
  ]);
  await tile.saveAs(folder + "/mosaico.pdf");
  await p.fill("#search", "inglete");
  await p.click('[data-key="inglete"]');
  await p.locator("#fields input").nth(2).fill("0");
  await p.selectOption("#unit", "cm");
  assert.equal(await p.locator("#fields input").nth(2).inputValue(), "0");
  await p.reload();
  await p.waitForSelector("#view svg");
  assert.equal(await p.locator("#fields input").nth(2).inputValue(), "0");
  await p.locator("#fields input").nth(2).fill("88");
  assert.ok(await p.isDisabled("#pdf"));
  assert.ok(await p.isDisabled("#svg"));
  assert.ok(await p.isDisabled("#dxf"));
  assert.deepEqual(errors, []);
  console.log(folder);
} finally {
  await browser.close();
}
