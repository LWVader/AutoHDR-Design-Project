// GitHub Pages can cache each static asset independently. Stamp the HTML with
// a deterministic token for the complete runtime so a newly loaded marketplace
// cannot accidentally open an older tool catalog from the browser cache.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = __dirname;
const assets = [
  "start.js", "demo-hint.js", "demo-hint.css", "cache-worker.js",
  "editor.js", "editor.css", "editor-base.css", "community.js", "community.css",
  "styles.css", "data.js", "examples.js", "tool-catalog.js", "tool-page-view.js",
  "creator-model.js", "local-processing.js", "tool-page-model.js", "feed-fixtures.js", "feed-model.js",
  "growth-model.js", "share-card.js", "feed-page.js", "app.js", "creator.js",
  "tool-page.css", "creator.css", "feed-page.css", "growth.css", "designer-info.js", "designer-info.css"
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
const thumbs=JSON.parse(fs.readFileSync(path.join(root,"src/card-thumbs.json"),"utf8"));
const firstCards={
  "photo-models":"./assets/images/edit/luma-previews/luma-01-after.jpg",
  "photo-presets":"./assets/presets/preset-smoke-ember-output.webp",
  "video-presets":"./assets/presets/arrival-poster.jpg",
  "video-templates":"./assets/photos/film-sunrise-autumn.webp"
};
for(const key of Object.keys(firstCards))firstCards[key]=thumbs.after[firstCards[key]]||firstCards[key];
const preload=`(()=>{const [route,q]=location.hash.slice(2).split("?"),p=new URLSearchParams(q||"");
const tab=route||"designer-info",map=${JSON.stringify(firstCards)};
const link=(href,as)=>{const e=document.createElement("link");e.rel="preload";e.as=as;e.href=href;if(as==="image")e.fetchPriority="high";document.head.append(e);};
if(tab==="designer-info"){
for(const file of ["styles.css","tool-page.css","designer-info.css"])link(file+"?v=${version}","style");
link("designer-info.js?v=${version}","script");
link("./assets/designer/walkthrough-poster.webp","image");
return;
}
if(!Object.hasOwn(map,tab)&&tab!=="upload")return;
for(const file of ["editor-base.css","editor.css"])link(file+"?v=${version}","style");
link("editor.js?v=${version}","script");
if(map[tab]&&!p.get("q")&&(!p.get("category")||p.get("category")==="all")&&(!p.get("sort")||p.get("sort")==="featured"))link(map[tab],"image");
})();`;
const integrity=createHash("sha256").update(preload).digest("base64");
const boot='<style>'+fs.readFileSync(path.join(root,"demo-hint.css"),"utf8")+'</style>\n  <script>'+preload+'</script>';
let updated=original.replace(/(src|href)="(start\.js|demo-hint\.js)(?:\?v=[0-9a-f]+)?"/g,(_,a,f)=>a+'="'+f+'?v='+version+'"')
  .replace(/script-src 'self' file:(?: 'sha256-[^']+')?;/,"script-src 'self' file: 'sha256-"+integrity+"';")
  .replace(/<!-- boot-preloads:start -->[\s\S]*?<!-- boot-preloads:end -->/,"<!-- boot-preloads:start -->\n  "+boot+"\n  <!-- boot-preloads:end -->");
if(!updated.includes("start.js?v="+version)||!updated.includes(integrity)||!updated.includes(boot))throw Error("Could not version bootstrap assets");
if(updated!==original)fs.writeFileSync(htmlPath,updated);
console.log("Static asset release:",version);
