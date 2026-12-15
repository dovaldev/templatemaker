import { palette } from "./palette.js";
import { tr } from "../locale.js";
import { model3d } from "./engine.js";
import { paint } from "./render.js";
import { inspect } from "./fit.js";
const el = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
export function studio() {
  const canvas = el("scene"),
    slider = el("progress"),
    apart = el("apart"),
    result = el("fit");
  let model,
    texture,
    uv,
    az = 0,
    tilt = 0,
    zoom = 1,
    t = 1,
    limit = 1,
    stock,
    frame,
    drag,
    lastKey;
  const colors = palette(canvas, draw);
  function draw() {
    if (!model || !canvas.clientWidth) return;
    const faces = model.draw(t, apart.checked ? 0.85 : 0, stock);
    paint(
      canvas,
      faces,
      stock,
      az +
        (0.59 +
          ((
            texture
              ? ["adviento", "mochila", "maleta"].includes(model.k)
              : model.k === "popup"
          )
            ? Math.PI
            : 0)) *
          t,
      Math.PI / 2 - t * 0.94 + tilt,
      zoom,
      texture,
      uv,
      colors.layer(),
    );
    const stage = el("stripStage");
    stage.hidden = !model.g.sheets;
    if (!stage.hidden)
      stage.textContent =
        t < 0.18
          ? tr(
              "1 · Coloca las tiras numeradas",
              "1 · Position the numbered strips",
            )
          : t < 0.36
            ? tr(
                "2 · Pliega y pega la primera mitad",
                "2 · Fold and glue the first half",
              )
            : t < 0.821 || model.selected >= 0
              ? tr(
                  "3 · Cierra los bloques y pega la otra mitad",
                  "3 · Close the blocks and glue the other half",
                )
              : tr(
                  "4 · Encaja los siete bloques",
                  "4 · Fit the seven blocks together",
                );
    slider.value = t * 100;
    el("percent").textContent = Math.round(t * 100) + " %";
  }
  function stop() {
    cancelAnimationFrame(frame);
    el("pause").disabled = true;
  }
  function play(dir) {
    stop();
    if (dir === 1 && t >= limit) t = 0;
    if (dir === -1 && t === 0) t = limit;
    apart.checked = false;
    const start = performance.now(),
      from = t;
    el("pause").disabled = false;
    function tick(now) {
      t = clamp(
        from + (dir * (now - start)) / (model.g.sheets ? 10000 : 4000),
        0,
        limit,
      );
      draw();
      if (dir === 1 ? t < limit : t > 0) frame = requestAnimationFrame(tick);
      else stop();
    }
    frame = requestAnimationFrame(tick);
  }
  el("pause").onclick = stop;
  el("assemble").onclick = () => play(1);
  el("unfold").onclick = () => play(-1);
  slider.oninput = () => {
    stop();
    t = slider.valueAsNumber / 100;
    draw();
  };
  apart.onchange = () => {
    stop();
    t = limit;
    draw();
  };
  el("home").onclick = () => {
    az = tilt = 0;
    zoom = 1;
    draw();
  };
  el("plus").onclick = () => {
    zoom = Math.min(5, zoom * 1.25);
    draw();
  };
  el("minus").onclick = () => {
    zoom = Math.max(0.35, zoom / 1.25);
    draw();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    az -= (e.clientX - drag.clientX) * 0.012;
    tilt += (e.clientY - drag.clientY) * 0.012;
    drag = e;
    draw();
  };
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    az += e.key === "ArrowRight" ? 0.15 : e.key === "ArrowLeft" ? -0.15 : 0;
    tilt += e.key === "ArrowUp" ? 0.15 : e.key === "ArrowDown" ? -0.15 : 0;
    draw();
  };
  new ResizeObserver(draw).observe(canvas);
  function update(k, values, g, selected, paper, material, unit) {
    const valid =
      g && el("stock").validity.valid && el("tolerance").validity.valid;
    canvas.hidden = !valid;
    for (const id of ["motion", "separation", "assemble", "unfold", "progress"])
      el(id).hidden = !valid;
    result.classList.remove("warn");
    if (!valid) {
      model = null;
      colors.setup(null);
      result.textContent = g
        ? tr(
            "Introduce un grosor de 0,01 a 5 mm y una reserva de 0 a 5 mm.",
            "Use a thickness of 0.01 to 5 mm and an allowance of 0 to 5 mm.",
          )
        : tr("Revisa las medidas del plano.", "Check the layout dimensions.");
      return;
    }
    if (k !== lastKey) {
      t = 1;
      az = tilt = 0;
      zoom = 1;
      apart.checked = false;
      lastKey = k;
    }
    stock = material.stock;
    const all = model3d(k, values, g);
    model = selected < 0 ? all : model3d(k, values, g, selected);
    texture = paper;
    uv = texture
      ? model
          .draw(0)
          .map((f) =>
            [...f.points, ...f.holes.flat()].map((p) => texture.uv(p)),
          )
      : null;
    colors.setup(model, k + ":" + selected);
    el("motion").hidden = k === "etiqueta";
    el("separation").hidden = selected >= 0 || all.plans.length === 1;
    if (el("separation").hidden) apart.checked = false;
    const report =
      material.report ?? inspect(all, stock, material.tolerance, unit);
    const atEnd = t >= limit;
    limit = selected < 0 ? report.limit : 1;
    slider.max = String(Math.round(limit * 100));
    t = atEnd ? limit : Math.min(t, limit);
    result.classList.toggle("warn", report.warning);
    result.textContent =
      (report.warning
        ? tr("Revisa el encaje. ", "Check the fit. ")
        : report.margin !== null
          ? tr(
              "Margen estimado positivo. ",
              "Estimated clearance is positive. ",
            )
          : "") + report.detail;
    draw();
  }
  return { update, stop };
}
