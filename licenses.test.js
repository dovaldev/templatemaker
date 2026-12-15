import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
const html = read("public/creditos.html", "utf8");
const lock = JSON.parse(read("package-lock.json", "utf8"));
const files = {
  three: "LICENSE",
  earcut: "LICENSE",
  lucide: "LICENSE",
  "@fontsource-variable/manrope": "LICENSE",
  "@fontsource-variable/fraunces": "LICENSE",
  "@pdf-lib/standard-fonts": "LICENSE.md",
  "@pdf-lib/upng": "LICENSE",
  "pdf-lib": "LICENSE.md",
  tslib: "LICENSE.txt",
  pako: "LICENSE",
};
test("Inventario de producción y licencias íntegras", () => {
  const packages = Object.entries(lock.packages).filter(
    ([id, p]) => id && !p.dev,
  );
  assert.equal(packages.length, Object.keys(files).length);
  for (const [id, p] of packages) {
    const name = id.slice("node_modules/".length);
    assert.ok(files[name], name);
    const notice = name.split("/").at(-1) + ".txt";
    assert.ok(html.includes("licenses/" + notice));
    assert.ok(
      html
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .toLowerCase()
        .includes(name + " " + p.version),
      name,
    );
    assert.deepEqual(
      read(id + "/" + files[name]),
      read("public/licenses/" + notice),
    );
  }
  for (const [, file] of html.matchAll(/href="(licenses\/[^"]+)"/g))
    assert.ok(read("public/" + file).length > 300);
  assert.deepEqual(read("LICENSE"), read("public/licenses/MIT.txt"));
  assert.match(read("public/licenses/zlib.txt", "utf8"), /may not be removed/);
  assert.match(
    read("public/licenses/Apache-2.0.txt", "utf8"),
    /END OF TERMS AND CONDITIONS/,
  );
});
