// Dependency-free checks for the offline tool model and workflow.
// These do not substitute for touch, layout, playback or assistive-technology testing.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.join(__dirname,"..");
const read = name=>fs.readFileSync(path.join(root,name),"utf8");
function harness() {
  const nodes=new Map();
  const createNode=()=>({
    innerHTML:"", checked:false, style:{}, dataset:{},
    addEventListener(){}, removeEventListener(){}, setAttribute(){}, focus(){}, scrollIntoView(){},
    querySelector(){return null;},querySelectorAll(){return [];}
  });
  const get=id=>{if(!nodes.has(id))nodes.set(id,createNode());return nodes.get(id);};
  const app=get("app");
  app.querySelector=selector=>selector===".p1-showcase"?createNode():null;
  const location={hash:"#/video-presets/clip-five-shot-sunlit-architecture-montage",search:"",href:"https://example.test/index.html"};
  const storage=new Map();
  const context=vm.createContext({
    window:{KIT:{},addEventListener(){},scrollTo(){}},
    document:{getElementById:get,querySelector:get,querySelectorAll:()=>[],addEventListener(){},body:{classList:{toggle(){}}},createElement(){
      const el=createNode();Object.defineProperty(el,"src",{set(){setTimeout(()=>{el.onload?.();el.onloadedmetadata?.();},0);}});return el;
    }},
    location,URL,URLSearchParams, setTimeout,clearTimeout,requestAnimationFrame:fn=>fn(),
    matchMedia:()=>({matches:true,addEventListener(){}}), localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
    navigator:{},console
  });
  context.window.localStorage=context.localStorage;
  for(const f of ["data.js","examples.js","tool-catalog.js","tool-page-view.js","creator-model.js","feed-fixtures.js","tool-page-model.js","feed-model.js","growth-model.js"])vm.runInContext(read(f),context,{filename:f});
  // Evaluate the actual production implementation with a small DOM double.
  const instrumented=read("app.js").replace(/\n  render\(\);\n\}\)\(\);\s*$/,
    '\n  globalThis.testAPI={route,resolve,render,review,samples,generate,validateFile,confirmPublish,share, get state(){return state}, get current(){return current}};\n})();');
  vm.runInContext(instrumented,context,{filename:"app.js"});
  return {api:context.testAPI,kit:context.window.KIT,creator:context.window.AutoHDRCreator,feed:context.window.AutoHDRFeed,growth:context.window.AutoHDRGrowth,localStorage:context.localStorage,location,app,get,storage};
}
const types={models:"photo-models",photo:"photo-presets",video:"video-presets",templates:"video-templates"};
test("all marketplace catalog routes and variants resolve with a labeled input and output",()=>{
  const {kit,api,location}=harness();
  let variants=0;
  for(const item of kit.detailCatalog){
    for(let variant=0;variant<Math.max(1,item.variants.length);variant++){
      location.hash="#/"+types[item.kind]+"/"+item.id+"?variant="+variant;
      const result=api.resolve(api.route());
      assert.ok(result,item.id);
      assert.ok(result.name&&result.description&&result.output,item.id);
      assert.ok(result.slots.length && result.slots.every(slot=>slot.name&&slot.description),item.id);
      assert.ok(result.featured?.output?.src,item.id);
      variants++;
    }
  }
  assert.ok(variants>70);
  console.log("Catalog variants checked:",variants);
});
test("sample/stock feed routes resolve to their matching tool; exact example is honored",()=>{
  const {kit,api,location}=harness();
  const samples=kit.tools.filter(t=>!t.comparison);
  for(const tool of samples){
    location.hash="#/"+tool.type+"/"+tool.id;
    location.search="?sample=1";
    const result=api.resolve(api.route());
    assert.equal(result.sampleId,tool.id);
    assert.ok(result.slots.length);
    assert.ok(result.featured?.output?.src);
  }
  const stock=JSON.parse(read("src/feed/samples.json"));
  for(const post of stock)for(const item of post.media){
    const url=new URL(item.href,"https://example.test/index.html");
    location.hash=url.hash;location.search=url.search;
    const result=api.resolve(api.route());
    assert.ok(result,item.href);
  }
  location.hash="#/video-presets/five-shot-sunlit-architecture-montage";
  location.search="?sample=1&example=creator-five-shot-sunlit-architecture-montage";
  const result=api.resolve(api.route());
  assert.equal(result.featured.id,"creator-five-shot-sunlit-architecture-montage");
  assert.equal(result.slots.length,5);
  assert.match(result.slots[2].guidance,/different angle/);
  assert.deepEqual(Array.from(result.featured.output.timeline,c=>c.inputIndex),[0,1,2,3,4]);
  assert.ok(result.featured.inputs.every((input,i)=>result.slots[i].example.src===input.src));
  console.log("Sample routes checked:",samples.length,"stock posts:",stock.length);
});
test("workflow blocks missing and wrong input, accepts matched samples and requires explicit rights",async()=>{
  const {api,app,get,storage}=harness();
  api.render();
  assert.match(app.innerHTML,/Five Shot Sunlit Architecture Montage/);
  assert.match(app.innerHTML,/Upload inputs/);
  api.review();
  assert.equal(api.state.stage,"upload");
  assert.equal(api.state.errors.filter(Boolean).length,5);
  await assert.rejects(api.validateFile({name:"wrong.txt",type:"text/plain",size:10},api.current.slots[0]),/Choose a JPEG/);
  await assert.rejects(api.validateFile({name:"empty.jpg",type:"image/jpeg",size:0},api.current.slots[0]),/empty/);
  api.samples();assert.equal(api.state.files.filter(x=>x.length).length,5);
  api.review();assert.equal(api.state.stage,"review");
  api.generate();assert.equal(api.state.stage,"review");
  get("p1-confirm").checked=true;api.generate();assert.equal(api.state.stage,"loading");
  await new Promise(res=>setTimeout(res,300));
  assert.equal(api.state.stage,"result");
  api.confirmPublish();assert.equal(storage.size,0);
  get("p1-rights").checked=true;api.confirmPublish();
  const saved=JSON.parse(storage.get("autohdr-demo-publications-v1"));
  assert.equal(saved.length,1);assert.equal(saved[0].rightsConfirmed,true);
  assert.ok(!("inputs" in saved[0])&&!JSON.stringify(saved).includes("location"));
});
test("community examples stay on the exact tool and include catalog-only stock samples",()=>{
  const {api,location}=harness();
  location.hash="#/photo-models/model-aura";
  const result=api.resolve(api.route());
  assert.ok(result.related.length>0);
  assert.ok(result.related.every(row=>row.toolId==="model-aura"));
  location.hash="#/video-presets/clip-five-shot-sunlit-architecture-montage";
  const five=api.resolve(api.route());
  assert.ok(five.related.every(row=>row.asset.toolId==="five-shot-sunlit-architecture-montage"));
});
test("creator-published local route supports the existing upload/review/result flow",async()=>{
  const {api,kit,creator,localStorage,location,app,get}=harness();
  const example=creator.exampleSets(kit,"video-presets").find(x=>x.toolId==="five-shot-sunlit-architecture-montage");
  const draft=creator.useExample(creator.newDraft("video-presets"),example);
  draft.name="Architecture creator test";draft.description="Turn five matching photos into a walkthrough.";
  const {record}=creator.publish(localStorage,draft,kit,true);
  location.hash="#/video-presets/"+record.id;
  api.render();
  assert.match(app.innerHTML,/Architecture creator test/);
  assert.match(app.innerHTML,/Edit local tool/);
  assert.equal(api.current.slots.length,5);
  api.samples();api.review();get("p1-confirm").checked=true;api.generate();
  await new Promise(res=>setTimeout(res,300));
  assert.equal(api.state.stage,"result");
  assert.equal(api.current.featured.output.src,example.asset.output.src);
});
test("feed Recreate to five-shot input review, result, local publication and challenge entry",async()=>{
  const {api,kit,feed,localStorage,location,app,get}=harness();
  const old=feed.build(kit,localStorage),post=old.posts.find(p=>p.id==="featured-five-shot");
  const url=new URL(post.media[0].href,"https://example.test/index.html");
  url.searchParams.set("challenge","architecture-in-motion");
  location.search=url.search;location.hash=url.hash;
  api.render();
  assert.match(app.innerHTML,/Five Shot Sunlit Architecture Montage/);
  assert.equal(api.current.featured.id,"creator-five-shot-sunlit-architecture-montage");
  assert.equal(api.current.slots.length,5);
  api.samples();api.review();get("p1-confirm").checked=true;api.generate();
  await new Promise(res=>setTimeout(res,300));
  assert.equal(api.state.stage,"result");
  api.confirmPublish();assert.equal(feed.build(kit,localStorage).posts.filter(p=>p.local).length,0);
  get("p1-rights").checked=true;api.confirmPublish();
  const now=feed.build(kit,localStorage);
  const local=feed.filter(now.posts,"shoot",{},true);
  assert.equal(local.length,1);
  assert.equal(local[0].challengeId,"architecture-in-motion");
  assert.equal(local[0].media[0].output.src,post.media[0].output.src);
  assert.ok(!feed.vote(localStorage,local[0],local[0].media[0],5).ok);
  assert.deepEqual(feed.rankings(old.posts,"shoot","all","all",old.sampleClock),feed.rankings(now.posts,"shoot","all","all",now.sampleClock));
});

