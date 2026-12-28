// Shared detail view for marketplace tools and feed Recreate links.
// Everything stays in the browser; generated results are existing demo media.
(() => {
  "use strict";
  const app = document.getElementById("app");
  const lightbox = document.querySelector("dialog");
  const kit = window.KIT;
  const types = {
    "photo-models": {label:"Photo models", output:"Edited photo"},
    "photo-presets": {label:"Photo presets", output:"Transformed photo"},
    "video-presets": {label:"Video presets", output:"Video clip"},
    "video-templates": {label:"Video templates", output:"Property video tour"}
  };
  const kindType = {models:"photo-models", photo:"photo-presets", video:"video-presets", templates:"video-templates"};
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const isVideo = item => item?.kind === "video" || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(item?.src || "");
  const local = src => typeof src === "string" && Boolean(src) && !/^(https?:|\/\/|javascript:)/i.test(src);
  const visual = item => local(item?.src);
  const slug = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const sampleId = id => ({ "model-kasl":"kasl-balanced", "model-editorial":"editorial-moody" }[id] || id.replace(/^(model|preset|clip|film)-/,""));
  const icon = name => {
    const paths = { upload:"M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4", arrow:"m9 18 6-6-6-6", check:"m5 12 4 4 10-10", back:"m15 18-6-6 6-6", play:"m9 5 12 7-12 7z", share:"M12 15V3m-4 4 4-4 4 4M5 11v9h14v-9", download:"M12 3v13m-5-5 5 5 5-5M4 19v2h16v-2" };
    return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
  };
  const photos = kit.shoots || [];
  const shootById = new Map(photos.map(s => [s.id,s]));
  const sampleTools = kit.tools || [];
  const catalogue = kit.detailCatalog || [];
  const posts = kit.posts || [];
  const assetById = new Map();
  for (const t of sampleTools) for (const a of [t.creator,...(t.examples || [])]) if (a) assetById.set(a.id,a);
  for (const s of photos) for (const a of s.assets || []) assetById.set(a.id,a);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let current, state, videoCleanup = () => {}, timer, routeKey;
  let operation = 0;

  function route() {
    const [path, query] = location.hash.slice(2).split("?");
    const [type,id,view] = path.split("/");
    const params = new URLSearchParams(query);
    return {type,id,view,variant:Number(params.get("variant") || 0), query};
  }
  function media(item, {eager=false, zoom=false, videoControls=true}={}) {
    if (!visual(item)) return '<div class="p1-unavailable">Example unavailable</div>';
    if (isVideo(item)) return '<video '+(videoControls?'controls ':'')+'playsinline muted preload="'+(eager || !item.poster?'metadata':'none')+'" src="'+escape(item.src)+'" '+(item.poster?'poster="'+escape(item.poster)+'"':'')+' aria-label="'+escape(item.alt || "Example video")+'"></video>';
    const img = '<img src="'+escape(item.src)+'" alt="'+escape(item.alt || "Example photo")+'" loading="'+(eager?"eager":"lazy")+'" decoding="async">';
    return zoom ? '<button type="button" class="zoom" aria-label="Enlarge '+escape(item.alt || "example photo")+'">'+img+'</button>' : img;
  }
  function normalizeExample(a, variant, sample) {
    const input = (a.inputs || []).map(p => ({src:p.url,alt:p.label,kind:p.kind}));
    const before = variant?.beforeImage || a.before;
    if (a.kind !== "video" && a.kind !== "templates" && local(before))
      input.splice(0,input.length,{src:before,alt:"Original photo"});
    const movie = variant?.playSrc || a.video;
    const output = movie ? {src:movie,poster:variant?.afterImage || a.poster,alt:a.title,kind:"video"} :
      {src:variant?.afterImage || a.after || variant?.image || a.poster,alt:a.title};
    if (a.cuts?.length) output.timeline = a.cuts.map(([startSeconds,inputIndex],i) => ({startSeconds,inputIndex,endSeconds:a.cuts[i+1]?.[0] ?? Number.MAX_SAFE_INTEGER}));
    const fallback = {id:"catalog-"+a.id, inputs:input, output};
    // Preserve a matched creator's original/result pair, never mix media from different shoots.
    if (sample?.creator && (a.kind === "video" || !input.length || !visual(output))) return sample.creator;
    if (!input.length && a.showcasePairs?.length) return a.showcasePairs[0];
    return fallback;
  }
  function resolve(r) {
    const qs = new URLSearchParams(location.search);
    const catalog = catalogue.find(a => kindType[a.kind] === r.type && (a.id === r.id || slug(a.title) === r.id));
    const exactSample = sampleTools.find(t => t.type === r.type && t.id === r.id);
    const sample = exactSample || sampleTools.find(t => t.type === r.type && (t.id === sampleId(r.id || "") || (catalog && slug(t.name) === slug(catalog.title))));
    // Exact sample ids from the feed are authoritative, especially for featured work.
    const sampleRoute = Boolean(exactSample && (!catalog || qs.has("sample")));
    if (!catalog && !sample) return null;
    const variant = catalog?.variants?.[r.variant] || catalog?.variants?.[0];
    const source = sampleRoute ? sample : catalog;
    const name = sampleRoute ? sample.name : variant?.title || catalog.title;
    let featured = sampleRoute ? sample.creator || sample.examples?.[0] : normalizeExample(catalog,variant,sample);
    const requested = qs.get("example");
    const selected = requested && assetById.get(requested);
    if (selected && sample && selected.toolId === sample.id) featured = selected;
    const inputs = featured?.inputs || [];
    const collection = r.type === "video-templates";
    const raw = r.type === "photo-models" && (catalog ? catalog.inputMode === "raw" : true);
    const ports = sampleRoute ? sample.inputs : catalog.ports?.length ? catalog.ports : null;
    const slots = (ports?.length ? ports : [{name:collection?"Listing photos":raw?"Property photos":"Photo", description:catalog?.requirements?.join(" ") || sample?.inputs?.[0]?.description || (collection?"Choose a mixture of clear interior and exterior views from one listing.":"Choose a clear property photo."), kind:"photo"}])
      .map((p,i) => ({
        name:p.name || p.label || "Input "+(i+1),
        description:p.description || p.instruction || "Choose a matching input.",
        kind:p.kind || (isVideo(inputs[i])?"video":"photo"),
        multiple:collection || raw,
        example:inputs[i] || null
      }));
    // The two window slots have the same creator description; make the distinction actionable.
    if (slots.length===5 && r.id.includes("five-shot")) {
      slots[1].guidance="Use the first wide window composition.";
      slots[2].guidance="Choose a different angle of the same room, not the first photo again.";
    }
    const sampleIdValue = sample?.id;
    const related = new Map();
    if (sampleIdValue) {
      for (const p of posts) {
        const items = p.type === "shoot" ? shootById.get(p.shootId)?.assets || [] : [assetById.get(p.assetId)];
        for (const a of items) if (a?.toolId === sampleIdValue && visual(a.output) && a.id !== featured?.id && !related.has(a.id))
          related.set(a.id,{asset:a,author:p.author || shootById.get(a.shootId)?.author || "Demo creator"});
      }
    }
    const catalogId = catalog?.id || catalogue.find(a=>kindType[a.kind]===r.type && sampleId(a.id)===sample?.id)?.id;
    const seenOutputs = new Set([featured?.output?.src,...[...related.values()].map(x=>x.asset.output.src)].filter(Boolean).map(x=>x.replace(/^\.\//,"")));
    for (const row of kit.detailFeedExamples || []) {
      const output = row.asset?.output?.src;
      if ((row.toolId===catalogId || row.toolId===sampleIdValue) && visual(row.asset.output) && !seenOutputs.has(output.replace(/^\.\//,""))) {
        related.set("stock-"+row.asset.id,row);seenOutputs.add(output.replace(/^\.\//,""));
      }
    }
    const curated = (catalog?.showcasePairs || []).filter(a=>a.id!==featured?.id).map(asset=>({asset,author:"Creator example"}));
    if (sample) for (const a of [sample.creator,...(sample.examples || [])]) {
      if (a && a.id !== featured?.id && !related.has(a.id) && !curated.some(x=>x.asset.id===a.id) && visual(a.output)) curated.push({asset:a,author:shootById.get(a.shootId)?.author || "Catalog example"});
    }
    // Catalog-only variant galleries often provide output-only images. Do not imply a before pair.
    if (!sampleRoute && variant) for (const [i,ex] of (variant.examples || []).entries()) {
      if (!visual({src:ex.image}) || ex.image === featured?.output?.src) continue;
      curated.push({asset:{id:"variant-"+i,inputs:ex.rawImage?[{src:ex.rawImage,alt:"Original photo"}]:[],output:{src:ex.image,alt:name+" output"}},author:"Catalog example"});
    }
    return {r,name,baseName:catalog?.title || sample?.name || name,description:sampleRoute?sample.description:variant?.text || catalog.summary || sample?.description || (catalog.id==="preset-midnight-in-aspen"?"Re-edit an interior with large windows, mountain views and visible sky.":"Transform a photo using the supplied preset."),creator:catalog?.creator || (featured?.shootId && shootById.get(featured.shootId)?.author) || "AutoHDR",featured,slots,collection,raw,curated,related:[...related.values()],source,output:types[r.type].output,sampleId:sampleIdValue};
  }
  function href(view="") {
    const q=current.r.query?"?"+current.r.query:"";
    return "#/"+current.r.type+"/"+current.r.id+(view?"/"+view:"")+q;
  }
  function fileName(item) {return item.name || item.alt || "Sample photo";}
  function initialState() {return {files:current.slots.map(()=>[]),errors:current.slots.map(()=>""),pending:new Set(),stage:"upload",message:"",published:false};}
  function clearFiles() {
    state?.files.flat().forEach(f=>{if(f.objectUrl) URL.revokeObjectURL(f.src);});
  }
  function scrollToSection(id) {
    const el=document.getElementById(id);
    el?.scrollIntoView({block:"start",behavior:motion.matches?"instant":"smooth"});
    el?.focus({preventScroll:true});
  }
  function binaryHouse() {
    return '<pre class="p1-house" aria-hidden="true">       1\n      010\n     10101\n    0101010\n   101010101\n  01010101010\n  1  01  01  1\n  0  10  10  0\n  1    01    1\n  010101010101</pre>';
  }
  function compare(example) {
    const input=example?.inputs?.[0], output=example?.output;
    if (!visual(input) || isVideo(input)) return '<div class="p1-image-frame">'+media(output,{eager:true,zoom:true})+'<span class="p1-frame-label">Result</span></div>';
    return '<div class="p1-compare"><div class="p1-compare-after">'+media(output,{eager:true})+'</div><div class="p1-compare-before">'+media(input,{eager:true})+'</div><span class="p1-frame-label">Before</span><span class="p1-frame-label p1-after">After</span><div class="p1-divider" aria-hidden="true"><span>‹ ›</span></div><input aria-label="Compare before and after" type="range" min="0" max="100" value="50"></div>';
  }
  function showcase(example) {
    const video=isVideo(example?.output);
    const thumbnails=(example?.inputs || []).filter(visual);
    return '<div class="p1-showcase">'+(video?'<div class="p1-video-frame" data-portrait="'+(current.source.aspect==="9:16")+'">'+media(example.output,{eager:true})+'<span class="p1-frame-label">After · video</span></div>':compare(example))+
      (video && thumbnails.length?'<div class="p1-shot-heading"><span>Before · source photos</span><span id="p1-shot-status" aria-live="off">'+thumbnails.length+' input'+(thumbnails.length>1?'s':'')+'</span></div><div class="p1-shots">'+thumbnails.map((item,i)=>'<button type="button" class="p1-shot" data-cue="'+i+'" aria-label="View input '+(i+1)+': '+escape(item.alt || "")+'">'+media(isVideo(item) && item.poster?{src:item.poster,alt:item.alt}:item,{eager:i<5,videoControls:false})+'<span>'+String(i+1).padStart(2,"0")+'</span></button>').join("")+'</div>':'')+'</div>';
  }
  function galleryCard(entry) {
    const a=entry.asset;
    return '<article class="p1-example"><div class="p1-example-media">'+(isVideo(a.output)?media(a.output):media(a.output,{zoom:true}))+'</div><div class="p1-example-caption"><strong>'+escape(entry.author)+'</strong><span>'+escape(isVideo(a.output)?"Video":"Photo")+'</span></div>'+
      (a.inputs?.length?'<details><summary>See original input'+(a.inputs.length>1?'s':'')+'</summary><div class="p1-gallery-inputs">'+a.inputs.filter(visual).map(x=>media(x,{zoom:true})).join("")+'</div></details>':'')+'</article>';
  }
  function galleries() {
    return '<section class="p1-gallery" id="tool-examples" tabindex="-1"><div class="p1-section-heading"><div><h2>More examples</h2><p>Made with '+escape(current.baseName)+'</p></div><a class="p1-textlink" href="./index.html#/feed/'+current.r.type+'">Browse feed '+icon("arrow")+'</a></div>'+
      '<div class="p1-gallery-group"><h3>Curated examples</h3><div class="p1-gallery-grid">'+(current.curated.slice(0,18).map(galleryCard).join("") || '<p class="p1-muted">The creator example above is the available curated example.</p>')+'</div>'+(current.curated.length>18?'<button class="p1-secondary" data-action="more-curated">Show all '+current.curated.length+' curated examples</button>':'')+'</div>'+
      '<div class="p1-gallery-group"><h3>Community examples <small>Sample feed</small></h3><div class="p1-gallery-grid">'+(current.related.slice(0,24).map(galleryCard).join("") || '<p class="p1-muted">No published sample for this exact tool yet.</p>')+'</div>'+(current.related.length>24?'<button class="p1-secondary" data-action="more">Show all '+current.related.length+' community examples</button>':'')+'</div></section>';
  }
  function render() {
    const r=route();
    const key=r.type+"/"+r.id+"?"+(r.query||"");
    if (!types[r.type]) return;
    if (key===routeKey && current) {
      if (r.view==="outputs") scrollToSection("tool-examples");
      else if (current.r.view==="outputs") window.scrollTo(0,0);
      current.r=r;
      return;
    }
    operation++;
    clearTimeout(timer);
    videoCleanup();
    clearFiles();
    current=resolve(r);
    routeKey=key;
    if (!current) {
      app.innerHTML='<main class="p1-page"><h1>Tool not found</h1><a href="./index.html#/'+escape(r.type)+'">Back to '+escape(types[r.type].label)+'</a></main>';
      return;
    }
    state=initialState();
    document.title=current.name+" | AutoHDR";
    const count=current.slots.length;
    const countLabel=current.collection?"Photo collection":current.raw?"Photo or RAW brackets":count+" required "+(count===1?"input":"inputs");
    app.innerHTML='<div class="p1-page"><div class="p1-top"><a class="p1-back" href="./index.html#/'+r.type+'">'+icon("back")+' '+types[r.type].label+'</a>'+binaryHouse()+'</div><div class="p1-layout"><section class="p1-hero" aria-label="Tool example"><header><p class="p1-byline">'+escape(types[r.type].label)+' · '+escape(current.creator)+'</p><h1>'+escape(current.name)+'</h1><p class="p1-description">'+escape((current.description || "Preview the result and choose matching inputs.").split(/\n/)[0])+'</p></header>'+showcase(current.featured)+'<div class="p1-output-line"><span>'+escape(countLabel)+'</span><span aria-hidden="true">→</span><strong>'+escape(current.output)+'</strong></div><button type="button" class="p1-primary p1-start" data-action="start">'+icon("upload")+' Upload '+(current.collection?"photos":count>1?"inputs":"photo")+'</button><div class="p1-hero-footer"><span>Creator example · no sign-in needed</span><a data-examples href="'+escape(href("outputs"))+'">View examples '+icon("arrow")+'</a></div></section><section id="tool-upload" class="p1-setup" aria-label="Upload and generate" tabindex="-1"></section></div>'+galleries()+'</div>';
    renderSetup();
    syncVideo();
    window.scrollTo(0,0);
    if (r.view==="outputs") requestAnimationFrame(()=>scrollToSection("tool-examples"));
  }
  function accept(slot) {
    return slot.kind==="video"?"video/mp4,video/webm,video/quicktime,.mov,.m4v":
      current.raw?"image/jpeg,image/png,image/webp,image/avif,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2":"image/jpeg,image/png,image/webp,image/avif";
  }
  function slotMarkup(slot,i) {
    const files=state.files[i], error=state.errors[i], pending=state.pending.has(i);
    return '<article class="p1-slot'+(error?' p1-invalid':'')+'" data-slot="'+i+'"><div class="p1-slot-guide">'+(visual(slot.example)?'<div class="p1-slot-example">'+media(slot.example,{zoom:!isVideo(slot.example)})+'<span>Example</span></div>':'')+'<div><h3><span class="p1-number">'+(i+1)+'</span> '+escape(slot.name)+'</h3><p id="slot-desc-'+i+'">'+escape(slot.description)+'</p>'+(!visual(slot.example)?'<p class="p1-guidance">No original example was supplied for this input.</p>':'')+(slot.guidance?'<p class="p1-guidance">'+escape(slot.guidance)+'</p>':'')+'</div></div>'+
      '<div class="p1-slot-actions"><label class="p1-file-button" for="p1-file-'+i+'">'+icon("upload")+' '+(files.length?"Replace":"Choose "+(slot.multiple?"photos":slot.kind))+'</label><input id="p1-file-'+i+'" data-file="'+i+'" type="file" accept="'+accept(slot)+'" '+(slot.multiple?"multiple ":"")+'aria-label="Upload '+escape(slot.name)+'" aria-describedby="slot-desc-'+i+' slot-error-'+i+'" aria-invalid="'+Boolean(error)+'"><span class="p1-file-status">'+(pending?"Checking…":files.length?icon("check")+' '+files.length+' ready':"Required")+'</span></div>'+
      (files.length?'<div class="p1-chosen">'+files.map((f,j)=>'<div class="p1-file-chip">'+(f.src && !isVideo(f)?media(f):'<span class="p1-file-symbol">'+(f.kind==="video"?"Video":"RAW")+'</span>')+'<span>'+escape(fileName(f))+'</span><button type="button" class="p1-remove" data-remove="'+i+':'+j+'" aria-label="Remove '+escape(fileName(f))+'">×</button></div>').join("")+'</div>':'')+
      '<p class="p1-error" id="slot-error-'+i+'" '+(error?'role="alert"':'hidden')+'>'+escape(error)+'</p></article>';
  }
  function renderSetup(focusId) {
    const box=document.getElementById("tool-upload");
    if (!box) return;
    const ready=state.files.filter(f=>f.length).length;
    const progress=ready+"/"+current.slots.length+" ready";
    if (state.stage==="loading") {
      box.innerHTML='<div class="p1-state" role="status"><div class="p1-spinner"></div><h2>Generating demo result</h2><p>Preparing the supplied example. Your photos stay on this device.</p><button class="p1-secondary" data-action="cancel">Cancel</button></div>';
    } else if (state.stage==="result") {
      box.innerHTML='<div class="p1-state p1-result"><div class="p1-section-heading"><h2 tabindex="-1" id="p1-result-title">Your demo result</h2><span class="p1-demo">Demo</span></div><p class="p1-muted">This is the matching supplied example, not an AI edit of your upload.</p><div class="p1-result-media">'+media(current.featured?.output,{zoom:true,eager:true})+'</div><a class="p1-primary" download href="'+escape(current.featured.output.src)+'">'+icon("download")+' Download example</a><div class="p1-result-actions"><button class="p1-secondary" data-action="publish">'+(state.published?"Publication saved locally":"Publish demo")+'</button><button class="p1-secondary" data-action="share">'+icon("share")+' Share tool</button></div><div id="p1-publish"></div><p role="status" class="p1-status">'+escape(state.message)+'</p><button class="p1-textlink" data-action="edit">Edit inputs</button></div>';
    } else if (state.stage==="review") {
      box.innerHTML='<div class="p1-state"><h2 id="p1-review-title" tabindex="-1">Check your inputs</h2><p class="p1-muted">Confirm each image matches the creator’s guidance. This demo checks file types, not photo content.</p><div class="p1-review-list">'+current.slots.map((s,i)=>'<div><div class="p1-review-thumbnail">'+(state.files[i][0]?.src && !isVideo(state.files[i][0])?media(state.files[i][0]):'<span>'+icon("check")+'</span>')+'</div><div><strong>'+escape(s.name)+'</strong><p>'+escape(state.files[i].length>1?state.files[i].length+" files":fileName(state.files[i][0]))+'</p><small>'+escape(s.guidance || s.description)+'</small></div></div>').join("")+'</div><label class="p1-confirm"><input type="checkbox" id="p1-confirm"> My inputs match these requirements.</label><button class="p1-primary" data-action="generate" disabled>Generate demo '+icon("arrow")+'</button><button class="p1-textlink" data-action="edit">Change inputs</button><p class="p1-status" role="status">'+escape(state.message)+'</p></div>';
    } else {
      box.innerHTML='<div class="p1-section-heading"><div><h2>What to upload</h2><p>'+escape(progress)+'</p></div><span class="p1-demo">Demo</span></div><div class="p1-progress" role="progressbar" aria-label="Inputs ready" aria-valuemin="0" aria-valuemax="'+current.slots.length+'" aria-valuenow="'+ready+'"><span style="width:'+(ready/current.slots.length*100)+'%"></span></div><p class="p1-muted">'+(current.collection?"Select photos from the same property.":"Match each example for the best result.")+' Files stay on your device.</p><div class="p1-slots">'+current.slots.map(slotMarkup).join("")+'</div>'+(current.slots.every(s=>visual(s.example))?'<button class="p1-secondary p1-sample" data-action="samples">Use creator’s sample inputs</button>':'')+'<div class="p1-status" id="p1-errors" tabindex="-1" role="status">'+escape(state.message)+'</div><button class="p1-primary" data-action="review" '+(state.pending.size?"disabled":"")+'>Check inputs '+icon("arrow")+'</button><p class="p1-muted p1-center">Output: '+escape(current.output)+' · simulated generation</p>';
    }
    if (focusId) document.getElementById(focusId)?.focus({preventScroll:true});
  }
  function syncVideo() {
    const root=app.querySelector(".p1-showcase"), v=root?.querySelector(".p1-video-frame video");
    const example=current.featured, timeline=example?.output?.timeline || [];
    const shots=[...root.querySelectorAll("[data-cue]")];
    if (!v || !shots.length) return;
    let frame=null, active=-1;
    function refresh() {
      if (!timeline.length) return;
      const t=v.currentTime;
      const cue=v.ended || t>=example.output.durationSeconds ? timeline.at(-1) : timeline.find(c=>c.startSeconds<=t && t<c.endSeconds);
      const index=cue?.inputIndex ?? -1;
      if(index===active)return;
      active=index;
      shots.forEach((b,i)=>{b.classList.toggle("is-active",i===index);b.setAttribute("aria-pressed",String(i===index));});
      const status=document.getElementById("p1-shot-status");
      if(status && index>=0)status.textContent="Shot "+(index+1)+" of "+shots.length;
      if(index>=0 && shots[index] && v.matches("video") && !motion.matches) {
        const strip=shots[index].parentElement, target=shots[index];
        if(target.offsetLeft<strip.scrollLeft || target.offsetLeft+target.offsetWidth>strip.scrollLeft+strip.clientWidth)
          strip.scrollLeft=target.offsetLeft-strip.offsetLeft;
      }
    }
    function cancelFrame(){if(frame!==null && v.cancelVideoFrameCallback)v.cancelVideoFrameCallback(frame);frame=null;}
    function tick(){refresh();if(!v.paused && !v.ended && v.requestVideoFrameCallback)frame=v.requestVideoFrameCallback(tick);}
    function play(){cancelFrame();tick();}
    const events=["loadedmetadata","seeking","seeked","timeupdate","ended"];
    events.forEach(e=>v.addEventListener(e,refresh));v.addEventListener("play",play);v.addEventListener("pause",cancelFrame);
    shots.forEach((b,i)=>b.addEventListener("click",()=>{
      const cue=timeline.find(c=>c.inputIndex===i);
      if(cue && Number.isFinite(v.duration)){v.currentTime=cue.startSeconds;refresh();}
      else {const item=example.inputs[i];if(item && !isVideo(item))openPhoto(item);}
    }));
    refresh();
    videoCleanup=()=>{cancelFrame();events.forEach(e=>v.removeEventListener(e,refresh));v.removeEventListener("play",play);v.removeEventListener("pause",cancelFrame);};
  }
  function openPhoto(item) {
    const img=lightbox.querySelector("img");img.src=item.src;img.alt=item.alt || "Photo";lightbox.showModal();
  }
  const rawExt=/\.(dng|cr2|cr3|nef|arw|raf|orf|rw2)$/i;
  async function validateFile(file,slot) {
    if (!file.size) throw Error("This file is empty. Choose a different file.");
    if (file.size>100*1024*1024) throw Error("Choose a file smaller than 100 MB for this demo.");
    if (current.raw && rawExt.test(file.name)) return {name:file.name,kind:"raw",signature:file.name+":"+file.size+":"+file.lastModified};
    const allowed=slot.kind==="video"?/^(video\/(mp4|webm|quicktime|x-m4v))$/:/^image\/(jpeg|png|webp|avif)$/;
    if (!allowed.test(file.type)) throw Error(slot.kind==="video"?"Choose an MP4, WebM or MOV video.":"Choose a JPEG, PNG, WebP or AVIF photo"+(current.raw?" or supported RAW file.":"."));
    const src=URL.createObjectURL(file);
    try{
      if(slot.kind==="video") await new Promise((res,rej)=>{
        const v=document.createElement("video");const timeout=setTimeout(()=>done(false),5000);
        function done(ok){clearTimeout(timeout);v.removeAttribute("src");v.load();ok?res():rej(Error("This video cannot be opened in your browser."));}
        v.onloadedmetadata=()=>done(true);v.onerror=()=>done(false);v.src=src;v.preload="metadata";
      });
      else await new Promise((res,rej)=>{const img=new Image();img.onload=()=>res();img.onerror=()=>rej(Error("This photo cannot be opened. Choose another file."));img.src=src;});
    }catch(err){URL.revokeObjectURL(src);throw err;}
    return {src,name:file.name,alt:file.name,kind:slot.kind,objectUrl:true,signature:file.name+":"+file.size+":"+file.lastModified};
  }
  function updateSlot(i,files) {
    state.files[i].forEach(f=>{if(f.objectUrl) URL.revokeObjectURL(f.src);});state.files[i]=files;state.stage="upload";state.published=false;
  }
  async function chooseFiles(i,files) {
    if (!files.length || state.stage!=="upload" || state.pending.has(i)) return;
    const run=operation, prev=state;
    state.pending.add(i);state.errors[i]="";renderSetup();
    const accepted=[];
    try{
      for(const file of files.slice(0,current.slots[i].multiple?100:1)){
        const entry=await validateFile(file,current.slots[i]);accepted.push(entry);
        if(run!==operation)throw Error("Tool changed.");
        if(state.files.some((list,k)=>k!==i && list.some(f=>f.signature===entry.signature)) || accepted.slice(0,-1).some(f=>f.signature===entry.signature))
          throw Error("That file is already selected. Use a different photo.");
      }
      updateSlot(i,accepted);
    }catch(err){accepted.forEach(f=>{if(f.objectUrl)URL.revokeObjectURL(f.src);});if(run===operation)state.errors[i]=err.message;}
    finally{if(run===operation && state===prev){state.pending.delete(i);renderSetup("p1-file-"+i);}}
  }
  function samples() {
    operation++;
    state.pending.clear();
    current.slots.forEach((slot,i)=>{
      const items=slot.multiple?current.featured.inputs:[slot.example];
      updateSlot(i,items.filter(visual).map(item=>({...item,name:item.alt || slot.name,signature:item.src})));
      state.errors[i]="";
    });
    state.message="Creator’s sample inputs selected.";renderSetup();
  }
  function review() {
    state.message="";
    state.errors=state.errors.map((e,i)=>state.files[i].length?e:e || "Choose the required input.");
    if(state.errors.some(Boolean)){
      state.message="Check the highlighted input"+(state.errors.filter(Boolean).length>1?"s":"")+" before continuing.";renderSetup("p1-errors");return;
    }
    state.stage="review";renderSetup("p1-review-title");
  }
  function generate() {
    if(!document.getElementById("p1-confirm")?.checked)return;
    if(!visual(current.featured?.output)){state.message="No supplied output is available for this tool.";renderSetup("p1-review-title");return;}
    state.stage="loading";state.message="";renderSetup();
    const run=operation;
    // Ensure the offline result actually exists before bringing up result actions.
    timer=setTimeout(()=>{
      if(run!==operation || state.stage!=="loading")return;
      const output=current.featured.output;
      const element=document.createElement(isVideo(output)?"video":"img");
      const timeout=setTimeout(()=>finish(false),8000);
      let finished=false;
      function finish(ok){
        if(finished)return;finished=true;clearTimeout(timeout);
        element.onerror=null;element.onload=null;element.onloadedmetadata=null;
        if(run!==operation || state.stage!=="loading")return;
        state.stage=ok?"result":"review";state.message=ok?"":"The supplied result could not be opened. Try generating again.";
        renderSetup(ok?"p1-result-title":"p1-review-title");
      }
      if(isVideo(output)){element.preload="metadata";element.onloadedmetadata=()=>finish(true);}
      else element.onload=()=>finish(true);
      element.onerror=()=>finish(false);element.src=output.src;
    },motion.matches?150:650);
  }
  function showPublish() {
    const region=document.getElementById("p1-publish");
    if(state.published){region.innerHTML='<p class="p1-muted">Saved in this browser only. Nothing has been posted publicly.</p>';return;}
    region.innerHTML='<div class="p1-publish-box"><h3>Publish to demo feed</h3><p>Only the supplied example will be saved locally. Your uploaded files and location information are not shared.</p><label class="p1-confirm"><input id="p1-rights" type="checkbox"> I confirm I have the right to share this work.</label><button class="p1-primary" data-action="confirm-publish" disabled>Confirm demo publication</button><button class="p1-textlink" data-action="close-publish">Cancel</button></div>';
    document.getElementById("p1-rights").focus();
  }
  function confirmPublish() {
    if(!document.getElementById("p1-rights")?.checked)return;
    // No filenames, private inputs, EXIF or location are persisted.
    try{
      const key="autohdr-demo-publications-v1";
      const existing=JSON.parse(localStorage.getItem(key)||"[]");
      const record={toolId:current.sampleId || current.r.id,type:current.r.type,exampleId:current.featured.id,createdAt:new Date().toISOString(),rightsConfirmed:true};
      localStorage.setItem(key,JSON.stringify([...existing.filter(x=>x.toolId!==record.toolId || x.exampleId!==record.exampleId),record]));
      state.published=true;state.message="Demo publication saved locally. Not visible in the live feed.";
    }catch{state.message="Browser storage is unavailable. Nothing was published.";}
    renderSetup();
  }
  async function share() {
    const url=new URL(location.href);url.hash=href().slice(1);
    try{
      if(navigator.share){await navigator.share({title:current.name,text:"Try this AutoHDR demo tool",url:url.href});state.message="Tool link shared.";}
      else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);state.message="Tool link copied.";}
      else throw Error("Clipboard unavailable");
    }catch(error){if(error.name==="AbortError")return;state.message="Copy this tool link: "+url.href;}
    renderSetup();
  }
  app.addEventListener("click",event=>{
    const action=event.target.closest("[data-action]")?.dataset.action;
    const removal=event.target.closest("[data-remove]");
    if(removal){const [i,j]=removal.dataset.remove.split(":").map(Number);const f=state.files[i].splice(j,1)[0];if(f.objectUrl)URL.revokeObjectURL(f.src);state.errors[i]="";renderSetup("p1-file-"+i);return;}
    if(action){
      if(action==="start"){scrollToSection("tool-upload");}
      if(action==="samples")samples();
      if(action==="review")review();
      if(action==="generate")generate();
      if(action==="cancel"){operation++;clearTimeout(timer);state.stage="review";renderSetup("p1-review-title");}
      if(action==="edit"){state.stage="upload";state.message="";renderSetup();scrollToSection("tool-upload");}
      if(action==="publish")showPublish();
      if(action==="confirm-publish")confirmPublish();
      if(action==="close-publish")document.getElementById("p1-publish").innerHTML="";
      if(action==="share")share();
      if(action==="more" || action==="more-curated"){const grid=event.target.closest(".p1-gallery-group").querySelector(".p1-gallery-grid");const entries=action==="more"?current.related.slice(24):current.curated.slice(18);grid.insertAdjacentHTML("beforeend",entries.map(galleryCard).join(""));event.target.remove();}
      return;
    }
    const photo=event.target.closest(".zoom")?.querySelector("img");
    if(photo)openPhoto({src:photo.src,alt:photo.alt});
    if(event.target.closest("[data-examples]") && location.hash===href("outputs"))scrollToSection("tool-examples");
  });
  app.addEventListener("input",event=>{
    if(event.target.matches(".p1-compare input"))event.target.parentElement.style.setProperty("--split",event.target.value+"%");
    if(event.target.id==="p1-confirm")app.querySelector('[data-action="generate"]').disabled=!event.target.checked;
    if(event.target.id==="p1-rights")app.querySelector('[data-action="confirm-publish"]').disabled=!event.target.checked;
  });
  app.addEventListener("change",event=>{
    if(event.target.matches("[data-file]"))chooseFiles(Number(event.target.dataset.file),[...event.target.files]);
  });
  app.addEventListener("dragover",event=>{if(event.target.closest("[data-slot]")){event.preventDefault();event.dataTransfer.dropEffect="copy";}});
  app.addEventListener("drop",event=>{event.preventDefault();const slot=event.target.closest("[data-slot]");if(slot)chooseFiles(Number(slot.dataset.slot),[...event.dataTransfer.files]);});
  document.addEventListener("dragover",e=>e.preventDefault());
  document.addEventListener("drop",e=>e.preventDefault());
  app.addEventListener("play",event=>{for(const v of app.querySelectorAll("video"))if(v!==event.target && !v.paused)v.pause();},true);
  // Fail visibly instead of presenting a broken photo as a valid example.
  app.addEventListener("error",event=>{
    if(event.target.tagName==="IMG" && !event.target.closest(".p1-file-chip")){
      const img=event.target;const unavailable=document.createElement("span");unavailable.className="p1-unavailable";unavailable.textContent="Example unavailable";img.replaceWith(unavailable);
    }
  },true);
  lightbox.addEventListener("click",e=>{if(e.target===lightbox)lightbox.close();});
  const menu=document.querySelector(".menuBtn"),dock=document.querySelector(".phoneDock");
  function setMenu(open){menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Close menu":"Open menu");document.body.classList.toggle("menuOpen",open);app.inert=dock.inert=open;}
  menu.onclick=()=>setMenu(!app.inert);
  document.querySelectorAll("[data-section]").forEach(link=>link.addEventListener("click",()=>setMenu(false)));
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && app.inert){setMenu(false);menu.focus();}});
  matchMedia("(min-width:1194px)").addEventListener("change",()=>setMenu(false));
  window.addEventListener("hashchange",()=>{setMenu(false);if(lightbox.open)lightbox.close();render();});
  window.addEventListener("pagehide",event=>{if(!event.persisted){clearTimeout(timer);clearFiles();videoCleanup();}});
  render();
})();
