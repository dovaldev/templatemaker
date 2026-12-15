import { mixer } from "./panels.js";
import { placement } from "../paper.js";
import { tr } from "../locale.js";
const el = (id) => document.getElementById(id);
export function palette(canvas, draw) {
  const papers = [],
    tray = el("swatchTray"),
    size = el("panelSize"),
    input = el("localPapers"),
    hint = el("panelHint");
  let flat = [],
    g,
    epoch = 0;
  const mix = mixer(canvas, el("panelControls"), refresh);
  function refresh() {
    el("panelUndo").disabled = !mix.canUndo();
    el("panelMix").disabled = papers.length < 2;
    const id = mix.common();
    for (const [i, b] of [...tray.children].entries())
      b.setAttribute("aria-pressed", i === id);
    draw();
  }
  function add(c) {
    const { width, height } = c;
    const pixels = c.getContext("2d").getImageData(0, 0, width, height).data;
    const id = papers.push({ width, height, pixels, repeat: true }) - 1;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", tr("Papel ", "Paper ") + (id + 1));
    button.append(c);
    tray.append(button);
    button.onclick = () => mix.apply(id);
  }
  const limit = 12;
  function error() {
    hint.textContent = tr(
      "Máximo 12 papeles. Usa JPG, PNG o WebP de hasta 30 MB.",
      "Up to 12 papers. Use JPG, PNG or WebP up to 30 MB.",
    );
  }
  el("panelFiles").onclick = () => input.click();
  input.onchange = async () => {
    const files = Array.from(input.files);
    input.value = "";
    const token = ++epoch;
    hint.textContent = "";
    for (const file of files) {
      if (papers.length >= limit) {
        error();
        break;
      }
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 30 * 1024 * 1024
      ) {
        error();
        continue;
      }
      let bitmap;
      try {
        bitmap = await createImageBitmap(file);
        if (token !== epoch) return;
        const c = document.createElement("canvas"),
          ratio = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
        c.width = Math.max(1, Math.round(bitmap.width * ratio));
        c.height = Math.max(1, Math.round(bitmap.height * ratio));
        const ctx = c.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(bitmap, 0, 0, c.width, c.height);
        add(c);
      } catch {
        error();
      } finally {
        bitmap?.close();
      }
    }
    refresh();
  };
  el("makeLabel").onclick = () => {
    if (papers.length >= limit) return error();
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 384;
    const ctx = c.getContext("2d");
    ctx.fillStyle = el("panelColor").value;
    ctx.fillRect(0, 0, 768, 384);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    ctx.fillStyle =
      0.299 * r + 0.587 * g + 0.114 * b > 145 ? "#192334" : "#fff";
    ctx.font = "bold 80px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(el("panelText").value.trim(), 384, 192, 690);
    add(c);
    mix.apply(papers.length - 1);
  };
  el("panelUndo").onclick = mix.undo;
  el("panelMix").onclick = () => mix.shuffle(papers.length);
  el("clearPalette").onclick = () => {
    epoch++;
    papers.length = 0;
    tray.replaceChildren();
    hint.textContent = "";
    el("panelText").value = "";
    mix.clear();
  };
  size.oninput = draw;
  const box = el("panelStudio");
  box.ontoggle = draw;
  return {
    setup(model, id) {
      box.hidden = !model;
      if (!model) return;
      g = model.g;
      flat = model.draw(0);
      mix.setup(flat, id + ":" + flat.length);
      refresh();
    },
    layer() {
      if (!box.open && !papers.length) return;
      const maps = new Map();
      return mix.bind((group, s, i) => {
        const id = mix.value(group, s),
          texture = papers[id];
        if (!texture) return;
        if (!maps.has(id))
          maps.set(id, placement(g, texture, +size.value, 0, 0, 0));
        const f = flat[i];
        return {
          texture,
          coords: [...f.points, ...f.holes.flat()].map((p) =>
            maps.get(id).uv(p),
          ),
        };
      });
    },
  };
}
