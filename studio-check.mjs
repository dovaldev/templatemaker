import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1250, height: 950 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      /private-palette|private-label|data:image/i.test(
        r.url() + (r.postData() || ""),
      ) &&
      !r.url().startsWith("data:")
    )
      errors.push("Private data in a request");
  });
  p.setDefaultTimeout(11000);
  await p.goto(
    (process.argv[2] || "http://localhost:4173/") + "?modelo=casita&vista=3d",
  );
  await p.click("#solid");
  await p.waitForSelector("#panelTarget", { state: "attached" });
  await p.click("#panelStudio summary");
  const picture = () => p.locator("#scene").evaluate((c) => c.toDataURL());
  const start = await picture();
  const files = await p.evaluate(() =>
    ["#f99645", "#357172", "#ddb9d0"].map((color, j) => {
      const c = document.createElement("canvas");
      c.width = c.height = 160;
      const ctx = c.getContext("2d");
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 160, 160);
      ctx.fillStyle = "#ffffff55";
      for (let i = 0; i < 160; i += 40) {
        ctx.fillRect(i, 0, 6, 160);
        if (j) ctx.fillRect(0, i, 160, 6);
      }
      return c.toDataURL().split(",")[1];
    }),
  );
  await p.setInputFiles(
    "#localPapers",
    files.map((data, j) => ({
      name: "private-palette" + j + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    })),
  );
  await p.waitForSelector("#swatchTray button:nth-child(3)");
  await p.click("#panelMix");
  const mixed = await picture();
  assert.notEqual(mixed, start);
  if (process.env.PICS)
    await p
      .locator("#studio")
      .screenshot({ path: process.env.PICS + "/house.png" });
  await p.locator("#scene").click();
  assert.notEqual(await p.inputValue("#panelTarget"), "0");
  await p.selectOption("#panelSide", "1");
  await p.fill("#panelText", "private-label");
  await p.click("#makeLabel");
  await p.click("#panelUndo");
  await p.selectOption("#panelTarget", "0");
  await p.selectOption("#panelSide", "0");
  assert.equal(mixed, await picture());
  await p.click("#flat");
  await p.click("#solid");
  await p.waitForSelector("#scene");
  await p.setViewportSize({ width: 375, height: 844 });
  await p.waitForTimeout(500);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.click("#clearPalette");
  assert.equal(await p.locator("#swatchTray button").count(), 0);
  assert.ok(!p.url().includes("private-"));
  assert.deepEqual(errors, []);
  console.log(
    "House, local papers, mix, panel hit, text, undo, mobile, clear and privacy OK",
  );
} finally {
  await browser.close();
}
