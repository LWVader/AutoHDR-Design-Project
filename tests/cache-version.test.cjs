const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const loader = fs.readFileSync(path.join(root, "start.js"), "utf8");
const version = html.match(/start\.js\?v=([0-9a-f]{16})/)?.[1];
function resourcesFor(hash, release = version) {
  const files = [];
  const location = { hash, search: "", href: "https://example.test/index.html" + hash };
  const template = { content: {}, remove() {} };
  const document = {
    currentScript: { src: "https://example.test/start.js" + (release ? "?v=" + release : "") },
    getElementById: () => template, body: { append() {} },
    head: { append(el) { files.push(el.src || el.href); } }, createElement: () => ({})
  };
  vm.runInNewContext(loader, { location, document, window: { addEventListener() {} }, URL, history: { replaceState() {} } });
  return files;
}
test("bootstrap, marketplace, tool and feed resources use one deployment cache version", () => {
  assert.match(version || "", /^[0-9a-f]{16}$/);
  assert.ok(html.includes("demo-hint.js?v=" + version));
  assert.ok(html.includes("<style>"+fs.readFileSync(path.join(root,"demo-hint.css"),"utf8")));
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);assert.ok(html.includes("sha256-"+require("node:crypto").createHash("sha256").update(script).digest("base64")));
  assert.ok(script.includes("editor.js?v="+version));
  const suffix = "?v=" + version;
  for (const route of ["#/photo-presets", "#/photo-presets/preset-smoke-ember", "#/photo-presets/preset-smoke-ember/outputs", "#/feed/shoot", "#/create-tool?type=photo-presets", "#/feed/examples"]) {
    const files = resourcesFor(route);
    assert.ok(files.length > 0);
    assert.ok(files.every(file => file.endsWith(suffix)), route);
    for (const file of files) assert.ok(fs.existsSync(path.join(root, file.split("?")[0])), file);
  }
  assert.ok(resourcesFor("#/photo-presets").includes("editor.js" + suffix));
  assert.ok(resourcesFor("#/photo-presets/preset-smoke-ember").includes("tool-catalog.js" + suffix));
  assert.ok(resourcesFor("#/photo-presets/preset-smoke-ember").includes("app.js" + suffix));
  assert.ok(resourcesFor("#/photo-presets/preset-smoke-ember").includes("local-processing.js" + suffix));
  assert.notDeepEqual(resourcesFor("#/photo-presets", "0000000000000000"), resourcesFor("#/photo-presets"));
  assert.ok(resourcesFor("#/photo-presets", "").includes("editor.js"), "unversioned legacy/offline launch still works");
});