test("invite to Recreate to generated result to opt-in publish and exact share link",async()=>{
  const {api,kit,feed,growth:G,localStorage,location,app,get}=harness(),{posts}=feed.build(kit,localStorage);
  const p=posts.find(p=>p.id==="featured-five-shot"),subject=G.subjectFor(kit,posts,p,p.media[0]).subject;
  const work=G.resolveWork(kit,posts,subject),code="ah-1234567890abcdef12345678";
  assert.equal(G.capture(localStorage,code,work).status,"accepted");
  const link=new URL(G.referralToolLink(location.href,work,code));
  location.search=link.search;location.hash=link.hash;location.href=link.href;
  api.render();assert.equal(G.summary(localStorage).counts.recreated,1);
  api.samples();api.review();get("p1-confirm").checked=true;api.generate();
  await new Promise(res=>setTimeout(res,300));
  assert.equal(api.state.stage,"result");assert.equal(G.summary(localStorage).counts.generated,1);
  assert.match(get("tool-upload").innerHTML,/Share result/);api.share();
  assert.equal(location.href,link.href);assert.match(get("p1-publish").innerHTML,/right to share/);
  api.confirmPublish();assert.equal(G.summary(localStorage).counts.published,0);
  assert.equal(location.href,link.href);
  get("p1-rights").checked=true;api.confirmPublish();
  assert.equal(G.summary(localStorage).counts.published,1);
  assert.equal(feed.build(kit,localStorage).posts.filter(p=>p.local).length,1);
  const q=new URLSearchParams(new URL(location.href).hash.split("?")[1]);
  assert.equal(q.get("compose"),"1");assert.equal(q.has("ref"),false);
  const shared=G.resolveWork(kit,posts,G.parseSubject(q));
  assert.equal(shared.item.output.src,work.item.output.src);assert.equal(shared.post.creator,"Guest demo creator");
  assert.ok(G.join(localStorage,code).ok);assert.equal(G.summary(localStorage).counts.joined,1);
});

