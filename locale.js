export const es =
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("lang") === "es";
export const tr = (spanish, english) => (es ? spanish : english);
export const units = { mm: 1, cm: 10, in: 25.4 };
export function display(mm, unit) {
  return +(mm / units[unit]).toFixed(6);
}
export function millimeters(n, unit) {
  return +(n * units[unit]).toFixed(8);
}
