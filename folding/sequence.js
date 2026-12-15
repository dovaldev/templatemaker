import { V } from "./math.js";
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
// Fold loose pieces on separate levels, then register them along the assembly
// axis. A sleeve must reach its final orientation before its drawer slides in.
export function register(groups, k, t, stock, wrap) {
  if (t <= 0 || t >= 1 || groups.length < 2) return;
  const levels = groups
    .map((fs, i) => {
      let low = Infinity,
        high = -Infinity;
      for (const f of fs)
        for (const p of f.points) {
          low = Math.min(low, p.z);
          high = Math.max(high, p.z);
        }
      const priority = {
        soma: [2, 0, 6, 3, 5, 4, 1],
        gema: [1, 0],
        marco: [1, 0],
        inserto: [1, 0],
        paneles: [0, 5, 1, 2, 3, 4],
        maleta: [1, 2, 0, 3, 4],
        mochila: [1, 0, 2, 3],
        cuaderno: [0, 1, 2, 3, 4, 5],
      }[k];
      return {
        low,
        high,
        fs,
        rank:
          k === "estrella3d"
            ? -i
            : k === "oblicuo"
              ? [0, 5, 1, 2, 3, 4][i]
              : wrap
                ? [0, 1, 3, 2][i]
                : (priority?.[i] ?? i),
      };
    })
    .sort((a, b) => a.rank - b.rank);
  let z = 0;
  const factor = 1 - ramp(t, 0.72, k === "esfera" ? 0.86 : 1);
  for (const l of levels) {
    l.shift = z - l.low;
    z += l.high - l.low + Math.max(3, stock + 1) * ramp(t, 0, 0.1);
  }
  const center = levels.reduce((s, l) => s + l.shift, 0) / levels.length;
  for (const l of levels) {
    const delta = V(0, 0, (l.shift - center) * factor);
    if (k === "esfera") {
      const a = (2 * Math.PI * l.rank) / groups.length;
      const spread =
        (l.high - l.low) * ramp(t, 0.56, 0.72) * (1 - ramp(t, 0.86, 1));
      delta.x = Math.sin(a) * spread;
      delta.y = -Math.cos(a) * spread;
    }
    if (k === "oblicuo" && t > 0.6) {
      const edge = groups[2][0].points[3].clone().sub(groups[2][0].points[0]);
      if (Math.abs(edge.z) > 1e-6)
        delta.lerp(edge.multiplyScalar(delta.z / edge.z), ramp(t, 0.6, 0.72));
    }
    for (const f of l.fs)
      for (const p of [...f.points, ...f.holes.flat()]) p.add(delta);
  }
}
export function hingeTime(k, j, t) {
  let phase;
  switch (k) {
    // Start adjacent hinges at slightly different rates to clear flat corners.
    case "soma":
      return t + Math.min(t, Math.max(0, 0.2 - t)) * (j % 5) * 0.04;
    case "funda":
    case "farol":
    case "trapecio":
    case "mesa": {
      const tab = k === "mesa" ? 3 : k === "trapecio" ? 6 : 4;
      return j === tab ? ramp(t, 0.7, 1) : ramp(t, 0, 0.7);
    }
    case "piramide":
    case "explosiva":
      return ramp(t, j % 2 ? 0 : 0.55, j % 2 ? 0.55 : 1);
    case "hexagono":
      if (j === 6) return ramp(t, 0.55, 0.72);
      return ramp(t, j < 7 ? 0 : 0.55, j < 7 ? 0.55 : 1);
    case "prisma":
      if (j === 3) return ramp(t, 0.55, 0.72);
      return ramp(t, j < 4 ? 0 : 0.55, j < 4 ? 0.55 : 1);
    case "piramideRect":
      return ramp(t, j === 5 ? 0.65 : 0, j === 5 ? 1 : 0.65);
    case "casita":
      if (j >= 7) return ramp(t, 0, 0.32);
      if (j === 3) return ramp(t, 0.55, 0.78);
      if (j === 6) return ramp(t, 0.78, 1);
      return ramp(t, 0.28, 0.55);
    case "sobre":
      phase = [0, 0, 2, 0, 1][j];
      break;
    case "caja":
    case "tarjetas":
      if (j === 12) return ramp(t, 1 / 3, 0.6);
      phase = [0, 2, 2, 0, 1, 1, 0, 2, 2, 0, 1, 1, 0][j];
      break;
    case "petalos":
      phase = [0, 0, 1, 0, 2, 0, 1, 0, 2][j];
      break;
    case "correo":
      phase = [0, 0, 2, 2, 0, 1, 0, 0, 0, 0][j];
      break;
    case "baja":
      phase = [0, 0, 2, 2, 0, 0, 0, 0, 2, 0, 0, 0, 2][j];
      break;
    case "marco":
      phase = [0, 0, 1, 0, 2, 0, 1, 0, 2][j];
      break;
    case "caramelo":
      phase = j % 5 === 0 ? 0 : [2, 4].includes(j % 5) ? 1 : 2;
      break;
    default:
      return t;
  }
  return ramp(t, phase / 3, (phase + 1) / 3);
}
