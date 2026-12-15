// Regenerate local gallery art from the same fold geometry as the interactive preview.
import { chromium } from "playwright";
import { build } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { models } from "./geometry.js";
const bundle = await build({
  configFile: false,
  logLevel: "error",
  build: {
    write: false,
    lib: { entry: "gallery-render.js", formats: ["iife"], name: "Gallery" },
  },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await mkdir("previews", { recursive: true });
  for (const [i, key] of Object.keys(models).entries()) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(key))
      continue;
    const url = await page.evaluate(
      ([k, n]) => window.Gallery.render(k, n),
      [key, i],
    );
    await writeFile(
      "previews/" + key + ".webp",
      Buffer.from(url.split(",")[1], "base64"),
    );
  }
} finally {
  await browser.close();
}
