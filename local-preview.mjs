// Render a local paper without serving any files or allowing network requests.
import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { models } from "./geometry.js";
const [file, out, key = "explosiva"] = process.argv.slice(2);
if (
  !file ||
  !out ||
  !Object.hasOwn(models, key) ||
  extname(out).toLowerCase() !== ".png"
)
  throw Error(
    "Usage: node local-preview.mjs paper.jpg preview.png [model]. Use --sample for the built-in pattern.",
  );
const root = resolve(dirname(fileURLToPath(import.meta.url)), "dist");
const html = await readFile(resolve(root, "index.html"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    offline: true,
    serviceWorkers: "block",
    viewport: { width: 1280, height: 1080 },
  });
  const page = await context.newPage();
  const origin = "https://preview.invalid";
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || route.request().method() !== "GET")
      return route.abort();
    if (url.pathname === "/")
      return route.fulfill({ contentType: "text/html", body: html });
    if (/^\/(assets\/[\w.-]+\.(js|css|woff2)|mark\.svg)$/.test(url.pathname))
      return route.fulfill({ path: resolve(root, url.pathname.slice(1)) });
    return route.abort();
  });
  await page.goto(origin + "/?modelo=" + key);
  await page.waitForSelector("#view svg");
  if (file === "--sample") await page.click("#sample");
  else await page.setInputFiles("#artFile", resolve(file));
  await page.waitForSelector("#paperTile", {
    state: "attached",
    timeout: 10000,
  });
  await page.click("#solid");
  await page.waitForSelector("#scene[width]");
  const png = await page
    .locator("#scene")
    .evaluate((canvas) => canvas.toDataURL().split(",")[1]);
  await writeFile(resolve(out), Buffer.from(png, "base64"), {
    flag: "wx",
    mode: 0o600,
  });
} finally {
  await browser.close();
}
