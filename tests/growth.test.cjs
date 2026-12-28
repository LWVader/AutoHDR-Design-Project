// Phase 4: dependency-free deep-link, privacy, referral and card layout checks.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {webcrypto}=require("node:crypto");
const BASE="https://example.test/index.html";
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),m};};
function harness(s=storage()){
  const ctx=vm.createContext({window:{KIT:{},localStorage:s},URL,URLSearchParams,crypto:webcrypto});
  for(const f of ["data.js","examples.js","tool-catalog.js","tool-page-view.js","creator-model.js","tool-page-model.js","feed-fixtures.js","feed-model.js","growth-model.js","share-card.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),ctx,{filename:f});
  const {KIT:kit,AutoHDRFeed:M,AutoHDRGrowth:G,AutoHDRShareCard:S,AutoHDRCreator:C,AutoHDRToolView:V,AutoHDRToolModel:T}=ctx.window;
  return {kit,M,G,S,C,V,resolve:T.createResolver(kit),posts:M.build(kit,s).posts,s};
}
const query=link=>new URLSearchParams(new URL(link).hash.split("?")[1]);
function open(resolve,href){const u=new URL(href,BASE),[p,q]=u.hash.slice(2).split("?"),[type,id]=p.split("/");return resolve({type,id,variant:Number(new URLSearchParams(q).get("variant")||0)},u.search);}
test("every one of 438 work links resolves exact media, sample creator and Recreate",()=>{
  const {G,kit,posts,resolve}=harness();let count=0;
  for(const post of posts)for(const item of post.media){
    const choice=G.subjectFor(kit,posts,post,item);assert.ok(choice,post.id+" "+item.id);
    const link=G.workLink(BASE,choice.subject),work=G.resolveWork(kit,posts,G.parseSubject(query(link)));
    assert.equal(work.item.output.src,item.output.src);assert.equal(work.post.creator,post.creator);
    const view=open(resolve,work.item.href);assert.equal(view.featured.output.src,item.output.src);
    assert.equal(work.signature,G.viewSignature(view));count++;
  }
  assert.equal(count,438);
});
test("catalog and sample snapshots resolve in an independent browser, without private data",()=>{
  const {G,kit,posts,V,resolve}=harness(),other=harness();
  const views=kit.detailCatalog.flatMap(t=>Array.from({length:Math.max(1,t.variants.length)},(_,variant)=>resolve({type:V.kindType[t.kind],id:t.id,variant},"")));
  for(const t of kit.tools.filter(t=>!t.comparison))views.push(resolve({type:t.type,id:t.id,variant:0},"?sample=1"));
  for(const p of posts)for(const m of p.media)if(m.href.includes("stock%3A")||m.href.includes("stock:"))views.push(open(resolve,m.href));
  for(const view of views){
    const choice=G.subjectFromView(kit,view);assert.ok(choice,view.r.id+" "+view.featured.id);
    const w=other.G.resolveWork(other.kit,other.posts,other.G.parseSubject(query(G.workLink(BASE,choice.subject))));
    assert.ok(w,view.r.id);assert.equal(w.item.output.src,view.featured.output.src);
    assert.equal(w.post.creator,"Guest demo creator");
    assert.equal(open(other.resolve,w.item.href).featured.output.src,w.item.output.src);
  }
  assert.equal(G.parseSubject("type=photo-models&tool=local-private&example=some"),null);
  assert.equal(G.resolveWork(kit,posts,G.parseSubject("post=x&media=y")),null);
  assert.equal(G.resolveWork(kit,posts,G.parseSubject("type=photo-models&tool=unknown&example=unknown")),null);
  const s=G.subjectFromView(kit,views[0]).subject;
  assert.equal(G.resolveWork(kit,posts,{...s,example:"not-this-example"}),null);
  assert.equal(G.resolveWork(kit,posts,{...s,variant:99}),null);
  assert.ok(!G.workLink(BASE,s,"invalid-code").includes("ref="));
  assert.ok(G.isLocalLink("http://127.0.0.1:3000/index.html"));
  console.log("Snapshot routes checked:",views.length);
});
test("local custom publication shares only the original matched supplied example",()=>{
  const h=harness(),{G,C,kit,s,M,resolve}=h,t=kit.tools.find(x=>x.id==="five-shot-sunlit-architecture-montage");
  const draft=C.useExample(C.newDraft(t.type),C.exampleSets(kit,t.type).find(x=>x.toolId===t.id));
  draft.name="Private client name";draft.description="Private property location.";
  const record=C.publish(s,draft,kit,true).record;
  s.setItem("autohdr-demo-publications-v1",JSON.stringify([{toolId:record.id,type:t.type,exampleId:t.creator.id,rightsConfirmed:true,createdAt:"2026-12-28T00:00:00Z"}]));
  const posts=M.build(kit,s).posts,p=posts.find(x=>x.local);assert.ok(p);
  const choice=G.subjectFor(kit,posts,p,p.media[0]);assert.ok(choice?.sourceOnly);
  const link=G.workLink(BASE,choice.subject);assert.ok(!/private|local-|property/i.test(link));
  const recipient=harness(),work=recipient.G.resolveWork(recipient.kit,recipient.posts,recipient.G.parseSubject(query(link)));
  assert.equal(work.item.output.src,t.creator.output.src);assert.equal(work.post.creator,"Guest demo creator");
  assert.equal(open(recipient.resolve,work.item.href).r.id,t.id);
});
test("first-touch referrals require exact actual workflow milestones, separate browser records, explicit join",()=>{
  const sender=harness(),recipient=harness(),{G,kit,posts,s}=sender;
  const p=posts.find(p=>p.id==="featured-five-shot"),choice=G.subjectFor(kit,posts,p,p.media[0]);
  const code=G.prepare(s,choice.subject);assert.match(code,/^ah-[a-f0-9]{24}$/);
  assert.equal(G.prepare(s,choice.subject),code);
  assert.ok(G.markOutgoing(s,code,choice.subject,"copied"));assert.ok(G.markOutgoing(s,code,choice.subject,"copied"));
  const work=G.resolveWork(kit,posts,choice.subject);
  assert.equal(G.capture(s,code,work).status,"self");
  const r=recipient.G,w=r.resolveWork(recipient.kit,recipient.posts,r.parseSubject(query(G.workLink(BASE,choice.subject,code))));
  assert.equal(r.capture(recipient.s,code,w).status,"accepted");
  assert.equal(r.capture(recipient.s,code,w).status,"accepted");
  const w2=r.resolveWork(recipient.kit,recipient.posts,{kind:"post",post:recipient.posts[1].id,media:recipient.posts[1].media[0].id});
  assert.equal(r.capture(recipient.s,code,w2).status,"first-touch");
  const href=r.referralToolLink(BASE,w,code),search=new URL(href).search,v=open(recipient.resolve,href);
  assert.ok(!r.trackTool(recipient.s,search,v,"generate"));
  assert.ok(!r.trackTool(recipient.s,search,open(recipient.resolve,w2.item.href),"recreate"));
  assert.ok(r.trackTool(recipient.s,search,v,"recreate"));
  assert.ok(!r.trackTool(recipient.s,search,v,"publish"));
  assert.ok(r.trackTool(recipient.s,search,v,"generate"));
  assert.ok(r.trackTool(recipient.s,search,v,"publish"));
  assert.ok(r.join(recipient.s,code).ok);assert.ok(!r.join(recipient.s,code).ok);
  const a=G.summary(s).counts,b=r.summary(recipient.s).counts;
  assert.equal(a.prepared,1);assert.equal(a.copied,1);assert.equal(a.joined,0);assert.equal(a.published,0);
  for(const k of ["opened","recreated","generated","published","joined"])assert.equal(b[k],1,k);
  assert.ok(r.clearHistory(recipient.s));assert.equal(r.summary(recipient.s).counts.opened,0);
  assert.equal(r.summary(recipient.s).joined,code);assert.ok(!r.join(recipient.s,code).ok);
  const failing={getItem(){throw Error()},setItem(){throw Error()}};
  assert.equal(G.prepare(failing,choice.subject),null);assert.equal(G.capture(failing,code,work).status,"unavailable");
});
test("both vertical PNG layouts contain uncropped work and bounded title/attribution",()=>{
  const {S}=harness();
  for(const mode of ["story","reel"]){
    const l=S.layout(mode);assert.equal(l.width,1080);assert.equal(l.height,1920);
    assert.ok(l.titleY+l.titleSize*1.07*l.maxTitleLines+12<l.creatorY+25);
    assert.ok(l.creatorY+30<l.ctaY);assert.ok(l.ctaY+74<l.height);
    for(const [w,h] of [[1920,1080],[1080,1920],[1200,1200]]){
      const a=S.fitRect(w,h,l.image);assert.ok(a.w<=l.image.w+.001&&a.h<=l.image.h+.001);assert.ok(Math.abs(a.w/a.h-w/h)<1e-9);
    }
    const ctx={measureText:t=>({width:t.length*35})};
    const lines=S.wrap(ctx,"ExtraordinarilyLongUnbrokenWordThatCannotFit Test title with several additional words and another very long word",920,l.maxTitleLines);
    assert.ok(lines.length<=l.maxTitleLines);assert.ok(lines.every(x=>ctx.measureText(x).width<=920));
  }
});
