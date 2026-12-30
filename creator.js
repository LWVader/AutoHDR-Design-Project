// Creator studio: author the ordered input contract and view the actual tool-page layout.
(() => {
  "use strict";
  const app=document.getElementById("app"),kit=window.KIT;
  const M=window.AutoHDRCreator,V=window.AutoHDRToolView;
  const {escape,types,icon,media,hero,slotGuide,binaryHouse}=V;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const storage=(()=>{try{return window.localStorage;}catch{return null;}})();
  let draft, errors={}, mobileView="edit", reviewing=false, status="", previewCleanup=()=>{};
  let restored=false;
  // Session-only photos: blob URLs are never stored or sent.
  const files={photo:null,result:null};
  const versions={photo:0,result:0};
  let processing=null,fileError="";
  const isPhotoTool=()=>draft.type==="photo-models"||draft.type==="photo-presets";
  const EMBER={name:"Smoke & Ember Portrait",description:"Turns an HD photo into a dark fine-art image built from charcoal smoke and glowing embers.",prompt:`Using the uploaded photo as a strict reference transform this into a haunting, ethereal Fine-Art Portrait sculpted entirely out of Swirling Charcoal Smoke and Glowing Ember Ash.

Weave tiny, glowing orange-and-crimson fire embers and drifting flakes of charred ash along the contours of the interior image assets so the image emerges vividly from the dark haze before dissolving into wispy smoke tendrils at the edges.

Dramatic dark-fantasy studio photography shot on a 50mm lens with razor-sharp smoke wisps, glowing ember light reflections, deep chiaroscuro contrast, shallow depth of field, and ultra-sharp focus`,input:"A sharp, well-lit HD photo (1920 px or more on the long edge) with a clear subject."};
  function drop(key,label,hint){
    const f=files[key];
    return '<label class="p2-drop" data-drop="'+key+'">'+(f?'<img src="'+f.url+'" alt="'+escape(label)+'">':icon("upload"))+'<strong>'+(f?escape(f.name):label)+'</strong><span>'+(f?f.width+' × '+f.height+(Math.max(f.width,f.height)<1920?' · below HD':''):hint)+'</span><input type="file" data-file="'+key+'" aria-label="'+escape(label)+'" accept="image/jpeg,image/png,image/webp"></label>';
  }
  function studio(){
    if(!isPhotoTool())return "";
    const both=files.photo&&files.result;
    return '<section class="p2-section" aria-label="Photo and prompt"><div class="p2-section-title"><h2>Photo and prompt</h2><button type="button" class="p1-textlink" data-action="ember">Use Smoke &amp; Ember</button></div>'+
      '<div class="p2-drops">'+drop("photo","Add your HD photo","Drop or choose a JPG, PNG or WebP")+drop("result","Add the finished result","Optional, from your image generator")+'</div>'+
      '<p class="p2-error" id="p2-file-error" role="alert" '+(fileError?'':'hidden')+'>'+escape(fileError)+'</p>'+
      field("prompt","Prompt",draft.prompt,M.LIMITS.prompt,{area:true,required:false,placeholder:"Describe how the photo should change."})+
      '<div class="p2-studio-actions"><button type="button" class="p1-primary" data-action="run-preview" '+(!files.photo||processing?'disabled':'')+'>'+(processing?'Processing…':'Run local preview')+'</button><button type="button" class="p1-secondary" data-action="copy-prompt">Copy prompt</button>'+(files.photo||files.result?'<button type="button" class="p1-textlink" data-action="clear-files">Remove photos</button>':'')+'</div>'+
      (both?V.compare({inputs:[{src:files.photo.url,alt:"Your photo"}],output:{src:files.result.url,alt:"Finished result"}})+(files.result.download?'<a class="p1-secondary" download="'+escape(files.result.download)+'" href="'+escape(files.result.url)+'">Download preview</a>':''):'')+
      '<p class="p1-muted">Run a browser photo effect on your own image, or add a finished AI result to compare. Prompts are saved for future AI inference; local processing is not generative AI. Photos stay in this tab.</p></section>';
  }
  async function addFile(key,file){
    if(!Object.hasOwn(files,key))return;
    const run=++versions[key];
    const fail=message=>{if(run!==versions[key])return;fileError=message;const el=document.getElementById("p2-file-error");if(el){el.textContent=message;el.hidden=false;}};
    if(!file)return;
    if(processing){processing.abort();processing=null;renderForm();}
    if(!/^image\/(jpeg|png|webp)$/.test(file.type))return fail("Choose a JPG, PNG or WebP image.");
    if(file.size>25*1024*1024)return fail("Choose an image under 25 MB.");
    const url=URL.createObjectURL(file),img=new Image();
    try{img.src=url;await img.decode();}catch{URL.revokeObjectURL(url);return fail("That image could not be opened. Try another file.");}
    if(run!==versions[key]||!isPhotoTool()){URL.revokeObjectURL(url);return;}
    if(files[key])URL.revokeObjectURL(files[key].url);
    if(key==="photo"){versions.result++;if(files.result)URL.revokeObjectURL(files.result.url);files.result=null;}
    fileError="";invalidateReview();
    files[key]={url,name:file.name,width:img.naturalWidth,height:img.naturalHeight};
    renderForm();renderPreview();
  }
  function clearFiles(){processing?.abort();processing=null;fileError="";for(const k of Object.keys(files)){versions[k]++;if(files[k])URL.revokeObjectURL(files[k].url);files[k]=null;}}
  async function runPreview(){
    if(!files.photo||processing)return;
    const controller=new AbortController();processing=controller;const input=files.photo;
    fileError="";renderForm();
    try{
      const result=await window.AutoHDRLocal.run(M.toView(draft,kit,true),[{src:input.url,kind:"photo"}],controller.signal);
      if(processing!==controller||files.photo!==input){URL.revokeObjectURL(result.src);return;}
      if(files.result)URL.revokeObjectURL(files.result.url);
      files.result={url:result.src,name:result.label+" preview",width:Math.round(input.width*Math.min(1,2048/Math.max(input.width,input.height))),height:Math.round(input.height*Math.min(1,2048/Math.max(input.width,input.height))),download:result.name};
      notify("Local preview processed from your photo.");
    }catch(error){if(processing===controller)fileError=error.message||"Could not process this image.";}
    finally{if(processing===controller){processing=null;renderForm();renderPreview();}}
  }
  function readRoute() {
    const q=new URLSearchParams(location.hash.split("?")[1]||"");
    const published=M.listPublished(storage,kit);
    const existing=q.get("edit") && published.find(x=>x.id===q.get("edit"));
    const saved=M.readDraft(storage);
    if(existing){if(saved?.id===existing.id){restored=true;return saved;}return M.clean(existing);}
    if(saved && (!q.get("type") || saved.type===q.get("type")) && q.get("fresh")!=="1"){restored=true;return saved;}
    return M.newDraft(q.get("type"));
  }
  function opt(value,label,selected) {return '<option value="'+escape(value)+'"'+(value===selected?' selected':'')+'>'+escape(label)+'</option>';}
  function field(id,label,value,max,{area=false,required=true,placeholder=""}={}) {
    const props=' id="'+id+'" name="'+id+'" data-field="'+id+'" maxlength="'+max+'" '+(required?'required':'')+' aria-describedby="'+id+'-error" aria-invalid="'+Boolean(errors[id])+'" placeholder="'+escape(placeholder)+'"';
    return '<div class="p2-field"><label for="'+id+'">'+escape(label)+(required?' <span class="p2-required">Required</span>':' <span class="p2-optional">Optional</span>')+'</label>'+
      (area?'<textarea rows="3"'+props+'>'+escape(value)+'</textarea>':'<input type="text"'+props+' value="'+escape(value)+'">')+
      '<p class="p2-error" id="'+id+'-error" '+(errors[id]?'':'hidden')+'>'+escape(errors[id]||"")+'</p></div>';
  }
  function slotEditor(slot,i) {
    const pre="slot-"+i;
    return '<article class="p2-input-card"><div class="p2-input-head"><h3>Input '+(i+1)+'</h3><div class="p2-slot-controls"><button type="button" class="p2-icon" data-action="up" data-index="'+i+'" aria-label="Move input '+(i+1)+' up" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="p2-icon" data-action="down" data-index="'+i+'" aria-label="Move input '+(i+1)+' down" '+(i===draft.slots.length-1?'disabled':'')+'>↓</button><button type="button" class="p2-icon" data-action="remove" data-index="'+i+'" aria-label="Remove input '+(i+1)+'" '+(draft.slots.length===1?'disabled':'')+'>×</button></div></div>'+
      '<div class="p2-field"><label for="'+pre+'-kind">Input type <span class="p2-required">Required</span></label><select id="'+pre+'-kind" data-kind="'+i+'" aria-describedby="'+pre+'-kind-error">'+Object.entries(M.KINDS).map(([value,label])=>opt(value,label,slot.kind)).join("")+'</select><p class="p2-error" id="'+pre+'-kind-error" hidden></p></div>'+
      field(pre+"-name","Input name",slot.name,M.LIMITS.inputName,{placeholder:"e.g. Wide exterior shot"})+
      field(pre+"-description","What should the visitor upload?",slot.description,M.LIMITS.inputDescription,{area:true,placeholder:"Describe the composition, lighting or format needed."})+'</article>';
  }
  function exampleEditor() {
    const options=M.exampleSets(kit,draft.type);
    const current=M.selectedExample(kit,draft);
    return '<section class="p2-section"><div class="p2-section-title"><h2>Example media</h2><span class="p2-optional">Optional</span></div><p class="p1-muted">Choose a supplied input/result pair to demonstrate your tool. Applying a pair replaces the required input list with its original ordered inputs.</p><div class="p2-field"><label for="p2-example">Matched example set</label><select id="p2-example" aria-describedby="example-error">'+opt("","Choose from supplied examples",draft.exampleId)+options.map(e=>opt(e.id,e.title,e.id===draft.exampleId)).join("")+'</select><p class="p2-error" id="example-error" hidden></p></div><div class="p2-inline-actions"><button type="button" class="p1-secondary" data-action="apply-example" '+(!draft.exampleId?'disabled':'')+'>Use example’s inputs</button>'+(current?'<button type="button" class="p1-textlink" data-action="clear-example">Remove example</button>':'')+'</div>'+
      (current?'<div class="p2-example-selected"><div class="p2-example-thumb">'+media(V.isVideo(current.asset.output)?{src:current.asset.output.poster,alt:current.title}:current.asset.output)+'</div><div><strong>'+escape(current.title)+'</strong><p class="p1-muted">'+current.asset.inputs.length+' source '+(current.asset.inputs.length===1?'file':'files')+' · supplied demo media</p></div></div>':'<p class="p1-muted">Without a paired example, the demo tool can be published and run with uploaded files.</p>')+'</section>';
  }
  function localTools() {
    const records=M.listPublished(storage,kit);
    if(!records.length)return "";
    return '<section class="p2-local-list" aria-label="Your published demo tools"><h2>Your local tools</h2>'+records.map(r=>'<div class="p2-local-row"><div><strong>'+escape(r.name)+'</strong><p class="p1-muted">'+escape(types[r.type].label)+'</p></div><a href="#/create-tool?edit='+escape(r.id)+'" class="p1-textlink">Edit</a><a href="./index.html#/'+r.type+'/'+escape(r.id)+'" class="p1-secondary">Open</a></div>').join("")+'</section>';
  }
  function renderForm() {
    const root=document.getElementById("p2-form-panel");
    root.innerHTML='<form id="p2-form" novalidate><div id="p2-error-summary" class="p2-error-summary" tabindex="-1" role="alert" hidden></div>'+studio()+
      '<section class="p2-section"><div class="p2-section-title"><h2>Tool details</h2></div>'+
      '<div class="p2-field"><label for="p2-type">Tool type <span class="p2-required">Required</span></label><select id="p2-type" aria-describedby="type-error">'+Object.entries(types).map(([value,t])=>opt(value,t.label,draft.type)).join("")+'</select><p id="type-error" class="p2-error" hidden></p></div>'+
      field("name","Tool name",draft.name,M.LIMITS.name,{placeholder:"e.g. Sunlit architecture montage"})+
      field("description","Tool description",draft.description,M.LIMITS.description,{area:true,placeholder:"Tell visitors what this tool does in one clear sentence."})+
      field("creator","Creator display name",draft.creator,M.LIMITS.creator,{required:false,placeholder:"Demo creator"})+'</section>'+
      exampleEditor()+
      '<section class="p2-section"><div class="p2-section-title"><h2>Required inputs <span class="p2-count">'+draft.slots.length+'</span></h2></div><p class="p1-muted">Every input needs a name and description. Order inputs as they should appear to visitors.</p><div id="p2-slots" tabindex="-1">'+draft.slots.map(slotEditor).join("")+'</div><p id="slots-error" class="p2-error" hidden></p><button type="button" class="p1-secondary p2-add" data-action="add" '+(draft.slots.length>=M.LIMITS.slots?'disabled':'')+'>＋ Add required input</button></section>'+
      '<div class="p2-form-actions"><button type="button" class="p1-secondary" data-action="save">Save draft</button><button type="submit" class="p1-primary">'+(draft.id?"Review update":"Review & publish")+icon("arrow")+'</button></div><div id="p2-confirm-region"></div><p class="p2-status" role="status" id="p2-status">'+escape(status)+'</p><p class="p1-muted">Nothing is sent to AutoHDR. Keep addresses and client details out of descriptions.</p></form>'+localTools();
    showErrors();
    if(reviewing)renderConfirmation();
  }
  function previewSlots(tool) {
    return '<section id="p2-preview-inputs" class="p1-setup" aria-label="Tool input preview" tabindex="-1"><div class="p1-section-heading"><div><h2>What to upload</h2><p>0/'+tool.slots.length+' ready</p></div><span class="p1-demo">Demo</span></div><div class="p1-progress"><span style="width:0%"></span></div><p class="p1-muted">Match each example for the best result. Files stay on your device.</p><div class="p1-slots">'+tool.slots.map((s,i)=>'<article class="p1-slot">'+slotGuide(s,i)+'<div class="p1-slot-actions"><button class="p1-file-button" type="button" disabled>'+icon("upload")+' Choose '+(s.multiple?"photos":s.kind)+'</button><span class="p1-file-status">Required</span></div></article>').join("")+'</div><button class="p1-primary" type="button" disabled>Check inputs '+icon("arrow")+'</button><p class="p1-muted p1-center">Output: '+escape(tool.output)+' · local preview</p></section>';
  }
  function renderPreview() {
    previewCleanup();
    const tool=M.toView(draft,kit,true),root=document.getElementById("p2-preview-content");
    if(isPhotoTool()&&files.photo&&files.result){tool.featured={id:"session",inputs:[{src:files.photo.url,alt:"Your photo"}],output:{src:files.result.url,alt:"Finished result"}};if(tool.slots.length===1)tool.slots[0].example=tool.featured.inputs[0];}
    root.innerHTML='<div class="p2-preview-body"><div class="p1-top">'+binaryHouse()+'</div><div class="p2-preview-layout">'+hero(tool,{preview:true})+previewSlots(tool)+'</div><section class="p1-gallery p2-preview-examples" id="p2-preview-examples" tabindex="-1"><div class="p1-section-heading"><div><h2>More examples</h2><p>Made with <span data-preview-gallery-name>'+escape(tool.name)+'</span></p></div></div><p class="p1-muted">'+(tool.featured.output?"The paired creator example is shown above.":"No paired creator example yet.")+'</p><h3>Community examples</h3><p class="p1-muted">No published sample for this local tool yet.</p></section></div>';
    const video=root.querySelector(".p1-video-frame video"),timeline=tool.featured?.output?.timeline || [],shots=[...root.querySelectorAll("[data-cue]")];
    let frame=null,active=-1;
    function refresh(){
      if(!video||!timeline.length)return;
      const cue=video.ended||video.currentTime>=tool.featured.output.durationSeconds?timeline.at(-1):timeline.find(c=>c.startSeconds<=video.currentTime && video.currentTime<c.endSeconds);
      const index=cue?.inputIndex??-1;if(index===active)return;active=index;
      shots.forEach((b,i)=>{b.classList.toggle("is-active",i===index);b.setAttribute("aria-pressed",String(i===index));});
      const label=root.querySelector("#p1-shot-status");if(label&&index>=0)label.textContent="Shot "+(index+1)+" of "+shots.length;
    }
    function stop(){if(frame!=null&&video?.cancelVideoFrameCallback)video.cancelVideoFrameCallback(frame);frame=null;}
    function tick(){refresh();if(video&&!video.paused&&!video.ended&&video.requestVideoFrameCallback)frame=video.requestVideoFrameCallback(tick);}
    const events=["loadedmetadata","seeking","seeked","timeupdate","ended"];
    if(video){
      events.forEach(e=>video.addEventListener(e,refresh));video.addEventListener("play",tick);video.addEventListener("pause",stop);
      shots.forEach((b,i)=>b.addEventListener("click",()=>{const cue=timeline.find(c=>c.inputIndex===i);if(cue&&Number.isFinite(video.duration)){video.currentTime=cue.startSeconds;refresh();}else{const item=tool.featured.inputs[i];if(item&&!V.isVideo(item)){const dialog=document.querySelector("dialog"),image=dialog?.querySelector("img");if(image){image.src=item.src;image.alt=item.alt||"Photo";dialog.showModal();}}}}));refresh();
    }
    previewCleanup=()=>{stop();if(video){events.forEach(e=>video.removeEventListener(e,refresh));video.removeEventListener("play",tick);video.removeEventListener("pause",stop);}};
  }
  function liveText() {
    const tool=M.toView(draft,kit,true),root=document.getElementById("p2-preview-content");
    const put=(selector,value)=>{const el=root.querySelector(selector);if(el)el.textContent=value;};
    put(".p6-prompt-text",tool.generationPrompt);put("[data-preview-name]",tool.name);put("[data-preview-creator]",tool.creator);put("[data-preview-description]",tool.description);put("[data-preview-gallery-name]",tool.name);
    tool.slots.forEach((s,i)=>{put('[data-guide-name="'+i+'"]',s.name);put('[data-guide-description="'+i+'"]',s.description);});
  }
  function render() {
    document.title="Creator studio | AutoHDR";
    app.innerHTML='<div class="p2-studio p1-page"><div class="p2-top"><a class="p1-back" href="./index.html#/'+draft.type+'">'+icon("back")+' Back to models</a><button class="p1-textlink" type="button" data-action="new">New tool</button></div><header class="p2-heading"><div><h1>Publish a tool</h1><p>Describe the result and each input. Preview the page before publishing.</p></div><span class="p1-demo">Local demo</span></header><div class="p2-mobile-tabs" role="group" aria-label="Creator studio view"><button type="button" data-action="edit-view" aria-pressed="true">Edit tool</button><button type="button" data-action="preview-view" aria-pressed="false">Live preview</button></div><div class="p2-layout" data-mobile-view="edit"><section id="p2-form-panel" aria-label="Creator publishing form"></section><aside class="p2-preview" id="p2-preview-panel" aria-label="Live tool page preview"><div class="p2-preview-bar"><div><strong>Live preview</strong><span>Updates as you type</span></div><div class="p2-preview-sizes" role="group" aria-label="Preview width"><button type="button" class="p2-icon" data-action="phone" aria-pressed="true" aria-label="Phone preview">Phone</button><button type="button" class="p2-icon" data-action="wide" aria-pressed="false" aria-label="Expanded preview">Wide</button></div></div><div class="p2-preview-viewport" data-width="phone"><div id="p2-preview-content" class="p2-preview-content"></div></div><p class="p2-preview-note">Preview controls are illustrative. Open the published local tool to test uploads.</p></aside></div></div>';
    renderForm();renderPreview();switchView(mobileView,false);
  }
  function showErrors() {
    const summary=document.getElementById("p2-error-summary");
    if(!summary)return;
    const entries=Object.entries(errors).filter(([key])=>key!=="rights");
    summary.hidden=!entries.length;
    summary.innerHTML=entries.length?'<strong>Check the required fields</strong><ul>'+entries.map(([id,message])=>'<li><button type="button" data-action="focus-error" data-field-id="'+escape(id)+'">'+escape(message)+'</button></li>').join("")+'</ul>':"";
    document.querySelectorAll("#p2-form .p2-error:not(#p2-file-error)").forEach(el=>{
      const key=el.id.slice(0,-6),message=errors[key];
      el.hidden=!message;el.textContent=message||"";
      const control=document.getElementById(key==="type"?"p2-type":key==="example"?"p2-example":key);
      control?.setAttribute("aria-invalid",String(Boolean(message)));
    });
  }
  function notify(message){status=message;const node=document.getElementById("p2-status");if(node)node.textContent=message;}
  function invalidateReview(){reviewing=false;const node=document.getElementById("p2-confirm-region");if(node)node.innerHTML="";}
  function replaceStructure(slots,message) {
    const had=Boolean(draft.exampleId);
    draft=M.changeStructure(draft,slots);errors={};reviewing=false;
    notify(message+(had?" Paired example removed because the input structure changed.":""));
    renderForm();renderPreview();
  }
  function renderConfirmation() {
    const region=document.getElementById("p2-confirm-region");
    region.innerHTML='<section class="p2-confirm-box"><h3>Confirm local publication</h3><p>“'+escape(draft.name.trim())+'” will be saved as a demo tool in this browser. It will not appear in the public marketplace or feed.</p>'+(!draft.exampleId?'<p class="p2-amber">No paired sample selected. Visitors can run a local preview with their own files.</p>':'')+'<label class="p1-confirm"><input type="checkbox" id="p2-rights"> I confirm I have the right to publish this tool and any included example media.</label><p class="p1-muted">Only descriptions, prompt, input definitions and the supplied example ID are saved. Session photos remain private. No user photos or location metadata are transmitted.</p><button type="button" class="p1-primary" data-action="publish" disabled>'+ (draft.id?"Confirm local update":"Confirm demo publication")+'</button><button type="button" class="p1-textlink" data-action="cancel-review">Cancel</button></section>';
  }
  function review() {
    errors=M.check(draft,kit);showErrors();
    if(Object.keys(errors).length){invalidateReview();document.getElementById("p2-error-summary").focus();return;}
    reviewing=true;renderConfirmation();
    document.getElementById("p2-rights").focus();
  }
  function publish() {
    if(!document.getElementById("p2-rights")?.checked)return;
    try{
      const result=M.publish(storage,draft,kit,true);
      if(!result.ok){errors=result.errors;showErrors();return;}
      draft=M.clean(result.record);reviewing=false;errors={};
      history.replaceState(history.state,"","#/create-tool?edit="+encodeURIComponent(draft.id));
      // The publication was written successfully. Draft recovery is best effort.
      try {M.saveDraft(storage,draft);}catch{}
      status="Your demo tool was saved in this browser.";
      renderForm();renderPreview();
      const region=document.getElementById("p2-confirm-region");
      region.innerHTML='<section class="p2-confirm-box p2-success" tabindex="-1" id="p2-published"><h3>Tool published locally</h3><p>Open the finished tool page and test its input flow.</p><a class="p1-primary" href="./index.html#/'+draft.type+'/'+escape(draft.id)+'">Open tool page '+icon("arrow")+'</a></section>';
      region.querySelector("#p2-published").focus();
    }catch{notify("Could not save the tool in this browser. Nothing was published.");}
  }
  function switchView(value,focus=true) {
    mobileView=value;const layout=app.querySelector(".p2-layout");layout.dataset.mobileView=value;
    app.querySelector('[data-action="edit-view"]').setAttribute("aria-pressed",String(value==="edit"));
    app.querySelector('[data-action="preview-view"]').setAttribute("aria-pressed",String(value==="preview"));
    if(focus)layout.scrollIntoView({block:"start",behavior:motion.matches?"instant":"smooth"});
  }
  function scrollTarget(id) {
    const el=document.getElementById(id);el?.scrollIntoView({block:"start",behavior:motion.matches?"instant":"smooth"});el?.focus({preventScroll:true});
  }
  app.addEventListener("dragover",e=>{if(e.target.closest("[data-drop]"))e.preventDefault();});
  app.addEventListener("drop",e=>{const zone=e.target.closest("[data-drop]");if(zone){e.preventDefault();addFile(zone.dataset.drop,e.dataTransfer.files[0]);}});
  app.addEventListener("submit",e=>{if(e.target.id==="p2-form"){e.preventDefault();review();}});
  app.addEventListener("input",e=>{
    const target=e.target;
    if(target.matches("[data-field]")){
      const id=target.dataset.field;
      if(["name","description","creator","prompt"].includes(id))draft[id]=target.value;
      else{const match=id.match(/^slot-(\d+)-(name|description)$/);if(match && draft.slots[Number(match[1])])draft.slots[Number(match[1])][match[2]]=target.value;}
      invalidateReview();if(errors[id]){const next=M.check(draft,kit);if(!next[id])delete errors[id];else errors[id]=next[id];showErrors();}
      if(id==="prompt" && Boolean(document.querySelector(".p6-prompt-text"))!==Boolean(draft.prompt.trim()))renderPreview();else liveText();
      if(status)notify("");
    }
    if(target.id==="p2-rights"){const button=app.querySelector('[data-action="publish"]');if(button)button.disabled=!target.checked;}
    if(target.matches(".p1-compare input"))target.parentElement.style.setProperty("--split",target.value+"%");
  });
  app.addEventListener("change",e=>{
    const value=e.target.value;
    if(e.target.matches("[data-file]"))addFile(e.target.dataset.file,e.target.files[0]);
    if(e.target.id==="p2-type"){
      if(!Object.hasOwn(types,value))return;
      clearFiles();
      const had=Boolean(draft.exampleId);
      // Preserve authored descriptions and names. Reset only the selected pair, not fields.
      draft={...draft,type:value,exampleId:""};
      if(draft.id){draft.id="";notify("Tool type changed. This will be a new local tool.");}
      else notify(had?"Tool type changed. Choose a matching example for the new category.":"Tool type updated.");
      errors={};reviewing=false;renderForm();renderPreview();
    }
    if(e.target.matches("[data-kind]")){
      const index=Number(e.target.dataset.kind),slots=draft.slots.map((s,i)=>i===index?{...s,kind:value}:s);
      replaceStructure(slots,"Input type updated.");document.getElementById("slot-"+index+"-kind")?.focus();
    }
    if(e.target.id==="p2-example"){app.querySelector('[data-action="apply-example"]').disabled=!value;}
  });
  app.addEventListener("click",e=>{
    const button=e.target.closest("[data-action]");
    if(button){
      const action=button.dataset.action,index=Number(button.dataset.index);
      if(action==="add" && draft.slots.length<M.LIMITS.slots){replaceStructure([...draft.slots,M.newSlot()],"Required input added.");document.getElementById("slot-"+(draft.slots.length-1)+"-name").focus();}
      if(action==="remove" && draft.slots.length>1){replaceStructure(draft.slots.filter((_,i)=>i!==index),"Input removed.");document.getElementById("slot-"+Math.max(0,index-1)+"-name")?.focus();}
      if((action==="up"&&index>0)||(action==="down"&&index<draft.slots.length-1)){const next=index+(action==="up"?-1:1),slots=[...draft.slots];[slots[index],slots[next]]=[slots[next],slots[index]];replaceStructure(slots,"Input order updated.");document.getElementById("slot-"+next+"-name")?.focus();}
      if(action==="apply-example"){
        const example=M.exampleSets(kit,draft.type).find(x=>x.id===document.getElementById("p2-example").value);
        if(example){draft=M.useExample(draft,example);errors={};reviewing=false;notify("Matched demo media and ordered input descriptions applied.");renderForm();renderPreview();}
      }
      if(action==="clear-example"){draft={...draft,exampleId:""};reviewing=false;errors={};notify("Example removed. Input descriptions kept.");renderForm();renderPreview();}
      if(action==="save"){
        try{M.saveDraft(storage,draft);history.replaceState(history.state,"","#/create-tool?"+(draft.id?"edit="+encodeURIComponent(draft.id):"type="+encodeURIComponent(draft.type)));notify("Draft saved in this browser.");}catch{notify("Draft could not be saved. Browser storage may be unavailable.");}
      }
      if(action==="publish")publish();
      if(action==="run-preview")runPreview();
      if(action==="ember"){
        if((draft.prompt.trim()||draft.name.trim()||draft.description.trim())&&draft.prompt!==EMBER.prompt&&button.dataset.armed!=="1"){button.dataset.armed="1";button.textContent="Replace tool details and inputs?";return;}
        const first={...draft.slots[0],kind:"photo",name:"HD photo",description:EMBER.input};
        draft={...draft,name:EMBER.name,description:EMBER.description,prompt:EMBER.prompt,exampleId:"",slots:[first]};
        errors={};reviewing=false;notify("Smoke & Ember prompt and details added.");renderForm();renderPreview();
      }
      if(action==="copy-prompt"){
        const manual=()=>{document.getElementById("prompt").select();notify("Press Ctrl+C or Command+C to copy.");};
        if(!draft.prompt.trim())notify("Add a prompt first.");
        else if(navigator.clipboard)navigator.clipboard.writeText(draft.prompt).then(()=>{button.textContent="Copied";},manual);
        else manual();
      }
      if(action==="clear-files"){clearFiles();invalidateReview();renderForm();renderPreview();}
      if(action==="cancel-review")invalidateReview();
      if(action==="new"){clearFiles();draft=M.newDraft(draft.type);history.replaceState(history.state,"","#/create-tool?type="+encodeURIComponent(draft.type)+"&fresh=1");reviewing=false;errors={};status="New draft started. Saved tools are unchanged.";render();}
      if(action==="edit-view")switchView("edit");
      if(action==="preview-view")switchView("preview");
      if(action==="phone" || action==="wide"){
        app.querySelector(".p2-preview-viewport").dataset.width=action;
        ["phone","wide"].forEach(x=>app.querySelector('[data-action="'+x+'"]').setAttribute("aria-pressed",String(action===x)));
      }
      if(action==="start")scrollTarget("p2-preview-inputs");
      if(action==="focus-error"){
        const id=button.dataset.fieldId;document.getElementById(id==="type"?"p2-type":id==="example"?"p2-example":id==="slots"?"p2-slots":id)?.focus();
      }
    }
    if(e.target.closest("[data-preview-examples]"))scrollTarget("p2-preview-examples");
    const photo=e.target.closest(".zoom")?.querySelector("img");
    if(photo){const dialog=document.querySelector("dialog"),image=dialog?.querySelector("img");if(image){image.src=photo.src;image.alt=photo.alt;dialog.showModal();}}
  });
  app.addEventListener("error",e=>{if(e.target.tagName==="IMG"){const el=document.createElement("span");el.className="p1-unavailable";el.textContent="Example unavailable";e.target.replaceWith(el);}},true);
  app.addEventListener("play",e=>{for(const video of app.querySelectorAll("video"))if(video!==e.target&&!video.paused)video.pause();},true);
  const menu=document.querySelector(".menuBtn"),dock=document.querySelector(".phoneDock");
  function setMenu(open){menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Close menu":"Open menu");document.body.classList.toggle("menuOpen",open);app.inert=dock.inert=open;}
  menu.onclick=()=>setMenu(!app.inert);
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && app.inert){setMenu(false);menu.focus();}});
  document.querySelectorAll("[data-section]").forEach(link=>link.addEventListener("click",()=>setMenu(false)));
  window.addEventListener("hashchange",()=>{if(!location.hash.startsWith("#/create-tool"))return;clearFiles();previewCleanup();restored=false;draft=readRoute();errors={};reviewing=false;status="";render();});
  window.addEventListener("pagehide",event=>{if(!event.persisted){clearFiles();previewCleanup();}});
  draft=readRoute();status=restored?"Saved draft restored.":"";
  render();
})();
