import { chromium } from "playwright";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { PDFDocument } from "pdf-lib";
import { models, labels } from "./geometry.js";
import { templates, fields } from "./english.js";
import assert from "node:assert/strict";
const root = await mkdtemp(tmpdir() + "/pliega-measure-");
console.log(root);
const base = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    locale: "en-US",
    viewport: { width: 375, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.goto(base + "?modelo=cubo&unrelated=private-marker#private-fragment");
  await p.waitForSelector("#view svg");
  assert.equal(await p.getAttribute("html", "lang"), "en-US");
  assert.equal(await p.inputValue("#unit"), "in");
  assert.equal(await p.inputValue("#paper"), "Carta");
  assert.ok(!p.url().includes("private"));
  await p.fill("#fields input", "1");
  const change = (u) => p.selectOption("#unit", u);
  const dim = () => p.inputValue("#fields input");
  const query = (key) => new URL(p.url()).searchParams.get(key);
  const check = async () => {
    assert.equal(query("m0"), "25.4");
    assert.equal(query("grosor"), "0.3");
    assert.equal(query("reserva"), "0.1");
  };
  const download = async (ext) => {
    await p.waitForTimeout(170);
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#" + ext),
    ]);
    await dl.saveAs(root + "/" + (await p.inputValue("#unit")) + "." + ext);
    return readFile(await dl.path());
  };
  const svg = await download("svg"),
    dxf = await download("dxf");
  for (const u of ["cm", "mm", "in", "mm", "cm", "in"]) {
    await change(u);
    await check();
    assert.equal(await dim(), { cm: "2.54", mm: "25.4", in: "1" }[u]);
    assert.ok((await download("svg")).equals(svg));
    assert.ok((await download("dxf")).equals(dxf));
    const pdf = await PDFDocument.load(await download("pdf"));
    assert.deepEqual(
      Object.values(pdf.getPage(0).getSize()).map(Math.round).sort(),
      [612, 792],
    );
  }
  await p.click("#solid");
  await p.waitForSelector("#scene[width]");
  await p.fill("#stock", "0.012");
  await p.fill("#tolerance", "0.004");
  await change("mm");
  assert.equal(await p.inputValue("#stock"), "0.3048");
  assert.equal(await p.inputValue("#tolerance"), "0.1016");
  await change("cm");
  assert.equal(await p.inputValue("#stock"), "0.03048");
  await p.reload();
  await p.waitForSelector("#scene[width]");
  assert.equal(await p.inputValue("#tolerance"), "0.01016");
  await p.click("#sample");
  await p.fill("#artAngle", "57");
  await p.click("#solid");
  await p.waitForSelector("#scene[width]");
  assert.equal(query("sample"), "meadow");
  assert.equal(query("angle"), "57");
  await p.click("#language");
  await p.waitForSelector("#scene[width]");
  assert.equal(await p.innerText("#title"), "Cubo");
  assert.equal(await p.inputValue("#artAngle"), "57");
  await p.goto(base + "?modelo=explosiva&sample=meadow&vista=3d");
  await p.waitForSelector("#scene[width]");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.click("#expand");
  for (const k of Object.keys(models)) {
    assert.ok(labels(k).every((name) => fields[name]));
    await p.locator('[data-key="' + k + '"]').evaluate((e) => e.click());
    assert.equal(await p.innerText("#title"), templates[k][0]);
    assert.ok(await p.isEnabled("#pdf"), k);
    assert.ok(!(await p.innerText("#fit")).includes("Error"));
  }
  assert.deepEqual(errors, []);
  console.log(
    "US Letter, inch/cm/mm, default English, 62 models, stock, sample and Spanish OK",
  );
} finally {
  await browser.close();
}
