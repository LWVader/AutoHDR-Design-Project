// Phase 1 and creator preview use the same visual primitives.
(() => {
  "use strict";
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
  function media(item, {eager=false, zoom=false, videoControls=true, priority=eager}={}) {
    if (!visual(item)) return '<div class="p1-unavailable">Example unavailable</div>';
    if (isVideo(item)) return '<video '+(videoControls?'controls ':'')+'playsinline muted preload="'+(eager || !item.poster?'metadata':'none')+'" src="'+escape(item.src)+'" '+(item.poster?'poster="'+escape(item.poster)+'"':'')+' aria-label="'+escape(item.alt || "Example video")+'"></video>';
    const img = '<img src="'+escape(item.src)+'" alt="'+escape(item.alt || "Example photo")+'" loading="'+(eager?"eager":"lazy")+'" decoding="async" '+(priority?'fetchpriority="high"':'')+'>';
    return zoom ? '<button type="button" class="zoom" aria-label="Enlarge '+escape(item.alt || "example photo")+'">'+img+'</button>' : img;
  }
  function binaryHouse() {
    return '<pre class="p1-house" aria-hidden="true">       1\n      010\n     10101\n    0101010\n   101010101\n  01010101010\n  1  01  01  1\n  0  10  10  0\n  1    01    1\n  010101010101</pre>';
  }
  function compare(example) {
    const input=example?.inputs?.[0], output=example?.output;
    if (!visual(input) || isVideo(input)) return '<div class="p1-image-frame">'+media(output,{eager:true,zoom:true})+'<span class="p1-frame-label">Result</span></div>';
    return '<div class="p1-compare"><div class="p1-compare-after">'+media(output,{eager:true})+'</div><div class="p1-compare-before">'+media(input,{eager:true,priority:false})+'</div><span class="p1-frame-label">Before</span><span class="p1-frame-label p1-after">After</span><div class="p1-divider" aria-hidden="true"><span>‹ ›</span></div><input aria-label="Compare before and after" type="range" min="0" max="100" value="50"></div>';
  }
  function showcase(example, tool) {
    const video=isVideo(example?.output);
    const thumbnails=(example?.inputs || []).filter(visual);
    return '<div class="p1-showcase">'+(video?'<div class="p1-video-frame" data-portrait="'+(tool.source?.aspect==="9:16")+'">'+media(example.output,{eager:true})+'<span class="p1-frame-label">After · video</span></div>':compare(example))+
      (video && thumbnails.length?'<div class="p1-shot-heading"><span>Before · source photos</span><span id="p1-shot-status" aria-live="off">'+thumbnails.length+' input'+(thumbnails.length>1?'s':'')+'</span></div><div class="p1-shots">'+thumbnails.map((item,i)=>'<button type="button" class="p1-shot" data-cue="'+i+'" aria-label="View input '+(i+1)+': '+escape(item.alt || "")+'">'+media(isVideo(item) && item.poster?{src:item.poster,alt:item.alt}:item,{eager:i<5,videoControls:false})+'<span>'+String(i+1).padStart(2,"0")+'</span></button>').join("")+'</div>':'')+'</div>';
  }
  function bracketGuide(frames) {
    if (!Array.isArray(frames) || frames.length !== 4) return "";
    return '<div class="p5-bracket-guide"><p><strong>RAW brackets</strong> · Same room, same angle, different exposures.</p><div class="p5-bracket-frames">'+frames.map((frame,i)=>'<figure class="'+(i===3?'p5-bracket-result':'')+'">'+media(frame)+'<figcaption>'+escape(frame.label)+'</figcaption></figure>').join("")+'</div><p><strong>JPEG alternative:</strong> upload a clear single JPEG photo or a set of photos from the same shoot. Brackets should show the same composition, not three different rooms. For this browser demo, export RAW files to JPEG or PNG first.</p><p class="p1-muted">AI-generated exposure illustration · not actual RAW files or model output.</p></div>';
  }
  function slotGuide(slot,i) {
    return '<div class="p1-slot-guide">'+(visual(slot.example)?'<div class="p1-slot-example">'+media(slot.example,{zoom:!isVideo(slot.example)})+'<span>Example</span></div>':'')+'<div><h3><span class="p1-number">'+(i+1)+'</span> <span data-guide-name="'+i+'">'+escape(slot.name)+'</span></h3><p id="slot-desc-'+i+'" data-guide-description="'+i+'">'+escape(slot.description)+'</p>'+(!visual(slot.example)?'<p class="p1-guidance">No original example was supplied for this input.</p>':'')+(slot.guidance?'<p class="p1-guidance">'+escape(slot.guidance)+'</p>':'')+'</div></div>'+bracketGuide(slot.rawGuide);
  }
  function hero(tool,{exampleHref="",preview=false}={}) {
    const count=tool.slots.length;
    const countLabel=tool.collection?"Photo collection":tool.raw && count===1?"Photo or RAW brackets":count+" required "+(count===1?"input":"inputs");
    const uploadLabel=count>1?"inputs":tool.collection||tool.slots[0]?.multiple?"photos":tool.slots[0]?.kind==="video"?"video":"photo";
    return '<section class="p1-hero" aria-label="Tool example"><header><p class="p1-byline">'+escape(types[tool.r.type].label)+' · <span data-preview-creator>'+escape(tool.creator)+'</span></p><h1 data-preview-name>'+escape(tool.name)+'</h1><p class="p1-description" data-preview-description>'+escape((tool.description || "Preview the result and choose matching inputs.").split(/\n/)[0])+'</p></header>'+showcase(tool.featured,tool)+(tool.featured?.illustrative?'<p class="p5-demo-disclosure">AI-generated illustrative before/after · not output from this model.</p>':tool.featured?.generatedExample?'<p class="p5-demo-disclosure">AI-generated example from the supplied photo. Creative artwork, not a real fire or live AutoHDR edit.</p>':'')+'<div class="p1-output-line"><span>'+escape(countLabel)+'</span><span aria-hidden="true">→</span><strong>'+escape(tool.output)+'</strong></div>'+(tool.localDraft && !tool.featured?.output?'<p class="p1-muted">No paired example supplied. Upload your own files to run a local preview.</p>':'')+'<button type="button" class="p1-primary p1-start" data-action="start">'+icon("upload")+' Upload '+uploadLabel+'</button><div class="p1-hero-footer"><span>'+(tool.localDraft?"Local demo tool · no sign-in needed":tool.featured?.illustrative?"Illustrative demo · no sign-in needed":tool.featured?.generatedExample?"AI demo · no sign-in needed":"Catalog example · no sign-in needed")+'</span>'+(preview?'<button type="button" class="p1-textlink" data-preview-examples>View examples '+icon("arrow")+'</button>':'<a data-examples href="'+escape(exampleHref)+'">View examples '+icon("arrow")+'</a>')+'</div>'+(tool.generationPrompt?'<details class="p6-creative-recipe"><summary>Creative prompt</summary><p class="p1-muted">Saved prompt for future AI processing. Local previews use browser effects, not generative AI.</p><p class="p6-prompt-text">'+escape(tool.generationPrompt)+'</p></details>':'')+'</section>';
  }
  window.AutoHDRToolView = {types,kindType,escape,isVideo,local,visual,slug,sampleId,icon,media,binaryHouse,compare,showcase,slotGuide,hero};
})();
