import { createServer } from "node:http";
let server;
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { models } from "../geometry.js";
const browser = await chromium.launch({
  channel: "chrome",
  args: process.argv[2] ? [] : ["--disable-features=LocalNetworkAccessChecks"],
});
const src = process.argv[2];
const pliega = process.argv[3] || "http://localhost:4173/";
try {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
    viewport: { width: 1250, height: 950 },
  });
  page.setDefaultTimeout(11000);
  for (const lang of ["en", "es"]) {
    await page.goto(
      pliega + "?modelo=elipse&lang=" + lang + "&sample=meadow&x=3",
      { waitUntil: "domcontentloaded" },
    );
    await page.waitForSelector("#expand:enabled");
    await page.click("#copyCredit");
    await page
      .getByText(lang === "es" ? "Crédito copiado" : "Credit copied", {
        exact: true,
      })
      .waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(
      text,
      (lang === "es" ? "Plantilla de" : "Template by") +
        " Pliega (DovalDev) · https://templatemaker.dovaldev.com/",
    );
  }
  const requests = [];
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 500));
  });
  page.on("pageerror", (e) => console.log(e.message.slice(0, 130)));
  page.context().on("request", (r) => {
    if (
      r.url().includes("viewer.js") ||
      (!r.isNavigationRequest() && r.frame().url() === "about:srcdoc")
    )
      requests.push([r.method(), r.url().slice(0, 140), r.headers().referer]);
  });
  if (!src) {
    const dir = "dist-collection/scrapbujo-pliega/";
    const img = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 2304;
      c.height = 768;
      const ctx = c.getContext("2d");
      for (const [i, color] of ["red", "blue", "green"].entries()) {
        ctx.fillStyle = color;
        ctx.fillRect(768 * i, 0, 768, 768);
      }
      return c.toDataURL("image/webp").split(",")[1];
    });
    const js = await readFile(dir + "viewer.js");
    let html;
    server = createServer((req, res) => {
      if (req.url.startsWith("/viewer.js")) {
        requests.push([req.method, req.url, req.headers.referer]);
        res.writeHead(200, { "Content-Type": "text/javascript" });
        res.end(js);
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" });
      res.end(html);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const url = "http://127.0.0.1:" + server.address().port;
    const frame = (await readFile(dir + "frame.html", "utf8"))
      .replaceAll("SCRIPT_URL", url + "/viewer.js")
      .replace("SHEET_DATA", img);
    html =
      '<section id="paper-preview"><iframe style="width:95%;height:810px" referrerpolicy="no-referrer" sandbox="allow-scripts" srcdoc="' +
      frame.replaceAll("&", "&amp;").replaceAll('"', "&quot;") +
      '"></iframe></section>';
    await page.goto(url, { waitUntil: "domcontentloaded" });
  } else await page.goto(src, { waitUntil: "domcontentloaded" });
  const card = page.locator("#paper-preview");
  await card.scrollIntoViewIfNeeded();
  const reject = page.getByRole("button", {
    name: "Reject optional",
    exact: true,
  });
  if (await reject.isVisible()) await reject.click();
  const iframe = card.locator("iframe");
  assert.equal(await iframe.getAttribute("sandbox"), "allow-scripts");
  const f = iframe.contentFrame();
  const scene = f.locator("#scene[width]");
  await scene.waitFor();
  const pic = () => scene.evaluate((c) => c.toDataURL());
  const start = await pic(),
    count = await f.locator("#samples button").count();
  assert.ok(count >= 2);
  assert.equal(await f.locator("#model option").count(), 67);
  const before = page.url();
  const initial = requests.length;
  const resources = () =>
    scene.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((r) => r.name)
        .filter((u) => !u.startsWith("data:")),
    );
  const loaded = await resources();
  assert.equal(loaded.length, 1);
  assert.ok(loaded[0].includes("/viewer.js?"));
  if (process.env.PICS)
    await page.screenshot({ path: process.env.PICS + "/viewer.png" });
  await f.getByRole("button", { name: "Paper 2", exact: true }).click();
  assert.ok(start !== (await pic()));
  await f.locator("#model").selectOption("casita");
  await f.locator("#mix").click();
  assert.equal(await f.locator("#status").innerText(), "Mixed");
  const mixed = await pic();
  await scene.click();
  assert.notEqual(await f.locator("#panelTarget").inputValue(), "0");
  await f.locator("#panelSide").selectOption("-1");
  await f.getByRole("button", { name: "Paper 1", exact: true }).click();
  await f.locator("#undoMix").click();
  await f.locator("#panelTarget").selectOption("0");
  await f.locator("#panelSide").selectOption("0");
  assert.equal(mixed, await pic());
  await f.locator("#surprise").click();
  assert.notEqual(await f.locator("#model").inputValue(), "casita");
  await f.locator("#model").selectOption("casita");
  await f.locator("#toggle").click();
  await page.waitForTimeout(500);
  await f.locator("#toggle").click();
  assert.ok(+(await f.locator("#folding").inputValue()) < 100);
  for (const key of Object.keys(models)) {
    await f.locator("#model").selectOption(key);
    assert.ok(
      await scene.evaluate((c) =>
        new Uint32Array(
          c.getContext("2d").getImageData(0, 0, c.width, c.height).data.buffer,
        ).some((x) => x),
      ),
    );
  }
  await f.locator("#model").selectOption("almohada");
  await f.locator("#scale").fill("32");
  await f.locator("#rotate").click();
  await page.setViewportSize({ width: 375, height: 844 });
  await page.waitForTimeout(450);
  if (process.env.PICS)
    await page.screenshot({ path: process.env.PICS + "/viewer-mobile.png" });
  assert.ok(
    await scene.evaluate(
      (c) =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.body.scrollHeight <= innerHeight,
    ),
  );
  assert.equal(page.url(), before);
  console.log("swatches", count, "frame requests", requests);
  assert.equal(requests.length, initial);
  assert.deepEqual(await resources(), loaded);
  assert.ok(
    requests.every(
      ([m, url, ref]) => m === "GET" && url.includes("/viewer.js") && !ref,
    ),
  );
  console.log(
    "67 models, two credits, private selection, folding and mobile OK",
  );
} finally {
  server?.close();
  await browser.close();
}
