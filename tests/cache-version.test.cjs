const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const loader = fs.readFileSync(path.join(root, "start.js"), "utf8");
const version = html.match(/start\.js\?v=([0-9a-f]{16})/)?.[1];
function resourcesFor(hash, release = version, search = "") {
  const files = [];
  const location = { hash, search, href: "https://example.test/index.html" + search + hash };
  const template = { content: {}, remove() {} };
  const document = {
    currentScript: { src: "https://example.test/start.js" + (release ? "?v=" + release : "") },
    getElementById: () => template, body: { append() {} },
    head: { append(el) { files.push(el.src || el.href); } }, createElement: () => ({})
  };
  vm.runInNewContext(loader, { location, document, window: { addEventListener() {} }, URL, history: { replaceState(_, __, url) { const next = new URL(url, location.href); Object.assign(location, { href: next.href, hash: next.hash, search: next.search }); } } });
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
  for (const route of ["#/photo-presets", "#/photo-presets/preset-smoke-ember", "#/photo-presets/preset-smoke-ember/outputs", "#/feed/shoot", "#/create-tool?type=photo-presets", "#/feed/examples", "#/designer-info"]) {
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

test("explicit Video Presets LCP preload uses the same optimized arrival poster as its catalog card",()=>{
  const thumbs=JSON.parse(fs.readFileSync(path.join(root,"src/card-thumbs.json"),"utf8"));
  const preload=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const links=[];
  vm.runInNewContext(preload,{location:{hash:"#/video-presets"},URLSearchParams,document:{createElement:()=>({}),head:{append(el){links.push(el);}}}});
  const image=links.find(el=>el.as==="image");
  assert.equal(image.href,thumbs.after["./assets/presets/arrival-poster.jpg"]);
  assert.equal(image.fetchPriority,"high");
  assert.equal(image.rel,"preload");
});

test("fingerprinted branding assets preserve original files and use much smaller public renditions",async()=>{
  const crypto=require("node:crypto");
  const chrome=fs.readFileSync(path.join(root,"src/chrome.jsx"),"utf8");
  const integration=fs.readFileSync(path.join(root,"src/shared/models/config/catalog-intro.js"),"utf8");
  const feed=fs.readFileSync(path.join(root,"feed-page.js"),"utf8");
  const logo=chrome.match(/brand\/autohdr-[0-9a-f]{16}\.webp/)[0];
  const icon=integration.match(/chrome\/final-cut-pro-[0-9a-f]{16}\.webp/)[0];
  const favicon=html.match(/brand\/favicon-[0-9a-f]{16}\.png/)[0];
  for(const [original,optimized] of [["brand/autohdr.svg",logo],["chrome/final-cut-pro.png",icon],["brand/autohdr.svg",favicon]]){
    const bytes=fs.readFileSync(path.join(root,optimized));
    assert.equal(crypto.createHash("sha256").update(bytes).digest("hex").slice(0,16),optimized.match(/-([0-9a-f]{16})\./)[1]);
    assert.ok(bytes.length<fs.statSync(path.join(root,original)).size*.1,optimized);
  }
  assert.ok(feed.includes(logo));assert.ok(html.includes(logo));assert.ok(html.includes(favicon));
  const listeners={};
  const self={registration:{scope:"https://example.test/project/"},addEventListener:(type,cb)=>{listeners[type]=cb;}};
  vm.runInNewContext(fs.readFileSync(path.join(root,"cache-worker.js"),"utf8"),{URL,self,caches:{open:async()=>({match:async()=>({ok:true})})}});
  async function handled(file,destination="image"){
    let result;
    listeners.fetch({request:{method:"GET",url:new URL(file,self.registration.scope).href,headers:{has:()=>false},destination},respondWith(p){result=p;}});
    if(result)await result;
    return Boolean(result);
  }
  for(const file of [logo,icon,favicon])assert.equal(await handled(file),true);
  for(const file of ["brand/autohdr.svg","chrome/final-cut-pro.png","private-user-photo.webp","https://other.test/"+logo,"index.html"])assert.equal(await handled(file),false);
});

test("Designer info is an isolated route with matching public navigation and intact handoff assets", () => {
  assert.deepEqual(resourcesFor("#/designer-info"),
    ["styles.css", "tool-page.css", "designer-info.css", "designer-info.js"].map(file => file + "?v=" + version));
  for (const file of ["index.html", "src/chrome.jsx", "feed-page.js"]) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    assert.ok(source.includes("./index.html#/designer-info"), file);
    assert.ok(source.includes("Designer info"), file);
  }
  const source = fs.readFileSync(path.join(root, "designer-info.js"), "utf8");
  assert.match(source, /preload="none"/);
  assert.match(source, /score: 97/);
  assert.match(source, /score: 83/);
  assert.match(source, /not live GitHub Pages measurements/);
  const video = fs.readFileSync(path.join(root, "assets/designer/autohdr-stakeholder-demo.mp4"));
  assert.equal(video.toString("ascii", 4, 8), "ftyp");
  assert.ok(video.indexOf("moov") < video.indexOf("mdat"), "fast-start MP4");
  assert.equal(fs.readFileSync(path.join(root, "assets/designer/designer-resume.pdf")).toString("ascii", 0, 5), "%PDF-");
  assert.equal(fs.readFileSync(path.join(root, "assets/designer/walkthrough-poster.webp")).toString("ascii", 8, 12), "WEBP");
  assert.ok(!resourcesFor("#/video-presets").some(file => file.includes("designer-info")));
});

test("root and tracking-only root load Designer info, preserving explicit deep links and route-specific preloads", () => {
  const expected = resourcesFor("#/designer-info");
  assert.deepEqual(resourcesFor(""), expected);
  assert.deepEqual(resourcesFor("", version, "?utm_source=chatgpt.com"), expected);
  assert.deepEqual(resourcesFor("#/", version, "?utm_source=chatgpt.com"), expected);
  assert.deepEqual(resourcesFor("#/designer-info", version, "?utm_source=chatgpt.com"), expected);
  assert.deepEqual(resourcesFor("#/video-presets", version, "?utm_source=chatgpt.com"), resourcesFor("#/video-presets"));
  assert.ok(resourcesFor("#/feed/shoot", version, "?utm_source=chatgpt.com").includes("feed-page.js?v="+version));
  const preload = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const links=[];
  vm.runInNewContext(preload,{location:{hash:""},URLSearchParams,document:{createElement:()=>({}),head:{append(el){links.push(el);}}}});
  assert.ok(links.some(el=>el.href==="designer-info.js?v="+version));
  assert.ok(links.some(el=>el.href==="./assets/designer/walkthrough-poster.webp"&&el.fetchPriority==="high"));
  assert.ok(!links.some(el=>el.href.startsWith("editor")));
  assert.ok(!links.some(el=>el.href.endsWith(".mp4")));
});
