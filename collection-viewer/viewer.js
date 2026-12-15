import { models, make } from "../geometry.js";
import { templates } from "../english.js";
import { model3d } from "../folding/engine.js";
import { paint } from "../folding/render.js";
import { placement } from "../paper.js";

const $ = (id) => document.getElementById(id);
const sheet = $("sheet"),
  canvas = $("scene"),
  model = $("model"),
  toggle = $("toggle"),
  scale = $("scale"),
  slider = $("folding");
let folded,
  flat,
  texture,
  paper,
  uv,
  angle = 0,
  dx = 0,
  dy = 0,
  az = 0,
  tilt = 0,
  progress = 1,
  dir = -1,
  drag,
  frame,
  moving = false;
function render() {
  if (!texture || !canvas.clientWidth) return;
  paint(
    canvas,
    folded.draw(progress, 0, 0.3),
    0.3,
    az + 0.59 * progress,
    Math.PI / 2 - 0.94 * progress + tilt,
    1,
    texture,
    uv,
  );
  slider.value = Math.round(progress * 100);
  $("percent").textContent = slider.value + "%";
}
function map() {
  if (!paper) return;
  const factor = scale.valueAsNumber;
  $("size").textContent = factor + "%";
  texture = {
    ...paper,
    repeat: true,
    ...placement(folded.g, paper, factor, angle, dx, dy),
  };
  uv = flat.map((f) =>
    [...f.points, ...f.holes.flat()].map((p) => texture.uv(p)),
  );
  render();
}
function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  toggle.textContent = progress === 0 || dir === 1 ? "Fold" : "Unfold";
}
function reset() {
  progress = 1;
  dir = -1;
  pause();
  az = tilt = dx = dy = angle = 0;
  scale.value = 18;
  moving = false;
  setMode();
  map();
}
function selectModel() {
  const k = model.value,
    v = models[k][1];
  folded = model3d(k, v, make(k, v));
  flat = folded.draw(0);
  reset();
}
function setMode() {
  $("mode").setAttribute("aria-pressed", moving);
  $("mode").textContent = moving ? "Rotate model" : "Move paper";
  canvas.style.cursor = moving ? "move" : "grab";
}
function move(x, y) {
  if (moving) {
    const mm =
      Math.max(folded.g.width, folded.g.height) /
      Math.min(canvas.clientWidth, canvas.clientHeight);
    dx += x * mm;
    dy += y * mm;
    map();
  } else {
    az -= x * 0.012;
    tilt += y * 0.012;
    render();
  }
}
function selectPaper(button, index, count) {
  for (const b of $("samples").children)
    b.setAttribute("aria-pressed", b === button);
  const size = sheet.naturalHeight;
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = size;
  const ctx = buffer.getContext("2d");
  ctx.drawImage(sheet, index * size, 0, size, size, 0, 0, size, size);
  paper = {
    width: size,
    height: size,
    pixels: ctx.getImageData(0, 0, size, size).data,
  };
  buffer.width = 0;
  $("status").textContent = index + 1 + " of " + count;
  map();
}
async function start() {
  await sheet.decode();
  const size = sheet.naturalHeight;
  const count = sheet.naturalWidth / size;
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 18 ||
    size < 144 ||
    size > 768 ||
    sheet.naturalWidth > 16383
  )
    throw Error();
  const keys = Object.keys(models).sort((a, b) =>
    templates[a][0].localeCompare(templates[b][0], "en-US"),
  );
  for (const key of keys) model.add(new Option(templates[key][0], key));
  model.value = "explosiva";
  selectModel();
  for (let i = 0; i < count; i++) {
    const tile = document.createElement("canvas"),
      button = document.createElement("button");
    tile.width = tile.height = 144;
    tile
      .getContext("2d")
      .drawImage(sheet, i * size, 0, size, size, 0, 0, 144, 144);
    button.setAttribute("aria-label", "Paper " + (i + 1));
    button.append(tile);
    button.onclick = () => selectPaper(button, i, count);
    $("samples").append(button);
  }
  $("samples").firstChild.click();
  model.onchange = selectModel;
  scale.oninput = map;
  $("reset").onclick = reset;
  $("rotate").onclick = () => {
    angle = (angle + 90) % 360;
    map();
  };
  $("mode").onclick = () => {
    moving = !moving;
    setMode();
  };
  slider.oninput = () => {
    progress = slider.valueAsNumber / 100;
    dir = progress < 0.5 ? 1 : -1;
    pause();
    render();
  };
  toggle.onclick = () => {
    if (frame) {
      pause();
      return;
    }
    toggle.textContent = "Pause";
    const t = performance.now(),
      from = progress;
    function tick(now) {
      progress = Math.max(0, Math.min(1, from + (dir * (now - t)) / 3500));
      render();
      if ((dir > 0 && progress < 1) || (dir < 0 && progress > 0))
        frame = requestAnimationFrame(tick);
      else {
        dir *= -1;
        pause();
      }
    }
    frame = requestAnimationFrame(tick);
  };
  canvas.onpointerdown = (e) => {
    if (e.isPrimary) {
      canvas.setPointerCapture(e.pointerId);
      drag = e;
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    move(e.clientX - drag.clientX, e.clientY - drag.clientY);
    drag = e;
  };
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    move(
      e.key === "ArrowLeft" ? -12 : e.key === "ArrowRight" ? 12 : 0,
      e.key === "ArrowUp" ? -12 : e.key === "ArrowDown" ? 12 : 0,
    );
  };
  new ResizeObserver(render).observe(canvas);
}
start().catch(() => {
  $("status").textContent = "Preview unavailable";
});
