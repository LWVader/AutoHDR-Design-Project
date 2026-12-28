// Phase 3 community model. Fixture scores are independent of anonymous local reactions.
(() => {
  "use strict";
  const V=window.AutoHDRToolView, types=V.types;
  const CATEGORIES={shoot:"For you",photoshoots:"Photoshoots","photo-models":"Photo models","photo-presets":"Photo presets","video-presets":"Video presets","video-templates":"Video templates",photo:"Photos",video:"Videos"};
  const RANGES={today:"Daily",week:"Weekly",month:"Monthly",all:"All-time"};
  const DIVISIONS={all:"All creators",rising:"Rising creators"};
  const CHALLENGES=[
    {id:"natural-light",title:"Natural light",description:"Balance the interior with the view outside. Let the light tell the story.",category:"photo-models"},
    {id:"architecture-in-motion",title:"Architecture in motion",description:"Use a considered sequence of views to show the space.",category:"video-presets"},
    {id:"creative-color",title:"Creative color",description:"Choose a distinctive color treatment while keeping the scene believable.",category:"photo-presets"}
  ];
  const VOTES="autohdr-feed-ratings-v3", REPORTS="autohdr-feed-reports-v3", PUB="autohdr-demo-publications-v1";
  const DAY=86400000;
  const safeDate=v=>typeof v==="number"?v:Date.parse(v);
  const score=v=>Number.isFinite(v)&&v>=1&&v<=5?v:0;
  const count=(v,r)=>r?Math.max(1,Math.min(1000,Number.isFinite(v)?Math.floor(v):1)):0;
  const safePath=s=>typeof s==="string"&&/^(?:\.\/)?(?:assets|media|src\/feed\/media)\/[a-z0-9._%/ -]+$/i.test(s)&&!s.split("/").includes("..");
  const cleanMedia=o=>o&&safePath(o.src)?{src:o.src,poster:safePath(o.poster)?o.poster:undefined,kind:V.isVideo(o)?"video":"photo",width:o.width,height:o.height}:null;
  const workKey=o=>o.src.replace(/^\.\//,"");
  const hash=v=>encodeURIComponent(v);
  function media(asset,tool,route,example,dimension={}){
    const output=cleanMedia(asset?.output);
    if(!output||!route||!tool)return null;
    const query=new URLSearchParams();
    if(example){query.set("example",example);if(!route.catalog)query.set("sample","1");}
    const href="./index.html"+(query.size?"?"+query:"")+"#/"+route.type+"/"+route.id+(route.variant?"?variant="+route.variant:"");
    return {id:asset.id,workKey:workKey(output),name:tool.name||tool.title||"Creative work",type:route.type,output:{...output,width:output.width||dimension.width,height:output.height||dimension.height},inputs:(asset.inputs||[]).map(cleanMedia).filter(Boolean),href};
  }
  function build(kit,storage){
    const tools=new Map(kit.tools.filter(t=>!t.comparison).map(t=>[t.id,t]));
    const catalog=new Map(kit.detailCatalog.map(t=>[t.id,t]));
    const shoots=new Map(kit.shoots.map(s=>[s.id,s]));
    const assets=new Map();
    for(const tool of tools.values())for(const a of [tool.creator,...(tool.examples||[])])if(a)assets.set(a.id,a);
    for(const shoot of shoots.values())for(const a of shoot.assets)assets.set(a.id,a);
    const fromAsset=a=>{const t=tools.get(a?.toolId);return t?media(a,t,{type:t.type,id:t.id},a.id):null;};
    const withMeta=(p,items)=>items.length?{id:p.id,creator:p.creator,creatorId:p.local?"local-you":p.creator,avatar:safePath(p.avatar)?p.avatar:null,category:p.category,group:p.group||p.id,publishedAt:safeDate(p.publishedAt)||0,rating:score(p.rating),ratingCount:count(p.ratingCount,score(p.rating)),local:!!p.local,curated:!!p.curated,media:unique(items)}:null;
    const unique=items=>[...new Map(items.filter(Boolean).map(m=>[m.workKey,m])).values()];
    const posts=[];
    for(const p of kit.posts){
      const shoot=shoots.get(p.shootId);
      const items=(p.type==="shoot"?shoot?.assets||[]:[assets.get(p.assetId)]).map(fromAsset).filter(Boolean);
      if(!items.length)continue;
      const post=withMeta({id:p.id,creator:p.author||shoot?.author||"AutoHDR",category:p.type,group:p.shootId,rating:p.rating,ratingCount:p.ratingCount,publishedAt:p.publishedAt,avatar:p.avatar},items);
      if(post)posts.push(post);
    }
    for(const p of kit.stockFeedPosts||[]){
      const items=p.media.map(m=>{
        const row=kit.detailFeedExamples.find(x=>x.toolId===m.assetId&&x.asset.id===m.id);
        const catalogTool=catalog.get(m.assetId),sample=tools.get(m.assetId);
        const tool=catalogTool||sample;
        if(!row||!tool)return null;
        const type=catalogTool?V.kindType[catalogTool.kind]:sample.type;
        return media(row.asset,tool,{type,id:m.assetId,catalog:!!catalogTool},"stock:"+row.asset.id,m);
      }).filter(Boolean);
      const post=withMeta({id:p.id,creator:p.creatorName,category:"shoot",group:p.id,rating:p.rating,ratingCount:p.ratingCount,publishedAt:p.publishedAt,avatar:p.avatar},items);
      if(post)posts.push(post);
    }
    // This supplied five-shot example is useful for the Recreate demonstration, not a ranked user post.
    const five=tools.get("five-shot-sunlit-architecture-montage");
    if(five){
      const item=fromAsset(five.creator);
      if(item)posts.push(withMeta({id:"featured-five-shot",creator:"AutoHDR",category:five.type,curated:true,publishedAt:Math.max(...posts.map(p=>p.publishedAt))},[item]));
    }
    const sampleClock=Math.max(0,...posts.filter(p=>!p.curated).map(p=>p.publishedAt));
    // Only resolve trusted example IDs from the existing tool model. Never load a stored user file.
    const resolve=window.AutoHDRToolModel.createResolver(kit);
    for(const record of read(storage,PUB,[])){
      if(!record||record.rightsConfirmed!==true||!Object.hasOwn(types,record.type)||typeof record.toolId!=="string"||typeof record.exampleId!=="string")continue;
      try{
        const r={type:record.type,id:record.toolId,variant:Number.isInteger(record.variant)?record.variant:0};
        const localTool=r.id.startsWith("local-");
        const possibleStock=record.stockExample===true || kit.detailFeedExamples.some(x=>x.asset.id===record.exampleId&&x.toolId===r.id);
        const search="?sample=1&example="+hash((possibleStock?"stock:":"")+record.exampleId);
        const view=resolve(r,search);
        if(!view||view.featured.id!==record.exampleId||!cleanMedia(view.featured.output))continue;
        const item=media(view.featured,{name:view.name},{...r,catalog:!kit.tools.some(t=>t.id===r.id)},localTool?null:(possibleStock?"stock:":"")+record.exampleId);
        if(!item)continue;
        const id="local-"+hash(r.id)+"-"+r.variant+"-"+hash(record.exampleId);
        const localPost=withMeta({id,creator:"Your demo work",category:r.type,local:true,publishedAt:record.createdAt},[item]);
        if(CHALLENGES.some(c=>c.id===record.challengeId&&c.category===r.type))localPost.challengeId=record.challengeId;
        if(!posts.some(p=>p.id===id))posts.unshift(localPost);
      }catch{}
    }
    return {posts:posts.filter(Boolean),sampleClock};
  }
  function read(storage,key,fallback){
    try{const value=JSON.parse(storage?.getItem(key)||"null");if(Array.isArray(fallback))return Array.isArray(value)?value:fallback;return value&&typeof value==="object"&&!Array.isArray(value)?value:fallback;}catch{return fallback;}
  }
  function reactions(storage){return read(storage,VOTES,{});}
  function reports(storage){return read(storage,REPORTS,{});}
  function vote(storage,post,item,value){
    if(post.local)return {ok:false,message:"You cannot rate your own work."};
    if(!Number.isInteger(value)||value<1||value>5)return {ok:false,message:"Choose 1–5 stars."};
    const all=reactions(storage);
    // One editable vote per distinct output, including duplicate presentations.
    all[item.workKey]=value;
    try{storage.setItem(VOTES,JSON.stringify(all));return {ok:true,message:"Rating saved in this browser. Demo ranks are unchanged."};}catch{return {ok:false,message:"Browser storage is unavailable."};}
  }
  function report(storage,item,reason){
    if(!["Privacy or rights","Inappropriate content","Misleading example","Other"].includes(reason))return false;
    const all=reports(storage);all[item.workKey]=reason;
    try{storage.setItem(REPORTS,JSON.stringify(all));return true;}catch{return false;}
  }
  function restore(storage,key){const all=reports(storage);delete all[key];try{storage.setItem(REPORTS,JSON.stringify(all));return true;}catch{return false;}}
  function displayedRating(post,item,votes){
    const local=score(votes[item.workKey]);
    const total=post.ratingCount+Number(!!local);
    return {average:total?(post.rating*post.ratingCount+local)/total:0,count:total,mine:local};
  }
  function filter(posts,category,hidden={},localOnly=false){
    return posts.flatMap(p=>{
      if(localOnly&&!p.local)return [];
      if(category==="photoshoots"&&p.category!=="shoot")return [];
      const items=p.media.filter(m=>!Object.hasOwn(hidden,m.workKey)&&(category==="shoot"||category==="photoshoots"||category===m.type||(category==="photo"&&m.output.kind==="photo")||(category==="video"&&m.output.kind==="video")));
      if(!items.length)return [];
      return [{...p,media:items}];
    });
  }
  function newest(posts){return [...posts].sort((a,b)=>Number(b.local)-Number(a.local)||Number(b.curated)-Number(a.curated)||b.publishedAt-a.publishedAt||a.id.localeCompare(b.id));}
  // One canonical work per creator/category, fixture scores only, no unverified votes.
  function rankEntries(posts,category,hidden={}){
    const unique=new Map();
    const classified=filter(posts,category,hidden).filter(p=>!p.local&&!p.curated&&p.ratingCount>0);
    for(const p of [...classified].sort((a,b)=>b.publishedAt-a.publishedAt||a.id.localeCompare(b.id))){
      // Whole shoots count once in the shoot division; other divisions assess individual outputs.
      const items=p.media.slice(0,1);
      for(const item of items){
        const key=p.creatorId+"|"+(category==="photoshoots"?p.group:item.workKey);
        if(!unique.has(key))unique.set(key,{post:p,item,score:(p.rating*Math.min(10,p.ratingCount)+3.5*3)/(Math.min(10,p.ratingCount)+3)});
      }
    }
    return [...unique.values()];
  }
  function rankings(posts,category,range,division,clock){
    const entries=rankEntries(posts,category), allCounts=new Map();
    for(const x of entries)allCounts.set(x.post.creatorId,(allCounts.get(x.post.creatorId)||0)+1);
    const threshold=range==="today"?clock-DAY:range==="week"?clock-7*DAY:range==="month"?clock-30*DAY:-Infinity;
    const grouped=new Map();
    for(const x of entries){
      const id=x.post.creatorId;
      if(x.post.publishedAt<threshold||x.post.publishedAt>clock||(division==="rising"&&allCounts.get(id)>3))continue;
      if(!grouped.has(id))grouped.set(id,[]);
      grouped.get(id).push(x);
    }
    return [...grouped.entries()].map(([id,items])=>{
      const best=[...items].sort((a,b)=>b.score-a.score||a.item.workKey.localeCompare(b.item.workKey))[0];
      return {id,name:best.post.creator,avatar:best.post.avatar,best,works:items.length,allWorks:allCounts.get(id),score:items.reduce((n,x)=>n+x.score,0)/items.length};
    }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).map((x,i)=>({...x,rank:i+1}));
  }
  function challengeWinners(posts){
    return CHALLENGES.map(c=>({...c,winner:rankEntries(posts,c.category).sort((a,b)=>b.score-a.score||a.item.workKey.localeCompare(b.item.workKey))[0]||null}));
  }
  function profile(posts,id,clock,hidden={}){
    const items=filter(posts,"shoot",hidden).filter(p=>p.creatorId===id);
    if(!items.length)return null;
    const allEntries=rankEntries(posts,"shoot").filter(x=>x.post.creatorId===id).sort((a,b)=>b.score-a.score||a.item.workKey.localeCompare(b.item.workKey));
    const entries=allEntries.filter(x=>!Object.hasOwn(hidden,x.item.workKey));
    const ranks=Object.keys(types).map(category=>({category,row:rankings(posts,category,"all","all",clock).find(x=>x.id===id)})).filter(x=>x.row).sort((a,b)=>a.row.rank-b.row.rank);
    const badges=[];
    if(ranks.some(x=>x.row.rank<=3))badges.push("Category top 3");
    if(allEntries.length>=3)badges.push("Portfolio builder");
    if(allEntries.some(x=>x.post.rating>=4.5))badges.push("Highly rated work");
    if(challengeWinners(posts).some(c=>c.winner?.post.creatorId===id))badges.push("Featured challenge winner");
    return {id,name:items[0].creator,avatar:items.find(p=>p.avatar)?.avatar,ranks,badges,best:entries,posts:newest(items)};
  }
  window.AutoHDRFeed={CATEGORIES,RANGES,DIVISIONS,CHALLENGES,build,filter,newest,reactions,reports,vote,report,restore,displayedRating,rankEntries,rankings,challengeWinners,profile};
})();
