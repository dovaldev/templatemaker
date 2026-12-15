import { v, sub, sum, avg, pose, mapFace } from "./math.js";
import { prepare } from "./rigid.js";
import { special, covered } from "./surfaces.js";
import { Quaternion } from "three";
export function model3d(k, values, g, selected = -1) {
  const parts = g.parts || [g];
  let at = 0;
  const plans = parts.map((p, i) => {
    const start = v(g.faces[at][0]).sub(v(p.faces[0][0]));
    at += p.faces.length;
    const plan = special(k, values, i, p, parts) || prepare(k, values, i, p);
    return { ...plan, p, start, i };
  });
  function draw(t, explode = 0, stock = 0) {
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
        ? (Math.PI / 2 - 0.035) * Math.sin((Math.PI * (t - 0.62)) / 0.38)
        : 0;
    const wrap = covered.includes(k),
      lid = wrap || ["tapa", "explosiva", "cajon"].includes(k);
    const project =
      selected < 0 && plans.some((plan) => plan.p.rig?.lift?.some(Boolean));
    const staged = selected < 0 && (project || lid || k === "separador");
    const fold = staged ? Math.min(1, phase / 0.72) : phase;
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
      if (project && p.rig?.lift)
        offset.addScaledVector(v(p.rig.lift), fold * lift + explode);
      if (k === "multicapa" && i < 3)
        offset.z += (stock + explode * values[1] * 0.6) * i * fold;
      if (k === "adviento" && selected < 0 && i % 2 === 0 && fold === 1) {
        const distance = Math.min(1, lift * (1 + (i % 12) / 14));
        offset.y -= values[1] * 1.12 * (distance - lift);
      }
      return draw(fold).map((f, j) => {
        const layer =
          k === "album"
            ? j
            : k === "sobre"
              ? [0, 1, 3, 1, 2][j]
              : k === "bolsillo"
                ? [0, 1, 1, 2][j]
                : 0;
        const shift = offset.clone();
        shift.z += layer * stock * fold;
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
    return groups.flat();
  }
  return { plans, draw, k, values, g };
}
