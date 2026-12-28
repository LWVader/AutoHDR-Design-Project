// The feed uses the existing static kit and the same trusted tool resolver as Phase 1.
(() => {
  "use strict";
  const app=document.getElementById("app"), kit=window.KIT,M=window.AutoHDRFeed,V=window.AutoHDRToolView;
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
    return {section,category,creator,range:Object.hasOwn(M.RANGES,p.get("range"))?p.get("range"):"week",division:Object.hasOwn(M.DIVISIONS,p.get("division"))?p.get("division"):"all",post:p.get("post"),media:p.get("media"),local:p.get("local")==="1",challenge:M.CHALLENGES.find(c=>c.id===p.get("challenge"))?.id};
  }
  function navigate(path,params){location.hash=href(path,params);}
  function navLink(section,label,ico,active){return '<a href="'+href(section)+'" '+(active?'aria-current="page"':'')+'>'+icon(ico)+'<span>'+label+'</span></a>';}
  function header(){
    const isFeed=Object.hasOwn(M.CATEGORIES,route.section),active=route.section;
    return '<header class="p3-header"><div class="p3-header-inner"><a class="p3-brand" href="./index.html#/video-presets"><img src="brand/autohdr.svg" width="32" height="32" alt="">AutoHDR</a><nav class="p3-mainnav" aria-label="Main"><a href="./index.html#/video-presets">Models</a><a href="./index.html#/create-tool?type=video-presets">Create tool</a><button type="button" class="p3-info" data-action="info" aria-label="About this demo">Demo</button></nav></div><nav class="p3-tabs" aria-label="Community">'+navLink("shoot","Feed","grid",isFeed)+navLink("rankings","Rankings","trophy",active==="rankings")+navLink("challenges","Challenges","spark",active==="challenges")+'</nav></header>';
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
      '<span class="p3-media-tag">'+(p.local?(p.challengeId?"Local challenge entry":"Local publication"):p.curated?"Creator example":e(V.types[m.type]?.label||"Photo"))+'</span>'+
      (p.media.length>1?'<div class="p3-media-nav" aria-label="Photoshoot media"><button data-action="previous" type="button" aria-label="Previous work" '+(idx===0?"disabled":"")+'>'+icon("back")+'</button><span>'+ (idx+1)+' / '+p.media.length+'</span><button data-action="next" type="button" aria-label="Next work" '+(idx===p.media.length-1?"disabled":"")+'>'+icon("arrow")+'</button></div>':'')+'</div>'+
      '<div class="p3-card-info"><div class="p3-card-title"><a class="p3-creator" href="'+profileHref(p.creatorId)+'">'+avatar(p)+'<span><strong>'+e(p.creator)+'</strong><small>'+e(m.name)+'</small></span></a><a class="p3-recreate" href="'+e(m.href)+'">Recreate '+icon("arrow")+'</a></div>'+
      '<div class="p3-interactions"><div class="p3-rating">'+ratingMarkup(p,m)+'</div><div class="p3-actions">'+(p.local?'<button type="button" data-action="share" aria-label="Local publication sharing information" title="Local only" class="p3-icon">'+icon("share")+'</button>':'<button type="button" data-action="share" aria-label="Share work" class="p3-icon">'+icon("share")+'</button>')+'<button type="button" data-action="report" aria-label="Report or hide work" class="p3-icon">'+icon("flag")+'</button></div></div></div></article>';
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
      (p.ranks.length?'<div class="p3-profile-ranks">'+p.ranks.map(x=>'<a href="'+href("rankings",{category:x.category,range:"all"})+'"><strong>#'+x.row.rank+'</strong><span>'+e(V.types[x.category].label)+'</span></a>').join("")+'</div>':'<p class="p3-muted">Not ranked yet.</p>')+(p.badges.length?'<div class="p3-badges">'+p.badges.map(b=>'<span>'+icon("trophy")+e(b)+'</span>').join("")+'</div>':'')+'</section><h2 class="p3-section-title">Best work</h2><div class="p3-grid p3-profile-grid">'+best.map((p,i)=>card(p,i,true)).join("")+'</div></section>';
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
    route=readRoute();selected=new Map();visible=[];
    document.title="Community | AutoHDR";
    const immersive=Object.hasOwn(M.CATEGORIES,route.section);
    document.body.className="p3-body"+(immersive?" p3-immersive":"");
    app.innerHTML='<div class="p3-shell">'+header()+'<div class="p3-view"></div><div id="p3-status" role="status" aria-live="polite"></div><dialog id="p3-dialog" aria-labelledby="p3-dialog-title"><div id="p3-dialog-inner"></div></dialog></div>';
    dialog=document.getElementById("p3-dialog");
    dialog.addEventListener("close",()=>returnFocus?.isConnected&&returnFocus.focus({preventScroll:true}));
    if(immersive)feed();else if(route.section==="rankings")rank();else if(route.section==="challenges")challenges();else if(route.section==="creator")profile();else if(route.section==="hidden")hidden();else if(route.section==="empty")document.querySelector(".p3-view").innerHTML='<section class="p3-content">'+noResults("Live feed","Explore the supplied example collection.",href("shoot"),"Populate demo feed")+'</section>';else document.querySelector(".p3-view").innerHTML='<section class="p3-content">'+noResults("Page not found","Return to the community.")+'</section>';
    window.scrollTo(0,0);
  }
  function notify(text){const n=document.getElementById("p3-status");if(!n)return;clearTimeout(statusTimer);n.textContent=text;n.classList.add("is-visible");statusTimer=setTimeout(()=>n.classList.remove("is-visible"),5000);}
  function modal(title,content,trigger){
    returnFocus=trigger||document.activeElement;
    document.getElementById("p3-dialog-inner").innerHTML='<div class="p3-dialog-top"><h2 id="p3-dialog-title">'+e(title)+'</h2><button type="button" class="p3-icon" data-action="close" aria-label="Close">'+icon("close")+'</button></div>'+content;
    dialog.showModal();
  }
  function info(trigger){modal("About the demo",'<p>Browse supplied creative work without signing in. Ratings, publications and reports stay in this browser. No accounts or real moderation service are connected.</p><div class="p3-dialog-actions"><a class="p3-filter-link" href="'+href("hidden")+'">Hidden work</a><a class="p3-filter-link" href="'+href("examples")+'">Input comparisons</a></div>',trigger);}
  function share(p,m,trigger){
    if(p.local){modal("Local publication",'<p>This work exists only in your browser and cannot be accessed by someone else.</p>',trigger);return;}
    const url=new URL(location.href);url.search="";url.hash=postHref(p,m).slice(1);
    modal("Share this work",'<p>'+e(m.name)+' · '+e(p.creator)+'</p><label for="p3-share-url">Work link</label><input id="p3-share-url" readonly value="'+e(url.href)+'"><div class="p3-dialog-actions"><button data-action="copy" type="button" class="p3-recreate">Copy link</button>'+(navigator.share?'<button data-action="native-share" type="button" class="p3-filter-link">Share</button>':'')+'</div><p id="p3-dialog-status" role="status"></p>',trigger);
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
    if(action==="copy"||action==="native-share"){
      const input=document.getElementById("p3-share-url"),msg=document.getElementById("p3-dialog-status");
      try{if(action==="native-share")await navigator.share({url:input.value});else await navigator.clipboard.writeText(input.value);msg.textContent=action==="copy"?"Link copied.":"Share sheet completed.";}catch(err){if(err.name!=="AbortError"){input.select();msg.textContent="Copy the selected link manually.";}}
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
