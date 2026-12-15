import { chromium } from "playwright";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { models } from "./geometry.js";
import assert from "node:assert/strict";
const root = await mkdtemp(tmpdir() + "/pliega-");
console.log(root);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const keys = Object.keys(models);
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const page = await browser.newPage();
      await page.goto(
        (process.argv[2] || "http://localhost:4173") + "/?lang=es",
      );
      await page.waitForSelector("#view svg");
      await page.click("#expand");
      while (keys.length) {
        const k = keys.shift();
        await page.click('[data-key="' + k + '"]');
        assert.equal(await page.innerText("#title"), models[k][0]);
        for (const ext of ["svg", "dxf", "pdf"]) {
          const [dl] = await Promise.all([
            page.waitForEvent("download", { timeout: 8000 }),
            page.click("#" + ext),
          ]);
          const path = root + "/" + dl.suggestedFilename();
          await dl.saveAs(path);
          if (ext !== "pdf") {
            const actual = await readFile(path);
            assert.ok(
              actual.equals(await readFile("plantillas/" + k + "." + ext)),
              k + "." + ext,
            );
          }
          await new Promise((resolve) => setTimeout(resolve, 130));
        }
      }
    }),
  );
  console.log("79 SVG + 79 DXF idénticos al repositorio, 79 PDF guardados");
} finally {
  await browser.close();
}
