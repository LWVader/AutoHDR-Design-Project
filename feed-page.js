// The feed uses the existing static kit and the same trusted tool resolver as Phase 1.
(() => {
  "use strict";
  const app=document.getElementById("app"), kit=window.KIT,M=window.AutoHDRFeed,V=window.AutoHDRToolView,G=window.AutoHDRGrowth,S=window.AutoHDRShareCard;
  const e=V.escape, storage=(()=>{try{return window.localStorage;}catch{return null;}})();
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const data=M.build(kit,storage);
  const posts=data.posts, clock=data.sampleClock;
  const batch=16;
  let route,visible=[],shown=0,observer,mediaObserver,dialog,selected=new Map(),statusTimer,returnFocus;
  const postMap=new Map(posts.map(p=>[p.id,p]));
  const controls={
    zoom:"M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM17 17l4 4m-10-9v6m-3-3h6",
    star:"m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.5 6.3 20.5l1.1-6.3-4.6-4.5 6.4-.9L12 3z",
    share:"M12 15V3m-4 4 4-4 4 4M5 11v9h14v-9",
    flag:"M5 21V4c6-4 8 4 14 0v11c-6 4-8-4-14 0",
    arrow:"m9 18 6-6-6-6",back:"m15 18-6-6 6-6",
    trophy:"M7 3h10v5c0 4-2 6-5 6S7 12 7 8V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 3v5m-5 2h10",
    grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    invite:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m10-3v8m-4-4h8",
    spark:"M12 2 14.5 9.5 22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z",
    check:"m5 12 4 4 10-10",close:"m6 6 12 12M18 6 6 18"
  };
  const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+controls[name]+'"/></svg>';
  const href=(path,params={})=>"#/feed/"+path+(Object.keys(params).length?"?"+new URLSearchParams(params):"");
  const profileHref=id=>href("creator/"+encodeURIComponent(id));
  const postHref=(p,m)=>href("shoot",{post:p.id,media:m.id});
  const opts=(items,value)=>Object.entries(items).map(([k,label])=>'<option value="'+e(k)+'"'+(value===k?" selected":"")+'>'+e(label)+'</option>').join("");
  const initial=(name)=>name.split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase();
  function avatar(p){return p.avatar?'<img class="p3-avatar" src="'+e(p.avatar)+'" alt="" loading="lazy" decoding="async">':'<span class="p3-avatar p3-initial" aria-hidden="true">'+e(initial(p.creator||p.name))+'</span>';}
  function readRoute(){
    const [path,query]=location.hash.split("?"), parts=path.split("/"),p=new URLSearchParams(query||"");
    const section=parts[2]||"shoot";
    const category=Object.hasOwn(M.CATEGORIES,section)?section:Object.hasOwn(M.CATEGORIES,p.get("category"))?p.get("category"):"shoot";
    let creator="";try{creator=decodeURIComponent(parts[3]||"");}catch{}
    return {section,category,creator,params:p,range:Object.hasOwn(M.RANGES,p.get("range"))?p.get("range"):"week",division:Object.hasOwn(M.DIVISIONS,p.get("division"))?p.get("division"):"all",post:p.get("post"),media:p.get("media"),local:p.get("local")==="1",challenge:M.CHALLENGES.find(c=>c.id===p.get("challenge"))?.id};
  }
  function navigate(path,params){location.hash=href(path,params);}
  function navLink(section,label,ico,active){return '<a href="'+href(section)+'" '+(active?'aria-current="page"':'')+'>'+icon(ico)+'<span>'+label+'</span></a>';}
  function header(){
    const isFeed=Object.hasOwn(M.CATEGORIES,route.section)||route.section==="work",active=route.section;
    return '<header class="p3-header"><div class="p3-header-inner"><a class="p3-brand" href="./index.html#/video-presets"><img src="brand/autohdr-8f1d0d8a1e60eebc.webp" width="32" height="32" alt="">AutoHDR</a><nav class="p3-mainnav" aria-label="Main"><a href="./index.html#/video-presets">Models</a><a href="./index.html#/create-tool?type=video-presets">Create tool</a><a href="./index.html#/designer-info">Designer info</a><button type="button" class="p3-info" data-action="info" aria-label="About this demo">Demo</button></nav></div><nav class="p3-tabs" aria-label="Community">'+navLink("shoot","Feed","grid",isFeed)+navLink("rankings","Rankings","trophy",active==="rankings")+navLink("challenges","Challenges","spark",active==="challenges")+navLink("invite","Invite","invite",active==="invite")+'</nav></header>';
  }
  function filterBar(){
    return '<div class="p3-filter"><label class="p3-select-label"><span>Category</span><select id="p3-category" aria-label="Feed category">'+opts(M.CATEGORIES,route.category)+'</select></label><a class="p3-filter-link'+(route.local?' is-selected':'')+'" href="'+href("shoot",route.local?{}:{local:"1"})+'">'+(route.local?"All work":"My work")+'</a><a class="p3-filter-link p3-comparisons" href="'+href("examples")+'">Input comparisons '+icon("arrow")+'</a></div>';
  }
  function mediaMarkup(m,index=0,thumb=false){
    const o=m.output;
    if(o.kind==="video"){
      if(thumb&&o.poster)return '<img src="'+e(o.poster)+'" alt="'+e(m.name)+'" loading="lazy" decoding="async"><span class="p3-media-kind">Video</span>';
      return '<video muted playsinline controls preload="none" '+(o.poster?'poster="'+e(o.poster)+'" ':'')+'src="'+e(o.src)+'" aria-label="'+e(m.name)+' video"></video>';
    }
    return '<img src="'+e(o.src)+'" alt="'+e(m.name)+' example" loading="'+(index<2&&!thumb?"eager":"lazy")+'" decoding="async">';
  }
  function currentItem(p){return p.media.find(m=>m.id===selected.get(p.id))||p.media[0];}
  function ratingMarkup(p,m){
    const r=M.displayedRating(p,m,M.reactions(storage));
    return '<div class="p3-rate-line"><span class="p3-average">'+icon("star")+' <strong>'+ (r.count?r.average.toFixed(1):"Unrated")+'</strong>'+(r.count?'<small>('+r.count+')</small>':'')+'</span>'+
      (p.local?'<span class="p3-muted p3-own">Your work · not rated</span>':'<div class="p3-stars" role="group" aria-label="Rate this work">'+[1,2,3,4,5].map(n=>'<button type="button" data-action="rate" data-rating="'+n+'" aria-label="Rate '+n+' out of 5" aria-pressed="'+(r.mine===n)+'" class="'+(r.mine>=n?'is-filled':'')+'">'+icon("star")+'</button>').join("")+'</div>')+'</div>';
  }
  function card(p,i,compact=false){
    const m=currentItem(p),idx=p.media.indexOf(m);
    return '<article class="p3-card'+(compact?' p3-compact':'')+'" data-post="'+e(p.id)+'" data-work="'+e(m.workKey)+'" tabindex="-1"><div class="p3-card-media">'+mediaMarkup(m,i)+(m.output.kind==="photo"?'<button data-action="zoom" type="button" class="p3-zoom" aria-label="Enlarge work">'+icon("zoom")+'</button>':'')+
      '<span class="p3-media-tag">'+(p.snapshot?"Shared demo example":p.local?(p.challengeId?"Local challenge entry":"Local publication"):p.curated?"Creator example":e(V.types[m.type]?.label||"Photo"))+'</span>'+
      (p.media.length>1?'<div class="p3-media-nav" aria-label="Photoshoot media"><button data-action="previous" type="button" aria-label="Previous work" '+(idx===0?"disabled":"")+'>'+icon("back")+'</button><span>'+ (idx+1)+' / '+p.media.length+'</span><button data-action="next" type="button" aria-label="Next work" '+(idx===p.media.length-1?"disabled":"")+'>'+icon("arrow")+'</button></div>':'')+'</div>'+
      '<div class="p3-card-info"><div class="p3-card-title">'+(p.snapshot?'<div class="p3-creator">':'<a class="p3-creator" href="'+profileHref(p.creatorId)+'">')+avatar(p)+'<span><strong>'+e(p.creator)+'</strong><small>'+e(m.name)+'</small></span>'+(p.snapshot?'</div>':'</a>')+'<a class="p3-recreate" href="'+e(m.href)+'">Recreate '+icon("arrow")+'</a></div>'+
      '<div class="p3-interactions"><div class="p3-rating">'+ratingMarkup(p,m)+'</div><div class="p3-actions">'+(p.local?'<button type="button" data-action="share" aria-label="Share supplied demo example" class="p3-icon">'+icon("share")+'</button>':'<button type="button" data-action="share" aria-label="Share work" class="p3-icon">'+icon("share")+'</button>')+'<button type="button" data-action="report" aria-label="Report or hide work" class="p3-icon">'+icon("flag")+'</button></div></div></div></article>';
  }
  function noResults(title,message,link=href("shoot"),label="Browse feed"){return '<section class="p3-empty"><h2>'+e(title)+'</h2><p>'+e(message)+'</p><a class="p3-recreate" href="'+e(link)+'">'+e(label)+icon("arrow")+'</a></section>';}
  function append(){
    const grid=document.getElementById("p3-grid"),more=document.getElementById("p3-more");
    if(!grid||!more)return;
    const items=visible.slice(shown,shown+batch);
    grid.insertAdjacentHTML("beforeend",items.map((p,i)=>card(p,shown+i)).join(""));
    shown+=items.length;
    more.hidden=shown>=visible.length;
    more.textContent="Load more work ("+Math.max(0,visible.length-shown)+")";
    // Only one video can play at once; offscreen video playback pauses below.
    if(mediaObserver)grid.querySelectorAll("video").forEach(v=>mediaObserver.observe(v));
    if(observer && shown<visible.length && grid.lastElementChild){observer.disconnect();observer.observe(grid.lastElementChild);}
  }
  function feed(){
    visible=M.newest(M.filter(posts,route.category,M.reports(storage),route.local)).filter(p=>!route.challenge||p.challengeId===route.challenge);
    // Honor a direct shared link, including the exact work in a multi-output shoot.
    if(route.post){
      const n=visible.findIndex(p=>p.id===route.post);
      if(n>=0){const [p]=visible.splice(n,1);visible.unshift(p);if(p.media.some(m=>m.id===route.media))selected.set(p.id,route.media);}
    }
    shown=0;
    const root=document.querySelector(".p3-view");
    root.innerHTML=filterBar()+'<section class="p3-scroll" id="p3-scroll" aria-label="Creative work feed"><div class="p3-gallery-heading"><h1>'+e(route.local?"Your demo work":M.CATEGORIES[route.category])+'</h1><p>Sample community · '+visible.length+' posts</p></div>'+
      (visible.length?'<div class="p3-grid" id="p3-grid"></div><button class="p3-more" type="button" data-action="more" id="p3-more">Load more work</button>':noResults("No work here yet",route.local?"Generate and opt in to publishing from a tool page.":"Try another category or restore hidden work."))+'</section>';
    mediaObserver=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{for(const x of entries)if(!x.isIntersecting||x.intersectionRatio<.2)x.target.pause();},{threshold:[0,.2]}):null;
    if(typeof IntersectionObserver==="function")observer=new IntersectionObserver(entries=>{
      if(entries.some(x=>x.isIntersecting&&x.intersectionRatio>=.35)&&shown<visible.length)append();
    },{root:matchMedia("(max-width:767px)").matches?document.getElementById("p3-scroll"):null,threshold:[.35]});
    append();
    if(route.post&&!visible.some(p=>p.id===route.post))notify("That work is unavailable in this browser.");
  }
  function rank(){
    const rows=M.rankings(posts,route.category,route.range,route.division,clock);
    const hidden=M.reports(storage);
    document.querySelector(".p3-view").innerHTML='<section class="p3-content"><div class="p3-heading"><div><h1>Creator rankings</h1><p>Recognition for craft, not voting volume.</p></div>'+V.binaryHouse()+'</div><div class="p3-rank-controls"><label>Category<select id="p3-rank-category">'+opts(M.CATEGORIES,route.category)+'</select></label><label>Division<select id="p3-division">'+opts(M.DIVISIONS,route.division)+'</select></label></div><div class="p3-ranges" role="group" aria-label="Ranking period">'+Object.entries(M.RANGES).map(([key,label])=>'<a href="'+href("rankings",{category:route.category,range:key,division:route.division})+'" '+(key===route.range?'aria-current="page"':'')+'>'+label+'</a>').join("")+'</div><p class="p3-method">Sample ratings through '+new Date(clock).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})+'. '+(route.division==="rising"?"Rising = 1–3 distinct rated entries in this category. ":"")+'Local votes do not affect rankings. <button type="button" data-action="method">How ranks work</button></p>'+
      (rows.length?'<ol class="p3-leaderboard">'+rows.map(x=>'<li><span class="p3-rank-number">#'+x.rank+'</span><a class="p3-rank-person" href="'+profileHref(x.id)+'">'+avatar(x)+'<span><strong>'+e(x.name)+'</strong><small>'+x.works+' rated '+(x.works===1?"entry":"entries")+'</small></span></a><a class="p3-rank-thumb" href="'+postHref(x.best.post,x.best.item)+'" aria-label="View best work">'+(Object.hasOwn(hidden,x.best.item.workKey)?'<span>Hidden</span>':mediaMarkup(x.best.item,0,true))+'</a><span class="p3-rank-score" aria-label="Adjusted rating '+x.score.toFixed(2)+' out of 5">'+icon("star")+' '+x.score.toFixed(2)+'</span></li>').join("")+'</ol>':noResults("No ranked entries in this period","Choose a longer period or another category.",href("rankings",{category:route.category,range:"all",division:route.division}),"All-time rankings"))+'</section>';
  }
  function challenges(){
    const hidden=M.reports(storage);
    document.querySelector(".p3-view").innerHTML='<section class="p3-content"><div class="p3-heading"><div><h1>Creative challenges</h1><p>Explore a theme, learn from the work, make it your own.</p></div>'+V.binaryHouse()+'</div><div class="p3-challenge-grid">'+M.challengeWinners(posts).map(c=>{
      const w=c.winner,show=w&&!Object.hasOwn(hidden,w.item.workKey);
      const mine=posts.filter(p=>p.local&&p.challengeId===c.id).length;
      const challengeUrl=show?new URL(w.item.href,location.href):null;if(challengeUrl)challengeUrl.searchParams.set("challenge",c.id);
      return '<article class="p3-challenge"><div class="p3-challenge-media">'+(show?mediaMarkup(w.item,0,true):'<div class="p3-unavailable">Featured work hidden or unavailable</div>')+'<span class="p3-media-tag">Sample challenge</span></div><div class="p3-challenge-body"><h2>'+e(c.title)+'</h2><p>'+e(c.description)+'</p>'+(w?'<a class="p3-creator p3-winner" href="'+profileHref(w.post.creatorId)+'">'+avatar(w.post)+'<span><strong>'+e(w.post.creator)+'</strong><small>Sample featured winner</small></span></a>':'')+'<div class="p3-challenge-actions"><a class="p3-filter-link" href="'+href(c.category)+'">Explore entries</a>'+(show?'<a class="p3-recreate" href="'+e(challengeUrl.href)+'">Try challenge '+icon("arrow")+'</a>':'')+(mine?'<a class="p3-filter-link" href="'+href(c.category,{local:"1",challenge:c.id})+'">My entries ('+mine+')</a>':'')+'</div></div></article>';
    }).join("")+'</div><p class="p3-method">Themes and winners are illustrative selections from the supplied examples. Try the matching tool and opt in to publishing to save a local challenge entry. No contest submission or prize is real.</p></section>';
  }
  function profile(){
    const p=M.profile(posts,route.creator,clock,M.reports(storage));
    if(!p){document.querySelector(".p3-view").innerHTML='<section class="p3-content">'+noResults("Creator not found","This is a sample community profile.")+'</section>';return;}
    const best=p.best.length?p.best.slice(0,12).map(x=>({...x.post,media:[x.item]})):p.posts.slice(0,12);
    visible=best;
    document.querySelector(".p3-view").innerHTML='<section class="p3-content"><a class="p3-back" href="'+href("shoot")+'">'+icon("back")+' Feed</a><section class="p3-profile"><div class="p3-profile-top">'+avatar(p)+'<div><h1>'+e(p.name)+'</h1><p>'+ (p.id==="local-you"?"Local demo profile":"Sample creator")+' · '+p.posts.length+' posts</p></div></div>'+
      (p.ranks.length?'<div class="p3-profile-ranks">'+p.ranks.map(x=>'<a href="'+href("rankings",{category:x.category,range:"all"})+'"><strong>#'+x.row.rank+'</strong><span>'+e(V.types[x.category].label)+'</span></a>').join("")+'</div>':'<p class="p3-muted">Not ranked yet.</p>')+((p.badges.length||p.id==="local-you")?'<div class="p3-badges">'+(p.id==="local-you"?["Published demo work",...p.badges]:p.badges).map(b=>'<span>'+icon("trophy")+e(b)+'</span>').join("")+'</div>':'')+'</section><h2 class="p3-section-title">Best work</h2><div class="p3-grid p3-profile-grid">'+best.map((p,i)=>card(p,i,true)).join("")+'</div></section>';
  }
  function hidden(){
    const rows=Object.entries(M.reports(storage));
    document.querySelector(".p3-view").innerHTML='<section class="p3-content"><a class="p3-back" href="'+href("shoot")+'">'+icon("back")+' Feed</a><h1>Hidden work</h1><p class="p3-muted">Reports are kept only in this browser. No report has been sent to a moderator.</p>'+
      (rows.length?'<div class="p3-hidden-list">'+rows.map(([key,reason])=>{
        const item=posts.flatMap(p=>p.media).find(m=>m.workKey===key);
        return '<div><span><strong>'+e(item?.name||"Hidden example")+'</strong><small>'+e(reason)+'</small></span><button class="p3-filter-link" type="button" data-action="restore" data-key="'+e(key)+'">Restore</button></div>';
      }).join("")+'</div>':noResults("No hidden work","You can report or hide any feed example."))+'</section>';
  }
  function render(){
    observer?.disconnect();mediaObserver?.disconnect();
    if(dialog?.open)dialog.close();
    closeComposer();route=readRoute();selected=new Map();visible=[];
    document.title="Community | AutoHDR";
    const immersive=Object.hasOwn(M.CATEGORIES,route.section);
    document.body.className="p3-body"+(immersive?" p3-immersive":"");
    app.innerHTML='<div class="p3-shell">'+header()+'<div class="p3-view"></div><div id="p3-status" role="status" aria-live="polite"></div><dialog id="p3-dialog" aria-labelledby="p3-dialog-title"><div id="p3-dialog-inner"></div></dialog></div>';
    dialog=document.getElementById("p3-dialog");
    const closingDialog=dialog;
    dialog.addEventListener("close",()=>{if(dialog!==closingDialog)return;closeComposer();dialog.classList.remove("p4-share-dialog");if(route.section==="invite")invitePage();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else if(route.section==="invite")document.getElementById("p4-invite-work")?.focus();});
    if(immersive)feed();else if(route.section==="work")workPage();else if(route.section==="invite")invitePage();else if(route.section==="rankings")rank();else if(route.section==="challenges")challenges();else if(route.section==="creator")profile();else if(route.section==="hidden")hidden();else if(route.section==="empty")document.querySelector(".p3-view").innerHTML='<section class="p3-content">'+noResults("Live feed","Explore the supplied example collection.",href("shoot"),"Populate demo feed")+'</section>';else document.querySelector(".p3-view").innerHTML='<section class="p3-content">'+noResults("Page not found","Return to the community.")+'</section>';
    window.scrollTo(0,0);
  }
  function notify(text){const n=document.getElementById("p3-status");if(!n)return;clearTimeout(statusTimer);n.textContent=text;n.classList.add("is-visible");statusTimer=setTimeout(()=>n.classList.remove("is-visible"),5000);}
  function modal(title,content,trigger){
    dialog.classList.remove("p4-share-dialog");
    returnFocus=trigger||document.activeElement;
    document.getElementById("p3-dialog-inner").innerHTML='<div class="p3-dialog-top"><h2 id="p3-dialog-title">'+e(title)+'</h2><button type="button" class="p3-icon" data-action="close" aria-label="Close">'+icon("close")+'</button></div>'+content;
    dialog.showModal();
  }
  function info(trigger){modal("About the demo",'<p>Browse supplied creative work without signing in. Ratings, publications and reports stay in this browser. No accounts or real moderation service are connected.</p><div class="p3-dialog-actions"><a class="p3-filter-link" href="'+href("hidden")+'">Hidden work</a><a class="p3-filter-link" href="'+href("examples")+'">Input comparisons</a></div>',trigger);}
  let shareSession=null,shareRun=0,inviteChoices=[];
  function closeComposer(){shareRun++;shareSession=null;}
  function updateShareLink(){
    const s=shareSession;if(!s)return;
    const link=G.workLink(location.href,s.work.subject,s.code||"");
    document.getElementById("p3-share-url").value=link;
    document.getElementById("p4-caption").value=s.work.item.name+" · "+s.work.post.creator+"\nRecreate this supplied AutoHDR example: "+link;
    document.getElementById("p4-link-note").textContent=G.isLocalLink(link)?"Local preview link: another device needs the same kit hosted at a reachable address.":"Share the link with the card. Add it to the Story link sticker or your Reel caption.";
  }
  async function previewShare(){
    const s=shareSession;if(!s)return;
    const run=++shareRun,canvas=document.getElementById("p4-share-canvas"),status=document.getElementById("p4-preview-status"),download=document.getElementById("p4-download");
    s.blob=null;download.disabled=true;canvas.hidden=true;status.textContent="Preparing card…";
    app.querySelectorAll("[data-action='share-mode']").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===s.mode)));
    let loaded;
    try{
      loaded=await S.load(s.work);
      if(document.fonts?.load)await Promise.race([document.fonts.load("bold 50px Geist").catch(()=>{}),new Promise(r=>setTimeout(r,600))]);
      if(run!==shareRun||shareSession!==s||!canvas.isConnected)return;
      S.draw(canvas,loaded.source,s.work,s.mode);canvas.hidden=false;
      const blob=await S.png(canvas);
      if(run!==shareRun||shareSession!==s)return;
      s.blob=blob;download.disabled=false;status.textContent="1080 × 1920 PNG";
    }catch(error){
      if(run!==shareRun||shareSession!==s)return;
      status.textContent=error.message||"Card preview unavailable. You can still copy the work link.";
    }finally{loaded?.dispose();}
  }
  function share(p,m,trigger,options={}){
    const choice=G.subjectFor(kit,posts,p,m),work=choice&&G.resolveWork(kit,posts,choice.subject);
    if(work&&Object.hasOwn(M.reports(storage),work.item.workKey)){modal("Work hidden",'<p>Restore the example in Hidden work before sharing it.</p>',trigger);return;}
    if(!work){modal("Work cannot be shared",'<p>Only a supplied, matched example can be shared. Your files and local tool stay on your device.</p>',trigger);return;}
    openComposer(work,trigger,{invite:!!options.invite,sourceOnly:!!choice.sourceOnly||!!options.sourceOnly});
  }
  function openComposer(work,trigger,{invite=false,sourceOnly=false}={}){
    closeComposer();
    shareSession={work,mode:"story",code:invite?G.prepare(storage,work.subject)||"":"",blob:null};
    const context=work.post.snapshot?"This card/link uses the supplied result and a Guest demo creator label; it does not contain your upload or a verified identity.":"The exact supplied result and sample creator are linked.";
    modal(invite?"Invite a friend":"Share work",'<div class="p4-share-layout"><div class="p4-preview"><div class="p4-preview-frame"><canvas id="p4-share-canvas" width="1080" height="1920" hidden role="img" aria-label="Vertical share card for '+e(work.item.name)+'"></canvas><p id="p4-preview-status" role="status">Preparing card…</p></div><div class="p4-modes" role="group" aria-label="Share card format"><button type="button" data-action="share-mode" data-mode="story" aria-pressed="true">Story</button><button type="button" data-action="share-mode" data-mode="reel" aria-pressed="false">Reels cover</button></div><button type="button" class="p3-recreate p4-download" id="p4-download" data-action="download-card" disabled>Download PNG</button></div><div class="p4-share-controls"><p class="p3-muted">'+e(context)+'</p>'+(sourceOnly?'<p class="p4-notice">Your custom tool stays private. The link opens the original tool used for the supplied example.</p>':'')+'<label class="p4-invite-check"><input type="checkbox" id="p4-include-ref" '+(shareSession.code?"checked":"")+'> Include my anonymous invite code</label><p class="p3-muted">Invite activity is recorded only in the browser where it happens.</p><label for="p3-share-url">Work link</label><input id="p3-share-url" readonly><p class="p4-notice" id="p4-link-note"></p><div class="p3-dialog-actions"><button data-action="copy" type="button" class="p3-recreate">Copy link</button>'+(navigator.share?'<button data-action="native-share" type="button" class="p3-filter-link">Share link</button>':'')+'</div><label for="p4-caption">Caption with Recreate link</label><textarea id="p4-caption" readonly rows="3"></textarea><button data-action="copy-caption" type="button" class="p3-filter-link">Copy caption</button><p id="p3-dialog-status" role="status"></p></div></div>',trigger);
    dialog.classList.add("p4-share-dialog");updateShareLink();previewShare();
    if(invite&&!shareSession.code)document.getElementById("p3-dialog-status").textContent="Invite storage is unavailable. A regular work link is ready.";
  }
  function workPage(){
    const query=route.params,s=G.parseSubject(query),work=G.resolveWork(kit,posts,s),root=document.querySelector(".p3-view");
    if(!work){root.innerHTML='<section class="p3-content">'+noResults("Work not found","The link may be incomplete or refer to an example that is not in this kit.")+'</section>';return;}
    if(Object.hasOwn(M.reports(storage),work.item.workKey)){
      root.innerHTML='<section class="p3-content">'+noResults("Work hidden","You hid this example in your browser.",href("hidden"),"Manage hidden work")+'</section>';return;
    }
    const code=query.get("ref"),ref=G.capture(storage,code,work),accepted=ref.status==="accepted";
    const p={...work.post,media:[{...work.item,href:accepted?G.referralToolLink(location.href,work,code):work.item.href}]};
    if(p.snapshot){p.shareSubject=work.subject;p.local=posts.some(x=>x.local&&x.media.some(m=>m.workKey===work.item.workKey));}
    visible=[p];if(p.snapshot)postMap.set(p.id,p);
    const state=G.summary(storage),joinNotice=accepted?'<section class="p4-invite-banner"><div><strong>'+(ref.row.join?"Joined locally":"You received an invite")+'</strong><p>Browse and recreate without signing in. Join the demo only if you want to.</p></div>'+(!state.joined?'<button class="p3-filter-link" type="button" data-action="join-demo" data-code="'+e(code)+'">Join demo</button>':'<a class="p3-filter-link" href="'+href("invite")+'">Invite activity</a>')+'</section>':ref.status==="self"?'<p class="p4-notice">This is your own invite link; self-referrals are not counted.</p>':ref.status==="first-touch"?'<p class="p4-notice">This browser already recorded a different work from this invite code. First-touch attribution is unchanged.</p>':ref.status==="unavailable"?'<p class="p4-notice">Invite tracking is unavailable in this browser. You can still recreate.</p>':"";
    document.title=work.item.name+" | AutoHDR";
    root.innerHTML='<section class="p3-content p4-work"><a class="p3-back" href="'+href("shoot")+'">'+icon("back")+' Feed</a><h1>'+e(work.item.name)+'</h1><div class="p4-work-card">'+card(p,0,true)+'</div>'+joinNotice+(p.snapshot?'<p class="p3-method">Shared supplied example · Guest demo creator is not an authenticated account. No uploaded photo or private definition was shared.</p>':'')+'<a class="p3-filter-link" href="'+href("shoot")+'">Explore more work '+icon("arrow")+'</a></section>';
    if(query.get("compose")==="1"){
      const suppress=query.get("source")==="1";
      try{history.replaceState(history.state,"",G.workLink(location.href,work.subject,accepted?code:""));}catch{}
      openComposer(work,root.querySelector(".p3-card [data-action='share']"),{sourceOnly:suppress});
    }
  }
  function invitePage(){
    const s=G.summary(storage),c=s.counts;
    const reports=M.reports(storage),eligible=({p,m})=>!Object.hasOwn(reports,m.workKey)&&G.subjectFor(kit,posts,p,m);
    const local=M.newest(posts.filter(p=>p.local)).flatMap(p=>p.media.map(m=>({p,m}))).filter(eligible);
    const featured=posts.find(p=>p.id==="featured-five-shot"&&eligible({p,m:p.media[0]}));
    inviteChoices=[...local,...(featured?[{p:featured,m:featured.media[0]}]:[])];
    const rows=s.incoming.map(row=>{
      const work=G.resolveWork(kit,posts,G.parseSubject(row.work));if(!work||Object.hasOwn(M.reports(storage),work.item.workKey))return "";
      return '<article class="p4-receipt"><div><strong>'+e(work.item.name)+'</strong><p class="p3-muted">'+(row.publish?"Published locally":row.generate?"Generated demo":row.recreate?"Recreated":"Opened")+(row.join?" · Joined locally":"")+'</p></div><a class="p3-filter-link" href="'+e(G.workLink(location.href,work.subject,row.code))+'">Open work</a>'+(!s.joined?'<button class="p3-filter-link" type="button" data-action="join-demo" data-code="'+e(row.code)+'">Join demo</button>':'')+'</article>';
    }).join("");
    const metrics=(items)=>'<div class="p4-metrics">'+items.map(([label,value])=>'<div><strong>'+value+'</strong><span>'+e(label)+'</span></div>').join("")+'</div>';
    document.querySelector(".p3-view").innerHTML='<section class="p3-content p4-invite"><div class="p3-heading"><div><h1>Invite a friend</h1><p>Share the work that inspires you. Let someone recreate it.</p></div>'+V.binaryHouse()+'</div><section class="p4-invite-hero"><div><h2>Share a creative example</h2><p>Choose an available local result or the supplied five-shot example. Only supplied media is shareable.</p><label for="p4-invite-work">Work to share</label><select id="p4-invite-work">'+inviteChoices.map(({p,m},i)=>'<option value="'+i+'">'+e(m.name+(p.local?" · Your demo work":" · Creator example"))+'</option>').join("")+'</select><button class="p3-recreate" type="button" data-action="prepare-invite" '+(!inviteChoices.length?"disabled":"")+'>Prepare invite '+icon("share")+'</button></div>'+(featured?'<div class="p4-invite-image">'+mediaMarkup(featured.media[0],0,true)+'</div>':'')+'</section><section class="p4-panel"><h2>Invites prepared here</h2><p class="p3-muted">Distinct work links prepared and copied in this browser, not recipients or conversions.</p>'+metrics([["Prepared",c.prepared],["Copied",c.copied],["Share sheets",c.shared]])+'</section><section class="p4-panel"><h2>Incoming invite activity</h2><p class="p3-muted">One first-touch record per invite code in this browser. Other browsers keep their own activity; no server joins these records.</p>'+metrics([["Opened",c.opened],["Recreated",c.recreated],["Generated",c.generated],["Published",c.published],["Joined demo",c.joined]])+(rows?'<div class="p4-receipts">'+rows+'</div>':'<p class="p4-notice">No incoming invites in this browser yet. Open a link from another browser to test the recipient flow.</p>')+'</section><a class="p3-filter-link" href="'+href("shoot",{local:"1"})+'">Your published work</a><button type="button" class="p3-filter-link" data-action="clear-invites">Clear local invite history</button></section>';
  }
  function report(p,m,trigger){
    modal("Report or hide work",'<p>Choose a reason. This hides the example in your browser only and does not contact a moderator.</p><label for="p3-report-reason">Reason</label><select id="p3-report-reason">'+["Privacy or rights","Inappropriate content","Misleading example","Other"].map(x=>'<option>'+x+'</option>').join("")+'</select><button class="p3-recreate" type="button" data-action="confirm-report" data-work="'+e(m.workKey)+'" data-post="'+e(p.id)+'">Report and hide</button>',trigger);
  }
  function cardContext(button){
    const el=button.closest(".p3-card");
    if(!el)return null;
    const p=visible.find(x=>x.id===el.dataset.post&&x.media.some(m=>m.workKey===el.dataset.work))||postMap.get(el.dataset.post);
    const m=p?.media.find(x=>x.workKey===el.dataset.work);
    return p&&m?{p,m,el}:null;
  }
  app.addEventListener("change",ev=>{
    const t=ev.target;
    if(t.id==="p4-include-ref"&&shareSession){
      shareSession.code=t.checked?G.prepare(storage,shareSession.work.subject)||"":"";
      if(t.checked&&!shareSession.code){t.checked=false;document.getElementById("p3-dialog-status").textContent="Invite storage unavailable. Regular work link retained.";}
      updateShareLink();
    }
    if(t.id==="p3-category")navigate(t.value,route.local?{local:"1"}:{});
    if(t.id==="p3-rank-category"||t.id==="p3-division")navigate("rankings",{category:document.getElementById("p3-rank-category").value,division:document.getElementById("p3-division").value,range:route.range});
  });
  app.addEventListener("click",async ev=>{
    const link=ev.target.closest(".p3-card a.p3-recreate");
    if(link&&Object.hasOwn(M.CATEGORIES,route.section)&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey){
      const cardEl=link.closest(".p3-card"),p=visible.find(x=>x.id===cardEl.dataset.post),m=p?.media.find(x=>x.workKey===cardEl.dataset.work);
      if(p&&m){try{history.replaceState(history.state,"",href(route.category,{post:p.id,media:m.id,...(route.local?{local:"1"}:{})}));}catch{}}
    }
    const b=ev.target.closest("[data-action]");if(!b)return;
    const action=b.dataset.action,ctx=cardContext(b);
    if(action==="info")info(b);
    if(action==="method")modal("How rankings work",'<p>Scores use the supplied sample ratings only. Each eligible post contributes one representative work. Repeated results for the same creator count once; whole shoots count once in the photoshoot division. Scores are adjusted toward 3.5 with a three-vote starting weight and a cap of ten sample ratings, then averaged by creator. This avoids ranking purely by popularity or one lucky vote. The daily, weekly and monthly windows end at the newest sample date.</p><p>Anonymous ratings do not affect ranks. Rising creators have 1–3 distinct rated entries in their chosen category. Actual abuse prevention requires verified accounts and server-side moderation.</p>',b);
    if(action==="close")dialog.close();
    if(action==="more"){const previous=shown;append();const next=document.querySelectorAll("#p3-grid .p3-card")[previous];next?.scrollIntoView({block:"start",behavior:motion.matches?"instant":"smooth"});next?.focus({preventScroll:true});}
    if(action==="restore"){notify(M.restore(storage,b.dataset.key)?"Work restored.":"Unable to update browser storage.");hidden();}
    if(action==="prepare-invite"){
      const choice=inviteChoices[Number(document.getElementById("p4-invite-work").value)];if(choice)share(choice.p,choice.m,b,{invite:true});
    }
    if(action==="join-demo"){
      const result=G.join(storage,b.dataset.code);
      if(result.ok){if(route.section==="work")workPage();else if(route.section==="invite")invitePage();}
      notify(result.message);
    }
    if(action==="clear-invites")modal("Clear invite activity?",'<p>This removes your local invite records only. Your publications and ratings remain unchanged. Your anonymous code and joined marker are retained to prevent self and repeat joins.</p><button class="p3-recreate" type="button" data-action="confirm-clear-invites">Clear activity</button>',b);
    if(action==="confirm-clear-invites"){const ok=G.clearHistory(storage);dialog.close();invitePage();notify(ok?"Invite history cleared here.":"Unable to clear browser storage.");}
    if(action==="share-mode"&&shareSession&&Object.hasOwn(S.modes,b.dataset.mode)){shareSession.mode=b.dataset.mode;previewShare();}
    if(action==="download-card"&&shareSession?.blob){
      const s=shareSession,url=URL.createObjectURL(s.blob),a=document.createElement("a");
      a.href=url;a.download="autohdr-"+s.mode+"-"+V.slug(s.work.item.name).slice(0,70)+".png";
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
      document.getElementById("p3-dialog-status").textContent="PNG download requested. Copy the work link separately.";
    }
    if(["copy","copy-caption","native-share"].includes(action)&&shareSession){
      const session=shareSession,input=document.getElementById(action==="copy-caption"?"p4-caption":"p3-share-url"),msg=document.getElementById("p3-dialog-status");
      try{
        if(action==="native-share"){await navigator.share({title:session.work.item.name,url:input.value});}
        else await navigator.clipboard.writeText(input.value);
        if(session.code)G.markOutgoing(storage,session.code,session.work.subject,action==="native-share"?"shared":"copied");
        if(msg.isConnected)msg.textContent=action==="native-share"?"Share sheet completed.":"Copied.";
      }catch(err){if(err.name!=="AbortError"&&msg.isConnected){input.focus();input.select();msg.textContent="Copy the selected text manually.";}}
    }
    if(action==="confirm-report"){
      const p=postMap.get(b.dataset.post),m=p?.media.find(m=>m.workKey===b.dataset.work);
      if(m&&M.report(storage,m,document.getElementById("p3-report-reason").value)){dialog.close();const old=document.getElementById("p3-scroll")?.scrollTop;render();if(old!=null)document.getElementById("p3-scroll").scrollTop=old;notify("Work hidden locally. Restore it in Demo → Hidden work.");}
      else {const panel=document.getElementById("p3-dialog-inner");const message=document.createElement("p");message.setAttribute("role","alert");message.textContent="Could not save the report. Nothing was sent.";panel.append(message);}
    }
    if(!ctx)return;
    const {p,m,el}=ctx;
    if(action==="rate"){
      const result=M.vote(storage,p,m,Number(b.dataset.rating));
      if(result.ok){
        app.querySelectorAll(".p3-card").forEach(node=>{
          if(node.dataset.work!==m.workKey)return;
          const row=cardContext(node.querySelector("[data-action]"));if(row)node.querySelector(".p3-rating").innerHTML=ratingMarkup(row.p,row.m);
        });
        el.querySelector('[data-rating="'+b.dataset.rating+'"]')?.focus({preventScroll:true});
      }
      notify(result.message);
    }
    if(action==="share")share(p,m,b);
    if(action==="report")report(p,m,b);
    if(action==="zoom")modal(m.name,'<img class="p3-zoom-photo" src="'+e(m.output.src)+'" alt="'+e(m.name)+' example">',b);
    if(action==="previous"||action==="next"){
      const i=p.media.findIndex(x=>x.workKey===m.workKey)+(action==="previous"?-1:1);
      if(!p.media[i])return;
      selected.set(p.id,p.media[i].id);
      const previous=el.querySelector("video");if(previous)previous.pause();
      el.outerHTML=card(p,0,route.section==="creator");
      const next=[...app.querySelectorAll(".p3-card")].find(n=>n.dataset.post===p.id);
      if(next){const video=next.querySelector("video");if(video&&mediaObserver)mediaObserver.observe(video);next.querySelector('[data-action="'+action+'"]:not(:disabled)')?.focus({preventScroll:true});}
    }
  });
  app.addEventListener("play",ev=>{if(ev.target.tagName==="VIDEO")app.querySelectorAll("video").forEach(v=>{if(v!==ev.target)v.pause();});},true);
  app.addEventListener("error",ev=>{if(ev.target.matches(".p3-card-media img,.p3-card-media video,.p3-challenge-media img,.p3-avatar")){if(ev.target.matches(".p3-avatar")){ev.target.style.visibility="hidden";return;}const node=document.createElement("div");node.className="p3-unavailable";node.textContent="Example unavailable";ev.target.replaceWith(node);}},true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)app.querySelectorAll("video").forEach(v=>v.pause());});
  window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#/feed")&&location.hash.split("?")[0]!=="#/feed/examples")render();});
  render();
})();
