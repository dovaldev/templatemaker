import { attach } from "../soma-strips.js";
import { foldedTabs } from "./tabs.js";
import { allowance } from "./layers.js";
import { register } from "./sequence.js";
import { X, v, sub, sum, avg, pose, mapFace } from "./math.js";
import { prepare } from "./rigid.js";
import { special, covered } from "./surfaces.js";
import { Quaternion } from "three";
export function model3d(k, values, g, selected = -1) {
  values = g.adjustment?.values ?? values;
  const parts = g.parts || [g];
  let at = 0;
  const plans = parts.map((p, i) => {
    const start = v(g.faces[at][0]).sub(v(p.faces[0][0]));
    at += p.faces.length;
    if (p.paper) p = { ...p, faces: p.board.faces };
    else if (p.glue?.length)
      p = {
        ...p,
        extension: p.faces.at(-1),
        faces: p.faces.slice(0, -p.glue.length),
      };
    const plan = special(k, values, i, p, parts) || prepare(k, values, i, p);
    return { ...plan, p, start, i };
  });
  let offsets;
  function draw(t, explode = 0, stock = 0, includeTabs = false) {
    const loose = !!parts[0]?.paper;
    const time = t;
    if (loose) t = Math.max(0, (t - 0.36) / 0.64);
    const inner = stock ? (g.adjustment?.innerStock ?? stock) : 0;
    const popup = k === "popup" && selected < 0 && !explode;
    const spin = k === "carrusel" && selected < 0;
    const phase = popup
      ? Math.min(1, t / 0.62)
      : spin
        ? Math.min(1, t / 0.8)
        : t;
    const turn = spin && t > 0.8 ? (t - 0.8) * Math.PI * 10 : 0;
    // After assembly, the step forms a parallelogram with the card leaves.
    const book =
      popup && t > 0.62
        ? (Math.PI / 2 -
            Math.max(0.035, Math.atan2(2 * stock, values[2] * 0.4))) *
          Math.sin((Math.PI * (t - 0.62)) / 0.38)
        : 0;
    const wrap = covered.includes(k),
      lid = wrap || ["tapa", "explosiva", "cajon"].includes(k);
    const project =
      selected < 0 && plans.some((plan) => plan.p.rig?.lift?.some(Boolean));
    const staged =
      selected < 0 && (project || k === "cuaderno" || lid || k === "separador");
    const travel = staged ? Math.min(1, phase / 0.72) : phase;
    const multi = selected < 0 && plans.length > 1;
    const fold = multi ? Math.min(1, travel / 0.72) : travel;
    const lift = staged ? Math.min(1, (1 - phase) / 0.28) : 0;
    const groups = plans.map(({ p, i, target, start, draw }) => {
      if (selected >= 0 && i !== selected) return [];
      const move = target || pose();
      const q = new Quaternion().slerp(move.q, fold);
      const center = avg(p.faces[0].map(v));
      const finish = center.clone().applyQuaternion(move.q).add(move.o);
      const offset = sum(center, start)
        .lerp(finish, fold)
        .sub(center.applyQuaternion(q));
      if (stock && k === "mochila" && i === 1) offset.y += (0.5 - stock) * fold;
      if (stock && k === "cuaderno" && (i === 3 || i === 4))
        offset.x += ((stock + 3 * inner) / 2 - 0.6) * (i === 3 ? 1 : -1) * fold;
      if (stock && k === "popup" && i === 2) offset.y += (stock - 0.4) * fold;
      if (stock && k === "maleta" && i >= 3) offset.z += (stock - 0.35) * fold;
      if (stock && k === "adviento") {
        const cell = Math.floor(i / 2);
        offset.x += (cell % 6) * (stock - 1) * fold;
        offset.z += Math.floor(cell / 6) * (stock - 1) * fold;
      }
      if (k === "soma" && multi) {
        // Unit translations satisfying the contact constraints of all 27
        // occupied cells in solution.json, including diagonal neighbors.
        const spacing = [
          [0, 0, 1],
          [0, 0, 0],
          [1, 0, 2],
          [2, 1, 1],
          [0, 1, 3],
          [2, 2, 2],
          [1, 1, 0],
        ];
        offset.addScaledVector(v(spacing[i]), stock * fold);
      }
      if (k === "separador" && i >= values[3] - 1 && selected < 0)
        offset.z += values[2] * 1.2 * (fold * lift + explode);
      if (lid && i >= (wrap ? 2 : 1) && selected < 0) {
        const amount = fold * lift + explode;
        if (k === "cajon") offset.x += amount * values[0] * 1.12;
        else
          offset.z +=
            amount *
            (wrap
              ? plans[1].p.faces[0][2][1] * 1.3
              : values[2] + values[1] * 0.6);
      }
      if (k === "cuaderno" && i === 5 && multi)
        offset.y += values[1] * fold * lift;
      if (project && p.rig?.lift)
        offset.addScaledVector(v(p.rig.lift), fold * lift + explode);
      if (k === "multicapa" && i < 3)
        offset.z += (stock + explode * values[1] * 0.6) * i * fold;
      if (k === "adviento" && selected < 0 && i % 2 === 0 && fold === 1) {
        const distance = Math.min(1, lift * (1 + (i % 12) / 14));
        offset.y -= values[1] * 1.12 * (distance - lift);
      }
      return draw(fold, stock, includeTabs).map((f, j) => {
        const layer =
          k === "album"
            ? j
            : k === "sobre"
              ? [0, 1, 3, 1, 2][j]
              : k === "bolsillo"
                ? [0, 1, 1, 2][j]
                : 0;
        const shift = offset.clone();
        shift.z +=
          layer * stock * (k === "sobre" ? Math.min(1, fold * 3) : fold);
        if (wrap && i % 2 === 0) shift.z += (i === 0 ? -1 : 1) * stock * fold;
        return {
          ...mapFace(f, (u) => {
            const point = u.clone().applyQuaternion(q).add(shift);
            if (book) {
              const s = values[2],
                y = point.y,
                z = point.z;
              if ((i === 0 && j === 1) || (i === 1 && j === 1)) {
                point.y = z * Math.sin(book);
                point.z = z * Math.cos(book);
              } else if (i === 1 && j === 0) {
                point.y = y + s * Math.sin(book);
                point.z = s * Math.cos(book);
              } else if ((i === 1 && j === 2) || i === 2) {
                point.y = s + (y - s) * Math.cos(book) + z * Math.sin(book);
                point.z = z * Math.cos(book) - (y - s) * Math.sin(book);
              }
            }
            if (turn && i) point.applyAxisAngle(v([0, 0, 1]), turn);
            return point;
          }),
          part: i,
        };
      });
    });
    const onset = wrap
      ? 0.45
      : ({
          casita: 0.48,
          cajon: g.adjustment ? 0.86 : 0.94,
          poligonal: g.adjustment ? 0.86 : 0.94,
          prisma: 0.56,
          hexagono: 0.56,
          curva: 0.5,
          leche: 0.5,
          asa: 0.5,
          caja: 0.34,
          tarjetas: 0.34,
          baja: 0.21,
          correo: 0.55,
        }[k] ?? 0.94);
    if (stock && fold > onset && k !== "soma") {
      offsets ??= allowance(k, draw(1), wrap);
      let index = 0;
      const depth =
        stock *
        Math.min(
          1,
          (fold - onset) /
            (k === "casita" ? 0.07 : wrap ? 0.1 : onset < 0.94 ? 0.1 : 0.06),
        );
      for (const group of groups)
        for (const f of group) {
          if (f.glue) continue;
          const id = index++;
          let delta = offsets[id];
          if (k === "casita" && [3, 6, 15].includes(id)) {
            // The roof travels with its wall until it starts closing.
            const start = id === 6 ? 0.78 : 0.55;
            const blend = Math.min(1, Math.max(0, (fold - start) / 0.2));
            delta = offsets[id === 6 ? 5 : 2].clone().lerp(delta, blend);
          }
          let gauge = depth;
          if (delta.lengthSq() && fold < 1 && onset < 0.94 && k !== "casita") {
            const seam =
              wrap ||
              (["caja", "tarjetas"].includes(k) && id === 12) ||
              (k === "hexagono" && id === 6) ||
              (k === "cajon" && f.part === 1 && f === group.at(-1)) ||
              (k === "poligonal" && id === values[2]) ||
              (k === "prisma" && id === 3) ||
              (k === "curva" && id >= 153) ||
              (["asa", "leche"].includes(k) && id >= 26);
            if (seam) {
              const target = plans[f.part].target?.q;
              if (target)
                delta = delta
                  .clone()
                  .applyQuaternion(target.clone().invert())
                  .applyQuaternion(new Quaternion().slerp(target, fold));
            } else if (!(
              (k === "baja" && [6, 7, 10, 11].includes(id)) ||
              (k === "correo" && id === 5)
            ))
              gauge = stock * Math.max(0, (fold - 0.94) / 0.06);
          }
          if (book && id === 3) delta = delta.clone().applyAxisAngle(X, -book);
          // Slide the polygon seam along its supporting wall, keeping the hinge on it.
          if (g.adjustment && k === "poligonal" && id === values[2]) {
            const [a, b] = group[id - 1].points;
            delta = sub(a, b)
              .normalize()
              .divideScalar(Math.sin((2 * Math.PI) / values[2]));
          }
          if (delta.lengthSq())
            for (const p of [...f.points, ...f.holes.flat()])
              p.addScaledVector(delta, gauge);
        }
    }
    if (loose && includeTabs) attach(groups, plans, time, stock, inner, fold);
    else if (includeTabs && !groups[0]?.some((f) => f.glue)) {
      for (const f of foldedTabs(
        groups.flat(),
        parts,
        t,
        k === "soma" ? (stock + inner) / 2 : inner,
        selected,
        k,
      ))
        groups[f.part].push(f);
    }
    if (multi) register(groups, k, loose ? time : travel, stock, wrap);
    if (!staged && explode > 0 && selected < 0 && groups.length > 1) {
      const centers = groups.map((group) =>
        avg(group.flatMap((f) => f.points)),
      );
      const mid = avg(centers);
      groups.forEach((group, i) => {
        const delta = sub(centers[i], mid).multiplyScalar(explode);
        for (const f of group)
          for (const p of [...f.points, ...f.holes.flat()]) p.add(delta);
      });
    }
    const fs = groups.flat();
    if (inner !== stock)
      for (const f of fs)
        if (f.glue || (k === "cuaderno" && f.part !== 0)) f.gauge = inner;
    return includeTabs
      ? [...fs.filter((f) => !f.glue), ...fs.filter((f) => f.glue)]
      : fs;
  }
  function assembly(t, explode = 0, stock = 0) {
    return draw(t, explode, stock, true);
  }
  return {
    plans,
    selected,
    draw: parts.some((p) => p.glue?.length) ? assembly : draw,
    k,
    values,
    g,
  };
}
