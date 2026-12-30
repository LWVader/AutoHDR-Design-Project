// Offline creator publishing model. Only text, ordered input schemas and trusted demo
// example IDs are persisted; user files, URLs, location metadata and identities are not.
(() => {
  "use strict";
  const {types,isVideo,visual}=window.AutoHDRToolView;
  const DRAFT_KEY="autohdr-creator-draft-v1", PUBLISHED_KEY="autohdr-creator-tools-v1";
  const LIMITS={name:80,creator:60,description:200,inputName:60,inputDescription:400,slots:24,prompt:2000};
  const KINDS={photo:"Photo",video:"Video",collection:"Photo collection"};
  const validType=type=>Object.hasOwn(types,type);
  const makeId=prefix=>prefix+(globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12));
  const text=(value,limit)=>typeof value==="string"?value.slice(0,limit):"";
  const slotId=value=>typeof value==="string" && /^slot-[a-z0-9-]+$/i.test(value)?value:makeId("slot-");
  function newSlot(kind="photo",name="",description="") {
    return {id:makeId("slot-"),kind:Object.hasOwn(KINDS,kind)?kind:"photo",name,description};
  }
  function newDraft(type="video-presets") {
    const safeType=validType(type)?type:"video-presets";
    return {id:"",type:safeType,name:"",creator:"",description:"",prompt:"",exampleId:"",slots:[newSlot(safeType==="video-templates"||safeType==="photo-models"?"collection":"photo")]};
  }
  function clean(value) {
    if(!value || typeof value!=="object")return newDraft();
    const type=validType(value.type)?value.type:"video-presets";
    const seen=new Set();
    const slots=(Array.isArray(value.slots)?value.slots:[]).slice(0,LIMITS.slots).map(s=>{
      let id=slotId(s?.id);if(seen.has(id))id=makeId("slot-");seen.add(id);
      return {id,kind:Object.hasOwn(KINDS,s?.kind)?s.kind:"photo",name:text(s?.name,LIMITS.inputName),description:text(s?.description,LIMITS.inputDescription)};
    });
    return {id:typeof value.id==="string" && /^local-[a-z0-9-]+$/i.test(value.id)?value.id:"",type,name:text(value.name,LIMITS.name),creator:text(value.creator,LIMITS.creator),description:text(value.description,LIMITS.description),prompt:text(value.prompt,LIMITS.prompt),exampleId:text(value.exampleId,180),slots:slots.length?slots:[newSlot()]};
  }
  function exampleSets(kit,type) {
    return (kit.tools || []).filter(t=>!t.comparison && t.type===type).flatMap(t=>{
      const a=t.creator, inputs=a?.inputs || [];
      if(!a?.id || !visual(a.output) || !inputs.length || inputs.some(p=>!visual(p)))return [];
      if((type.startsWith("video")!==isVideo(a.output)))return [];
      const collection=type==="video-templates" || type==="photo-models";
      if(collection ? (t.inputs?.length!==1 || inputs.some(isVideo)) : t.inputs?.length!==inputs.length)return [];
      const slotSchema=t.inputs.map((s,i)=>({
        kind:collection?"collection":isVideo(inputs[i])?"video":"photo",
        name:String(s.name||s.label||"Input "+(i+1)),
        description:String(s.description||s.instruction||"")
      }));
      return [{id:a.id,type,title:t.name,toolId:t.id,asset:a,slotSchema}];
    });
  }
  function selectedExample(kit,draft) {
    return exampleSets(kit,draft.type).find(x=>x.id===draft.exampleId) || null;
  }
  function compatible(draft,example) {
    return Boolean(example && draft.slots.length===example.slotSchema.length && draft.slots.every((s,i)=>s.kind===example.slotSchema[i].kind));
  }
  function useExample(draft,example) {
    if(!example || example.type!==draft.type)throw Error("Choose an example for this tool type.");
    return {...draft,exampleId:example.id,slots:example.slotSchema.map(s=>newSlot(s.kind,s.name,s.description))};
  }
  function changeStructure(draft,slots) {
    // Any change to slot order, count or media type invalidates the ordered input/result pair.
    return {...draft,slots,exampleId:""};
  }
  function check(draft,kit) {
    const errors={};
    const required=(field,value,label,limit)=>{
      if(typeof value!=="string" || !value.trim())errors[field]="Enter "+label+".";
      else if(value.length>limit)errors[field]="Use "+limit+" characters or fewer.";
    };
    if(!validType(draft.type))errors.type="Choose a tool type.";
    required("name",draft.name,"a tool name",LIMITS.name);
    required("description",draft.description,"a tool description",LIMITS.description);
    if(typeof draft.prompt==="string"&&draft.prompt.length>LIMITS.prompt)errors.prompt="Use "+LIMITS.prompt+" characters or fewer.";
    if(draft.creator.length>LIMITS.creator)errors.creator="Use "+LIMITS.creator+" characters or fewer.";
    if(!Array.isArray(draft.slots) || draft.slots.length<1 || draft.slots.length>LIMITS.slots)errors.slots="Add between 1 and "+LIMITS.slots+" required inputs.";
    else draft.slots.forEach((s,i)=>{
      const prefix="slot-"+i;
      if(!Object.hasOwn(KINDS,s.kind))errors[prefix+"-kind"]="Choose an input type.";
      required(prefix+"-name",s.name,"an input name",LIMITS.inputName);
      required(prefix+"-description",s.description,"a description for this input",LIMITS.inputDescription);
    });
    if(draft.exampleId && !compatible(draft,selectedExample(kit,draft)))errors.example="Choose a matching example set, or remove it.";
    return errors;
  }
  function readDraft(storage) {
    try{const value=JSON.parse(storage.getItem(DRAFT_KEY)||"null");return value?clean(value):null;}catch{return null;}
  }
  function saveDraft(storage,draft) {
    storage.setItem(DRAFT_KEY,JSON.stringify(clean(draft)));
  }
  function listPublished(storage,kit) {
    try{
      const records=JSON.parse(storage.getItem(PUBLISHED_KEY)||"[]");
      if(!Array.isArray(records))return [];
      return records.flatMap(value=>{
        if(value?.rightsConfirmed!==true)return [];
        const draft=clean(value);
        if(!draft.id || Object.keys(check(draft,kit)).length)return [];
        return [{...draft,rightsConfirmed:true,publishedAt:text(value.publishedAt,50)}];
      });
    }catch{return [];}
  }
  function publish(storage,draft,kit,rights) {
    const errors=check(draft,kit);
    if(Object.keys(errors).length)return {ok:false,errors};
    if(rights!==true)return {ok:false,errors:{rights:"Confirm that you have the right to publish this tool and its example."}};
    const cleanDraft=clean(draft);
    const record={...cleanDraft,id:cleanDraft.id || makeId("local-"),name:cleanDraft.name.trim(),creator:cleanDraft.creator.trim(),description:cleanDraft.description.trim(),slots:cleanDraft.slots.map(s=>({...s,name:s.name.trim(),description:s.description.trim()})),rightsConfirmed:true,publishedAt:new Date().toISOString()};
    // A single storage write makes the publish result atomic. A draft can be recovered separately.
    const records=listPublished(storage,kit).filter(x=>x.id!==record.id);
    storage.setItem(PUBLISHED_KEY,JSON.stringify([record,...records]));
    return {ok:true,record};
  }
  function toView(draft,kit,preview=false) {
    const example=selectedExample(kit,draft);
    const featured=compatible(draft,example)?example.asset:{id:"no-example",inputs:[],output:null};
    const collection=draft.slots.length===1 && draft.slots[0].kind==="collection" && draft.type==="video-templates";
    const raw=draft.type==="photo-models";
    const slots=draft.slots.map((s,i)=>({
      name:s.name.trim() || "Input "+(i+1),
      description:s.description.trim() || "Describe what the creator should upload.",
      kind:s.kind==="video"?"video":"photo",
      raw:raw && s.kind!=="video",
      multiple:s.kind==="collection",
      example:featured.inputs?.[i] || null
    }));
    return {r:{type:draft.type,id:draft.id||"local-preview"},name:draft.name.trim()||"Your tool name",baseName:draft.name.trim()||"Your tool name",creator:draft.creator.trim()||"Demo creator",description:draft.description.trim().replace(/\s+/g," ")||"Your tool description will appear here.",generationPrompt:draft.prompt?.trim()||"",output:types[draft.type].output,slots,featured,collection,raw:false,source:{aspect:featured.output?.aspect},curated:[],related:[],localDraft:true,preview};
  }
  function resolvePublished(kit,r,storage) {
    if(storage===undefined){try{storage=window.localStorage;}catch{return null;}}
    const record=listPublished(storage,kit).find(x=>x.id===r.id && x.type===r.type);
    if(!record)return null;
    return {...toView(record,kit),r};
  }
  window.AutoHDRCreator={KINDS,LIMITS,newSlot,newDraft,clean,exampleSets,selectedExample,compatible,useExample,changeStructure,check,readDraft,saveDraft,listPublished,publish,toView,resolvePublished};
})();
