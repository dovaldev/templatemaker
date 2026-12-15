import { chromium } from "playwright";
import assert from "node:assert/strict";
import { models } from "./geometry.js";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const failures = [],
    uploads = [];
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") failures.push(m.text());
  });
  p.on("request", (r) => {
    const url = new URL(r.url());
    if (!/^https?:$/.test(url.protocol)) return;
    const body = r.postDataBuffer() || Buffer.alloc(0);
    const probe = r.url() + " " + body.toString("utf8");
    if (
      /local-private|data:image|iVBORw0KGgo|multipart\/form-data/i.test(
        probe,
      ) ||
      body.includes(Buffer.from([137, 80, 78, 71]))
    )
      failures.push("Imagen o nombre presente en una petición");
    // Cloudflare also sends performance beacons when no paper is loaded.
    if (
      r.method() === "POST" &&
      url.origin === new URL(p.url()).origin &&
      url.pathname === "/cdn-cgi/rum" &&
      body.length < 4096
    ) {
      if (!body.length) return;
      try {
        if (JSON.parse(body.toString()).pageloadId) return;
      } catch {}
    }
    if (r.method() !== "GET") uploads.push(r.method() + " " + url.pathname);
  });
  await p.goto(
    (process.argv[2] || "http://localhost:4173/") + "?modelo=explosiva",
  );
  await p.waitForSelector("#view svg");
  const click = (id) => p.click("#" + id);
  const src = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 480;
    const ctx = c.getContext("2d");
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ["#f05678", "#f9bc56", "#4877d4", "#158c89"][i];
      ctx.fillRect((i % 2) * 240, Math.floor(i / 2) * 240, 240, 240);
    }
    ctx.fillStyle = "white";
    ctx.font = "bold 24px sans-serif";
    for (let y = 0; y < 480; y += 60)
      for (let x = 0; x < 480; x += 60) ctx.fillText("A→", x + 7, y + 37);
    return c.toDataURL().split(",")[1];
  });
  await p.setInputFiles("#artFile", {
    name: "local-private.png",
    mimeType: "image/png",
    buffer: Buffer.from(src, "base64"),
  });
  await p.waitForSelector("#paperTile", { state: "attached" });
  const matrix = () => p.getAttribute("#paperTile", "patternTransform");
  const initial = await matrix();
  await p
    .locator("#view")
    .evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  const box = await p.locator("#view").boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width / 2 + 24, box.y + box.height / 2 + 18);
  await p.mouse.up();
  assert.notEqual(initial, await matrix());
  await p.fill("#artAngle", "30");
  await p.fill("#artScale", "50");
  const moved = await matrix();
  await click("tileArt");
  await p.waitForSelector("#view image");
  await click("tileArt");
  assert.equal(await matrix(), moved);
  await click("centerArt");
  assert.equal(await matrix(), initial);
  const shot = async (n) => {
    if (process.env.PICS)
      await p
        .locator("article")
        .screenshot({ path: process.env.PICS + "/" + n + ".png" });
  };
  await shot("sheet");
  await click("solid");
  await p.waitForSelector("#scene[width]");
  await shot("solid");
  const move = async (n) =>
    p.locator("#progress").evaluate((s, n) => {
      s.value = n;
      s.dispatchEvent(new Event("input"));
    }, n);
  await move(0);
  await shot("unfolded");
  await move(100);
  await click("expand");
  for (const k of Object.keys(models)) {
    await p.locator('[data-key="' + k + '"]').evaluate((e) => e.click());
    await p.waitForFunction(
      () => !document.querySelector("#fit").textContent.includes("Cargando"),
    );
    for (const t of [0, 53, 100]) {
      await move(t);
      const colored = await p.locator("#scene").evaluate((c) => {
        const ctx = c.getContext("2d"),
          buf = ctx.getImageData(0, 0, c.width, c.height).data;
        let count = 0;
        for (let i = 0; i < buf.length; i += 64)
          if (
            buf[i + 3] &&
            ((buf[i + 1] > buf[i] * 3 && buf[i + 2] > buf[i] * 3) ||
              (buf[i] > buf[i + 1] * 2 && buf[i + 2] > buf[i + 1]) ||
              (buf[i + 2] > buf[i] * 2 && buf[i + 1] > buf[i] * 1.3) ||
              (buf[i] > buf[i + 2] * 2 && buf[i + 1] > buf[i + 2] * 1.7))
          )
            count++;
        return count;
      });
      assert.ok(colored > 10, k + " " + t + " " + failures.join(" "));
    }
  }
  await p.locator('[data-key="tapa"]').evaluate((e) => e.click());
  await p.selectOption("#part", "1");
  await click("flat");
  await p.waitForSelector("#view image", { state: "attached" });
  await p.waitForSelector("#view rect[fill*=paperTile]");
  await p.setViewportSize({ width: 360, height: 800 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= 360),
  );
  assert.ok(!p.url().includes("private"));
  await click("removeArt");
  assert.equal(await p.locator("#view image").count(), 0);
  assert.deepEqual(failures, []);
  assert.deepEqual(uploads, []);
  console.log(
    "79 modelos con papel en tres posiciones, arrastre, giro, tamaño, repetición, pieza, móvil y borrado verificados",
  );
} finally {
  await browser.close();
}
