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
    const wrap = covered.includes(k),
      lid = wrap || ["tapa", "explosiva", "cajon"].includes(k);
    const staged = selected < 0 && (lid || k === "separador");
    const fold = staged ? Math.min(1, t / 0.72) : t;
    const lift = staged ? Math.min(1, (1 - t) / 0.28) : 0;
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
          ...mapFace(f, (u) => u.clone().applyQuaternion(q).add(shift)),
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
