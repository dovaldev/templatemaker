import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { createIcons, Scan, RotateCcw, Download, Link2, CodeXml } from "lucide";
import { models, labels, make } from "./geometry.js";
import { svg, dxf, pdf, sheet } from "./files.js";
import { art } from "./art.js";
const $ = (s) => document.querySelector(s),
  q = new URLSearchParams(location.search);
let k, values, g, page;
const scale = () => ({ mm: 1, cm: 10, in: 25.4 })[$("#unit").value];
const keys = Object.keys(models);
keys.forEach((key, i) => {
  let el = document.createElement("button");
  el.innerHTML = art(i) + models[key][0];
  el.onclick = () => choose(key);
  $("#gallery").append(el);
});
function choose(key, params) {
  k = key;
  const [title, defaults, guide] = models[k];
  values = defaults.map((v, i) => Number(params?.get("m" + i)) || v);
  $("#title").textContent = title;
  $("#guide").textContent = guide;
  Array.from($("#gallery").children).forEach((el, i) =>
    el.setAttribute("aria-pressed", keys[i] === k),
  );
  fields();
}
function fields() {
  $("#fields").replaceChildren();
  labels(k).forEach((name, i) => {
    const el = document.createElement("label"),
      input = document.createElement("input"),
      points = name === "Puntas",
      factor = points ? 1 : scale();
    input.type = "number";
    input.step = points ? "1" : "any";
    input.value = +(values[i] / factor).toFixed(6);
    input.oninput = () => {
      values[i] = +(input.value * factor).toFixed(6);
      render();
    };
    el.append(name, input);
    $("#fields").append(el);
  });
  render();
}
function render() {
  const valid = values.every((v, i) =>
    k === "estrella" && i === 1
      ? Number.isInteger(v) && v >= 3 && v <= 24
      : v >= 10 && v <= 1000,
  );
  g = valid ? make(k, values) : null;
  page = g && sheet(g, $("#paper").value);
  $("#view").innerHTML = g ? svg(g, true) : "";
  $("output").textContent = g
    ? [g.width, g.height].map((n) => +n.toFixed(2)).join(" × ") + " mm"
    : "";
  $("#notice").textContent = !g
    ? "Usa medidas de 10 a 1000 mm y de 3 a 24 puntas."
    : !page
      ? "No cabe a escala real. Elige papel Libre o reduce las medidas."
      : "Imprime al 100 %, sin ajustar a página.";
  $("#notice").classList.toggle("warn", !page);
  $("#pdf").disabled = !page;
  for (let id of ["svg", "dxf", "share"]) $("#" + id).disabled = !g;
  if (valid) {
    let p = new URLSearchParams({
      modelo: k,
      papel: $("#paper").value,
      unidad: $("#unit").value,
    });
    values.forEach((v, i) => p.set("m" + i, v));
    history.replaceState(null, "", "?" + p);
  }
}
$("#reset").onclick = () => choose(k);
$("#unit").onchange = fields;
$("#paper").onchange = render;
$("#share").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("#share").textContent = "Enlace copiado";
    setTimeout(() => ($("#share").textContent = "Compartir"), 1800);
  } catch {
    prompt("Copia este enlace", location.href);
  }
};
for (const id of ["pdf", "svg", "dxf"])
  $("#" + id).onclick = async () => {
    const a = document.createElement("a");
    a.download = "pliega-" + k + "-CC0." + id;
    const data =
      id === "pdf" ? await pdf(g, page) : id === "svg" ? svg(g) : dxf(g);
    a.href = URL.createObjectURL(
      new Blob([data], {
        type: {
          pdf: "application/pdf",
          svg: "image/svg+xml",
          dxf: "application/dxf",
        }[id],
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
for (const [id, param] of [
  ["unit", "unidad"],
  ["paper", "papel"],
]) {
  let el = $("#" + id);
  if ([...el.options].some((o) => o.value === q.get(param)))
    el.value = q.get(param);
}
choose(keys.includes(q.get("modelo")) ? q.get("modelo") : keys[0], q);
createIcons({ icons: { Scan, RotateCcw, Download, Link2, CodeXml } });
