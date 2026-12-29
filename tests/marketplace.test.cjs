const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const esbuild = require("esbuild");
const root = path.join(__dirname,"..");
const catalog = require("../src/catalog.json");
const display = require("../src/display.json");
const demo = require("../src/demo-comparisons.json");
const compiled = esbuild.buildSync({entryPoints:[path.join(root,"src/shared/models/components/catalog-results.js")],bundle:true,platform:"node",format:"cjs",write:false,alias:{"@":path.join(root,"src")}}).outputFiles[0].text;
const context = {module:{exports:{}},exports:{},window:{KIT:{catalog,display}},console};
context.exports=context.module.exports;
vm.runInNewContext(compiled, context);
const {filterCatalogAssets, creatorName} = context.module.exports;
const list=(kind="models",category="all",sort="featured",q="")=>Array.from(filterCatalogAssets(catalog,kind,category,sort,q));
test("featured puts named independent creators first, with unknown credit honest",()=>{
  const models=list();
  assert.equal(models.length,25);
  assert.equal(models.slice(0,11).every(asset=>asset.creator!=="AutoHDR"&&creatorName(asset.creator)!=="Creator not listed"),true);
  assert.equal(models.at(-1).id,"model-editorial");
  assert.equal(creatorName("???"),"Creator not listed");
  assert.equal(list("models","AutoHDR models").length,13);
  assert.equal(list("models","Creator models").length,12);
});
test("search uses title, creator, style; price sorts low and high with unknowns last",()=>{
  assert.deepEqual(list("models","all","featured","tony honest").map(x=>x.id),["model-pure"]);
  assert.deepEqual(list("models","all","featured","organic tones").map(x=>x.id),["model-true"]);
  const asc=list("models","all","price-asc").map(x=>x.credits);
  const desc=list("models","all","price-desc").map(x=>x.credits);
  assert.deepEqual(asc,[...asc].sort((a,b)=>a-b));assert.deepEqual(desc,[...desc].sort((a,b)=>b-a));
  assert.equal(list("models","all","featured","no-match-2345").length,0);
  for(const kind of ["models","photo","video","templates"])assert.equal(list(kind).length,catalog.filter(x=>x.kind===kind).length);
});
test("generated comparisons and bracket guides are local, separate from original fixtures",()=>{
  for(const [id,pair] of Object.entries(demo.pairs)) {
    const catalogItem=catalog.find(x=>x.id===id);
    assert.ok(catalogItem && !catalogItem.before);
    assert.notEqual(pair.before,pair.after);
    for(const image of [pair.before,pair.after])assert.ok(fs.statSync(path.resolve(root,image)).size>1000);
  }
  assert.equal(demo.brackets.length,4);
  for(const frame of demo.brackets)assert.ok(fs.existsSync(path.resolve(root,frame.src)));
  const ctx=vm.createContext({window:{KIT:{}},URLSearchParams,console});
  for(const file of ["data.js","examples.js","tool-catalog.js","tool-page-view.js","tool-page-model.js"])vm.runInContext(fs.readFileSync(path.join(root,file),"utf8"),ctx);
  const resolve=ctx.window.AutoHDRToolModel.createResolver(ctx.window.KIT);
  for(const id of Object.keys(demo.pairs)) {
    const model=resolve({type:"photo-models",id,variant:0});
    assert.equal(model.featured.illustrative,true);
    assert.equal(model.featured.inputs[0].src,demo.pairs[id].before);
    assert.ok(model.curated.some(row=>row.asset.id.startsWith("showcase-")));
    const hero=ctx.window.AutoHDRToolView.hero(model);
    assert.match(hero,/not output from this model/);
    const input=ctx.window.AutoHDRToolView.slotGuide(model.slots[0],0);
    assert.match(input,/Dark · −2 EV/);assert.match(input,/Middle · 0 EV/);assert.match(input,/Bright · \+2 EV/);assert.match(input,/JPEG alternative/);
  }
  assert.equal(resolve({type:"photo-models",id:"model-editorial",variant:0}).creator,"Creator not listed");
});
