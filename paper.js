import { meadow } from "./meadow.js";
import { tr } from "./locale.js";
// One transform in unfolded millimetres. Individual pieces retain their
// offset within the complete sheet, even when viewed in isolation.
export function placement(g, image, scale, angle, dx, dy) {
  const factor =
    (Math.max(g.width / image.width, g.height / image.height) * scale) / 100;
  const a = Math.cos((angle * Math.PI) / 180) * factor,
    b = Math.sin((angle * Math.PI) / 180) * factor;
  const x = g.x + g.width / 2 + dx - (a * image.width - b * image.height) / 2;
  const y = g.y + g.height / 2 + dy - (b * image.width + a * image.height) / 2;
  return {
    a,
    b,
    x,
    y,
    uv(p) {
      const u = p.x - x,
        v = p.y - y;
      return [
        (a * u + b * v) / (factor * factor),
        (a * v - b * u) / (factor * factor),
      ];
    },
  };
}
const el = (id) => document.getElementById(id);
function svgNode(tag, attrs) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, value);
  return node;
}
export function paperEditor(openFlat, sync) {
  const input = el("artFile"),
    view = el("view"),
    hint = el("artHint"),
    scale = el("artScale"),
    angle = el("artAngle"),
    tile = el("tileArt");
  let image,
    geometry,
    previous,
    paint,
    offset = [0, 0],
    dx = 0,
    dy = 0,
    drag,
    version = 0;
  function texture() {
    if (!image || !geometry) return null;
    return {
      ...image,
      repeat: tile.checked,
      ...placement(geometry, image, +scale.value, +angle.value, dx, dy),
    };
  }
  function refresh() {
    el("scaleLabel").textContent = scale.value + " %";
    el("angleLabel").textContent = angle.value + "°";
    if (!paint) return;
    const { a, b, x, y } = texture();
    paint.setAttribute(
      tile.checked ? "patternTransform" : "transform",
      "matrix(" + [a, b, -b, a, x - offset[0], y - offset[1]].join(" ") + ")",
    );
  }
  function reset() {
    dx = dy = 0;
    scale.value = 100;
    angle.value = 0;
    tile.checked = true;
  }
  function mount(key, g, drawing, active) {
    geometry = g;
    paint = null;
    drag = null;
    if (previous && key !== previous) reset();
    previous = key;
    el("sample").hidden = !!image;
    el("artSettings").hidden = !image || active;
    el("uploadArt").textContent = image
      ? active
        ? tr("Editar papel en 2D", "Edit paper in 2D")
        : tr("Cambiar papel", "Change paper")
      : tr("＋ Subir papel", "＋ Add paper");
    hint.textContent = image
      ? active
        ? tr(
            "Papel en ambas caras. En el reverso se ve reflejado.",
            "The pattern appears mirrored on the back.",
          )
        : tr(
            "Arrastra el papel sobre el plano o usa las flechas.",
            "Drag the paper or use the arrow keys.",
          )
      : tr(
          "JPG, PNG o WebP · Solo vista previa",
          "JPG, PNG, or WebP · Preview only",
        );
    view.classList.toggle("decorated", !!image && !active);
    view.tabIndex = image && !active ? 0 : -1;
    if (!image || !drawing || active) return;
    const svg = view.querySelector("svg");
    const holes = [];
    let i = 0;
    for (const part of g.parts || [g]) {
      const delta = part.faces[0][0].map((n, j) => g.faces[i][0][j] - n);
      if (drawing === part || drawing === g) {
        offset = drawing === g ? [0, 0] : delta;
        for (const path of part.windows || [])
          holes.push(
            path.map((p) => p.map((n, j) => n + delta[j] - offset[j])),
          );
      }
      i += part.faces.length;
    }
    const path = [...drawing.faces, ...holes]
      .map((f) => "M" + f.map((p) => p.join(",")).join("L") + "Z")
      .join("");
    const defs = svgNode("defs", {}),
      cut = svg.querySelector("#cut");
    const clip = svgNode("clipPath", { id: "paperMask" });
    clip.append(svgNode("path", { d: path, "clip-rule": "evenodd" }));
    defs.append(clip);
    const layer = svgNode("g", { "clip-path": "url(#paperMask)" });
    const size = { width: image.width, height: image.height };
    const img = svgNode("image", { ...size, href: image.url });
    const area = {
      x: drawing.x - 1,
      y: drawing.y - 1,
      width: drawing.width + 2,
      height: drawing.height + 2,
    };
    layer.append(svgNode("rect", { ...area, fill: "white" }));
    if (tile.checked) {
      paint = svgNode("pattern", {
        id: "paperTile",
        patternUnits: "userSpaceOnUse",
        ...size,
      });
      paint.append(img);
      defs.append(paint);
      layer.append(svgNode("rect", { ...area, fill: "url(#paperTile)" }));
    } else {
      paint = img;
      layer.append(img);
    }
    svg.querySelectorAll("polygon").forEach((n) => n.remove());
    cut.before(defs, layer);
    refresh();
  }
  el("uploadArt").onclick = () =>
    image && !el("studio").hidden ? openFlat() : input.click();
  input.onchange = async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    const token = ++version;
    hint.textContent = tr("Preparando la imagen…", "Preparing image…");
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 30 * 1024 * 1024
      )
        throw Error();
      const bitmap = await createImageBitmap(file);
      if (token !== version) {
        bitmap.close();
        return;
      }
      const ratio = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      const width = (canvas.width = Math.max(
          1,
          Math.round(bitmap.width * ratio),
        )),
        height = (canvas.height = Math.max(
          1,
          Math.round(bitmap.height * ratio),
        ));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      image = {
        width,
        height,
        url: canvas.toDataURL(),
        pixels: ctx.getImageData(0, 0, width, height).data,
      };
      reset();
      openFlat();
    } catch {
      if (token === version)
        hint.textContent = tr(
          "No se pudo abrir. Usa un JPG, PNG o WebP de hasta 30 MB.",
          "Choose a valid JPG, PNG, or WebP file up to 30 MB.",
        );
    }
  };
  el("removeArt").onclick = () => {
    version++;
    image = null;
    openFlat();
  };
  el("centerArt").onclick = () => {
    reset();
    openFlat();
  };
  scale.oninput = angle.oninput = refresh;
  tile.onchange = openFlat;
  function point(e) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      view.querySelector("svg").getScreenCTM().inverse(),
    );
  }
  view.onpointerdown = (e) => {
    if (!paint || !e.isPrimary) return;
    view.setPointerCapture(e.pointerId);
    drag = point(e);
  };
  view.onlostpointercapture = () => (drag = null);
  view.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const next = point(e);
    dx += next.x - drag.x;
    dy += next.y - drag.y;
    drag = next;
    refresh();
  };
  view.onkeydown = (e) => {
    if (!paint || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    dx += e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    dy += e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
    refresh();
  };
  function sample(params) {
    version++;
    image = meadow();
    reset();
    if (!params) return;
    const read = (key, max) => {
      const n = Number(params.get(key));
      return Number.isFinite(n) && Math.abs(n) <= max ? n : 0;
    };
    dx = read("x", 10000);
    dy = read("y", 10000);
    scale.value = read("scale", 400) || 100;
    angle.value = read("angle", 180);
    tile.checked = params.get("tile") !== "0";
  }
  function write(params) {
    params.set("sample", "meadow");
    if (dx) params.set("x", +dx.toFixed(5));
    if (dy) params.set("y", +dy.toFixed(5));
    if (scale.value !== "100") params.set("scale", scale.value);
    if (angle.value !== "0") params.set("angle", angle.value);
    if (!tile.checked) params.set("tile", "0");
  }
  function saved() {
    if (image?.sample) sync();
  }
  scale.onchange = angle.onchange = saved;
  view.onpointerup = saved;
  view.onkeyup = saved;

  el("sample").onclick = () => {
    sample();
    openFlat();
  };
  return {
    mount,
    texture,
    sample,
    write,
    isSample: () => image?.sample === true,
  };
}
