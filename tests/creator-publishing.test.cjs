// Model and preview parity tests; no network, real accounts or media uploads.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
function harness(){
  const values=new Map();
  const storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
  const ctx=vm.createContext({window:{KIT:{},localStorage:storage}});
  for(const file of ["data.js","examples.js","tool-catalog.js","tool-page-view.js","creator-model.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});
  return {M:ctx.window.AutoHDRCreator,V:ctx.window.AutoHDRToolView,kit:ctx.window.KIT,storage,values};
}
function authored(M,type){
  const draft=M.newDraft(type);
  draft.name="Morning light";
  draft.description="Transform a property photo into a warm, polished image.";
  draft.slots[0].name="Exterior photo";
  draft.slots[0].description="A clear wide view with natural light.";
  return draft;
}
test("tool description and every input name/description are required, including whitespace",()=>{
  const {M,kit,storage,values}=harness();
  const draft=M.newDraft();
  draft.name="    ";draft.description="\n ";
  draft.slots.push(M.newSlot("video","Footage","  "));
  const errors=M.check(draft,kit);
  for(const key of ["name","description","slot-0-name","slot-0-description","slot-1-description"])assert.ok(errors[key],key);
  assert.equal(M.publish(storage,draft,kit,true).ok,false);
  assert.equal(values.size,0);
});
test("trusted examples remain matched, with all four categories and ordered five-shot timeline",()=>{
  const {M,kit}=harness();
  for(const type of ["photo-models","photo-presets","video-presets","video-templates"]){
    const sets=M.exampleSets(kit,type);
    assert.ok(sets.length,type);
    for(const example of sets){
      const draft=M.useExample(authored(M,type),example);
      const view=M.toView(draft,kit,true);
      assert.equal(view.featured.id,example.id);
      assert.equal(view.featured.output.src,example.asset.output.src);
      assert.ok(draft.slots.every(s=>s.name&&s.description),example.id);
      assert.ok(view.slots.every((slot,i)=>slot.example.src===example.asset.inputs[i].src));
    }
  }
  const example=M.exampleSets(kit,"video-presets").find(e=>e.toolId==="five-shot-sunlit-architecture-montage");
  assert.ok(example);const draft=M.useExample(authored(M,"video-presets"),example);
  assert.equal(draft.slots.length,5);
  assert.deepEqual(Array.from(M.toView(draft,kit).featured.output.timeline,c=>c.inputIndex),[0,1,2,3,4]);
  const changed=M.changeStructure(draft,[...draft.slots].reverse());
  assert.equal(changed.exampleId,"");assert.equal(changed.slots[0].id,draft.slots[4].id);
  assert.equal(M.toView(changed,kit).featured.output,null);
});
test("save, restore, opt-in publish, update and resolve use the identical tool page data",()=>{
  const {M,V,kit,storage,values}=harness();
  const example=M.exampleSets(kit,"photo-presets")[0];
  const draft=M.useExample(authored(M,"photo-presets"),example);
  draft.creator="LWVader";draft.name="<New tool>";draft.slots[0].description="Camera level < 1 meter.";
  draft.userFile="data:image/png;base64,secret";draft.latitude=12;draft.slots[0].location="private";
  M.saveDraft(storage,draft);
  const restored=M.readDraft(storage);
  assert.equal(restored.description,draft.description);assert.equal(restored.slots[0].description,draft.slots[0].description);
  assert.equal(M.publish(storage,restored,kit,false).ok,false);assert.equal(M.listPublished(storage,kit).length,0);
  const result=M.publish(storage,restored,kit,true);
  assert.ok(result.ok);assert.match(result.record.id,/^local-/);
  const r={type:draft.type,id:result.record.id};
  const preview=M.toView(restored,kit,true),live=M.resolvePublished(kit,r);
  for(const prop of ["name","description","creator","output"])assert.equal(preview[prop],live[prop]);
  assert.deepEqual(preview.slots,live.slots);
  assert.equal(preview.featured,live.featured);
  assert.match(V.hero(live),/&lt;New tool&gt;/);
  assert.match(V.slotGuide(live.slots[0],0),/Camera level &lt; 1 meter/);
  const stored=Array.from(values.values()).join("");
  assert.ok(!stored.includes("data:image")&&!stored.includes("latitude")&&!stored.includes("private"));
  assert.equal(M.resolvePublished(kit,{type:"video-templates",id:r.id}),null);
  const update={...result.record,name:"Updated tool"};
  assert.ok(M.publish(storage,update,kit,true).ok);
  assert.equal(M.listPublished(storage,kit).length,1);
  assert.equal(M.resolvePublished(kit,r).name,"Updated tool");
});
test("example-free publishing is explicit; foreign examples and storage failure are rejected",()=>{
  const {M,V,kit,storage}=harness();
  const draft=authored(M,"photo-presets");
  const record=M.publish(storage,draft,kit,true).record;
  const resolved=M.resolvePublished(kit,{type:draft.type,id:record.id});
  assert.equal(resolved.featured.output,null);
  assert.match(V.hero(resolved),/Upload your own files to run a local preview/);
  const invalid={...draft,exampleId:"https://untrusted.test/example"};
  assert.ok(M.check(invalid,kit).example);
  assert.equal(M.publish(storage,invalid,kit,true).ok,false);
  assert.throws(()=>M.publish({getItem(){return null;},setItem(){throw Error("storage failure");}},draft,kit,true),/storage failure/);
});
test("static routes load the shared preview/model before the studio and tool; marketplace loads the React creator entry",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../start.js"),"utf8");
  function filesFor(hash){
    const files=[];
    const template={content:{},remove(){}};
    const location={hash,search:"",href:"https://example.test/index.html"+hash};
    const document={getElementById:()=>template,body:{append(){}},head:{append(el){files.push(el.src||el.href);}},createElement:()=>({})};
    vm.runInNewContext(source,{location,document,window:{addEventListener(){}},URL,history:{replaceState(){}}});
    return files;
  }
  const studio=filesFor("#/create-tool?type=photo-presets");
  assert.ok(studio.includes("creator.css"));
  assert.deepEqual(studio.slice(-4),["tool-page-view.js","creator-model.js","local-processing.js","creator.js"]);
  assert.deepEqual(filesFor("#/photo-presets/local-test").slice(-7),["tool-page-view.js","creator-model.js","local-processing.js","feed-fixtures.js","tool-page-model.js","growth-model.js","app.js"]);
  assert.ok(filesFor("#/video-presets").includes("editor.js"));
  assert.ok(!filesFor("#/video-presets").includes("creator-entry.js"));
  assert.match(fs.readFileSync(path.join(__dirname,"../src/shared/models/components/CatalogBrowser.jsx"),"utf8"), /#\/create-tool\?type=/);
  assert.ok(filesFor("#/feed/shoot").includes("feed-page.js"));
  assert.ok(filesFor("#/feed/examples").includes("community.js"));
});

test("creator prompt survives cleaning, draft and publish and is escaped on the finished page",()=>{
  const {M,V,kit,storage}=harness();const draft=authored(M,"photo-presets");draft.prompt="Smoke & ember <creative>.";
  M.saveDraft(storage,draft);assert.equal(M.readDraft(storage).prompt,draft.prompt);
  const result=M.publish(storage,draft,kit,true);assert.ok(result.ok);const view=M.resolvePublished(kit,{type:draft.type,id:result.record.id});
  assert.equal(view.generationPrompt,draft.prompt);assert.match(V.hero(view),/Smoke &amp; ember &lt;creative&gt;/);
  assert.equal(M.clean({...draft,prompt:"x".repeat(2500)}).prompt.length,2000);
});
