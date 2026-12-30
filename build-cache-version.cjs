// GitHub Pages can cache each static asset independently. Stamp the HTML with
// a deterministic token for the complete runtime so a newly loaded marketplace
// cannot accidentally open an older tool catalog from the browser cache.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = __dirname;
const assets = [
  "start.js", "demo-hint.js", "demo-hint.css",
  "editor.js", "editor.css", "editor-base.css", "community.js", "community.css",
  "styles.css", "data.js", "examples.js", "tool-catalog.js", "tool-page-view.js",
  "creator-model.js", "tool-page-model.js", "feed-fixtures.js", "feed-model.js",
  "growth-model.js", "share-card.js", "feed-page.js", "app.js", "creator.js",
  "tool-page.css", "creator.css", "feed-page.css", "growth.css"
].sort();
const hash = createHash("sha256");
for (const file of assets) {
  hash.update(file + "\0");
  hash.update(fs.readFileSync(path.join(root, file)));
  hash.update("\0");
}
const version = hash.digest("hex").slice(0, 16);
const htmlPath = path.join(root, "index.html");
const original = fs.readFileSync(htmlPath, "utf8");
const updated = original.replace(/(src|href)="(start\.js|demo-hint\.js|demo-hint\.css)(?:\?v=[0-9a-f]+)?"/g,
  (_, attribute, file) => attribute + '="' + file + '?v=' + version + '"');
if (updated === original && !original.includes("start.js?v=" + version)) throw Error("Could not version bootstrap assets");
if (updated !== original) fs.writeFileSync(htmlPath, updated);
console.log("Static asset release:", version);