test("Smoke & Ember retains the exact photo pair and configured prompt, with explicit demo generation and opt-in sharing",async()=>{
  const {api,kit,creator,feed,localStorage,location,app,get}=harness();
  const preset=kit.detailCatalog.find(a=>a.id==="preset-smoke-ember");
  assert.ok(preset);
  assert.match(preset.generationPrompt,/strict reference/i);
  assert.match(preset.generationPrompt,/charcoal smoke/i);
  assert.match(preset.generationPrompt,/architectural geometry/i);
  assert.equal(preset.credits,null);
  const sample=creator.exampleSets(kit,"photo-presets").find(x=>x.toolId==="smoke-ember");
  assert.ok(sample && sample.asset.generatedExample);
  assert.equal(sample.asset.inputs[0].src,preset.before);
  assert.equal(sample.asset.output.src,preset.after);
  for(const src of [preset.before,preset.after]) assert.ok(fs.existsSync(path.resolve(root,src)));
  location.hash="#/photo-presets/preset-smoke-ember";
  api.render();
  assert.match(app.innerHTML,/Smoke &amp; Ember/);
  assert.match(app.innerHTML,/AI-generated example from the supplied photo/);
  assert.match(app.innerHTML,/Creative prompt/);
  assert.equal(api.current.featured.id,sample.asset.id);
  assert.equal(api.current.slots.length,1);
  assert.equal(api.current.slots[0].multiple,false);
  api.review();assert.equal(api.state.stage,"upload");
  await assert.rejects(api.validateFile({name:"wrong.mp4",type:"video/mp4",size:10},api.current.slots[0]),/Choose a JPEG/);
  api.samples(); api.review();get("p1-confirm").checked=true;api.generate();
  await new Promise(res=>setTimeout(res,300));
  assert.equal(api.state.stage,"result");
  assert.match(get("tool-upload").innerHTML,/not an AI edit of your upload/);
  assert.match(get("tool-upload").innerHTML,/preset-smoke-ember-output.webp/);
  api.confirmPublish();assert.equal(feed.build(kit,localStorage).posts.filter(p=>p.local).length,0);
  get("p1-rights").checked=true;api.confirmPublish();
  const local=feed.build(kit,localStorage).posts.filter(p=>p.local);
  assert.equal(local.length,1);
  assert.equal(local[0].media[0].output.src,preset.after);
});
