// Offline fixture/model integration checks. No real ratings, reports or publishing.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
function harness(){
  const saved=new Map();
  const storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
  const ctx=vm.createContext({window:{KIT:{},localStorage:storage},URLSearchParams});
  for(const f of ["data.js","examples.js","tool-catalog.js","tool-page-view.js","creator-model.js","tool-page-model.js","feed-fixtures.js","feed-model.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),ctx,{filename:f});
  const kit=ctx.window.KIT,M=ctx.window.AutoHDRFeed,resolve=ctx.window.AutoHDRToolModel.createResolver(kit);
  return {kit,M,resolve,storage,saved,creator:ctx.window.AutoHDRCreator};
}
function open(resolve,href){
  const u=new URL(href,"https://example.test/index.html"),[p,q]=u.hash.slice(2).split("?"),[type,id]=p.split("/");
  return resolve({type,id,variant:Number(new URLSearchParams(q).get("variant")||0)},u.search);
}
test("every feed placement opens the matching tool AND exact paired result, across all categories",()=>{
  const {M,kit,resolve,storage}=harness(),{posts}=M.build(kit,storage);
  let works=0;
  for(const post of posts)for(const item of post.media){
    const view=open(resolve,item.href);
    assert.ok(view,item.href);
    assert.equal(view.featured.output.src,item.output.src,item.href);
    assert.ok(view.slots.every(s=>s.name&&s.description),item.href);
    assert.ok(view.slots.length,item.href);
    assert.ok(!item.href.includes("example-01"),item.href);
    works++;
  }
  assert.equal(works,438);
  assert.equal(posts.length,244);
  for(const cat of Object.keys(M.CATEGORIES))assert.ok(M.filter(posts,cat).length,cat);
  const featured=posts.find(p=>p.id==="featured-five-shot");
  const five=open(resolve,featured.media[0].href);
  assert.equal(five.slots.length,5);
  assert.deepEqual(Array.from(five.featured.output.timeline,c=>c.inputIndex),[0,1,2,3,4]);
  const stock=posts.find(p=>p.id==="sample-complete").media.find(x=>x.id==="film-aspirational-journey");
  assert.equal(open(resolve,stock.href).featured.output.timeline.length,33);
  console.log("Feed routes:",posts.length,"posts,",works,"matching media placements");
});
test("one editable anonymous vote per work; repeat views and local reports cannot alter rankings",()=>{
  const {M,kit,storage,saved}=harness(),{posts,sampleClock}=M.build(kit,storage);
  const post=posts.find(p=>p.ratingCount&&p.media.length>1),item=post.media[0];
  const before=JSON.stringify(M.rankings(posts,"shoot","all","all",sampleClock));
  assert.ok(M.vote(storage,post,item,5).ok);
  assert.ok(M.vote(storage,post,item,3).ok);
  assert.equal(M.reactions(storage)[item.workKey],3);
  assert.equal(Object.keys(M.reactions(storage)).length,1);
  assert.equal(M.displayedRating(post,item,M.reactions(storage)).count,post.ratingCount+1);
  assert.ok(!M.vote(storage,post,item,0).ok);
  assert.ok(!M.vote(storage,{...post,local:true},item,5).ok);
  assert.ok(M.report(storage,item,"Privacy or rights"));
  assert.ok(!M.filter(posts,"shoot",M.reports(storage)).some(p=>p.media.some(m=>m.workKey===item.workKey)));
  assert.equal(JSON.stringify(M.rankings(posts,"shoot","all","all",sampleClock,M.reports(storage))),before);
  assert.ok(M.restore(storage,item.workKey));
  assert.ok(M.filter(posts,"shoot",M.reports(storage)).some(p=>p.media.some(m=>m.workKey===item.workKey)));
  assert.ok(!Array.from(saved.values()).join("").includes("latitude"));
});
test("daily, weekly, monthly, all-time and rising divisions use sample clock and distinct work",()=>{
  const {M,kit,storage}=harness(),{posts,sampleClock}=M.build(kit,storage);
  const all=M.rankings(posts,"shoot","all","all",sampleClock);
  assert.ok(all.length>10);
  for(const period of ["today","week","month","all"]){
    const rows=M.rankings(posts,"shoot",period,"all",sampleClock);
    assert.ok(rows.length,period);
    assert.ok(rows.every((r,i)=>r.rank===i+1&&r.score<=5&&r.score>=1));
    const rising=M.rankings(posts,"photo-presets",period,"rising",sampleClock);
    assert.ok(rising.every(r=>r.allWorks<=3));
  }
  const rising=M.rankings(posts,"photo-presets","all","rising",sampleClock);
  assert.ok(rising.length);
  const duplicate=[...posts,{...posts[0],id:"same-work-duplicate"}];
  assert.equal(JSON.stringify(M.rankings(duplicate,"shoot","all","all",sampleClock)),JSON.stringify(all));
  const challenge=M.challengeWinners(posts);
  assert.equal(challenge.length,3);
  assert.ok(challenge.every(x=>x.winner&&x.winner.item.type===x.category));
  const profile=M.profile(posts,all[0].id,sampleClock);
  assert.ok(profile.best.length&&profile.ranks.length);
  assert.ok(profile.badges.length);
});
test("local publication opt-in, exact variants and challenge entries; no files, addresses or self-voting",()=>{
  const {M,kit,storage,resolve,creator}=harness();
  const t=kit.tools.find(x=>x.id==="five-shot-sunlit-architecture-montage"),a=t.creator;
  const item={toolId:t.id,type:t.type,exampleId:a.id,createdAt:"2026-12-28T00:00:00Z",rightsConfirmed:true,challengeId:"architecture-in-motion",location:"private",userFile:"data:image/png;base64,private"};
  const original=M.build(kit,storage);
  storage.setItem("autohdr-demo-publications-v1",JSON.stringify([{...item,rightsConfirmed:false}]));
  assert.equal(M.build(kit,storage).posts.filter(p=>p.local).length,0);
  const draft=creator.useExample(creator.newDraft(t.type),creator.exampleSets(kit,t.type).find(x=>x.toolId===t.id));
  draft.name="Local architecture";draft.description="Five views into one video.";
  const r=creator.publish(storage,draft,kit,true).record;
  storage.setItem("autohdr-demo-publications-v1",JSON.stringify([item,{...item,toolId:r.id,challengeId:"natural-light"},{...item,exampleId:"unknown"}]));
  const {posts,sampleClock}=M.build(kit,storage),local=posts.filter(p=>p.local);
  assert.equal(local.length,2);
  assert.equal(local.find(p=>p.media[0].name===t.name).challengeId,"architecture-in-motion");
  assert.equal(local.find(p=>p.media[0].name==="Local architecture").challengeId,undefined);
  assert.ok(local.every(p=>open(resolve,p.media[0].href).featured.output.src===a.output.src));
  assert.ok(!JSON.stringify(local).includes("data:image")&&!JSON.stringify(local).includes("private"));
  assert.deepEqual(M.rankings(posts,"shoot","all","all",sampleClock),M.rankings(original.posts,"shoot","all","all",original.sampleClock));
  assert.equal(M.filter(posts,"shoot",{},true).length,2);
  assert.ok(!M.vote(storage,local[0],local[0].media[0],5).ok);
  const stock=kit.stockFeedPosts[0];assert.ok(!Object.hasOwn(stock,"address"));
  assert.ok(!JSON.stringify(posts).includes("840 Cedar Lane"));
});
