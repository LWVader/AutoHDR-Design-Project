// Phase 4: validated work deep links and consent-based, browser-only invitations.
// Never serialize user photos, private tool definitions, locations, or free-form creator names.
(() => {
  "use strict";
  const KEY="autohdr-growth-v1", CODE=/^ah-[a-f0-9]{24}$/;
  const ID=/^[a-z0-9._:-]{1,180}$/i;
  const types=window.AutoHDRToolView.types;
  const validId=x=>typeof x==="string"&&ID.test(x);
  const validCode=x=>typeof x==="string"&&CODE.test(x);
  const normalPath=x=>typeof x==="string"?x.replace(/^\.\//,""):"";
  const safeMedia=x=>typeof x==="string"&&/^(?:\.\/)?(?:assets|media|src\/feed\/media)\/[a-z0-9._%/ -]+$/i.test(x)&&!x.split("/").includes("..");
  const ownCode=()=>{
    const bytes=new Uint8Array(12);
    if(!globalThis.crypto?.getRandomValues)throw Error("Secure random invite codes are unavailable.");
    globalThis.crypto.getRandomValues(bytes);
    return "ah-"+Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");
  };
  function subjectParams(subject){
    if(subject?.kind==="post"&&validId(subject.post)&&validId(subject.media))return {post:subject.post,media:subject.media};
    if(subject?.kind==="snapshot"&&Object.hasOwn(types,subject.type)&&validId(subject.tool)&&!subject.tool.startsWith("local-")&&validId(subject.example)&&Number.isInteger(subject.variant)&&subject.variant>=0&&subject.variant<100){
      return {type:subject.type,tool:subject.tool,example:subject.example,variant:String(subject.variant),...(subject.sample?{sample:"1"}:{})};
    }
    return null;
  }
  function parseSubject(params){
    if(!(params instanceof URLSearchParams))params=new URLSearchParams(params);
    if(params.has("post")||params.has("media")){
      const s={kind:"post",post:params.get("post"),media:params.get("media")};return subjectParams(s)?s:null;
    }
    const variant=params.get("variant")||"0";
    if(!/^\d{1,2}$/.test(variant))return null;
    const s={kind:"snapshot",type:params.get("type"),tool:params.get("tool"),example:params.get("example"),variant:Number(variant),sample:params.get("sample")==="1"};
    return subjectParams(s)?s:null;
  }
  const subjectKey=s=>{const p=subjectParams(s);return p?new URLSearchParams(p).toString():"";};
  function workLink(base,subject,ref="",compose=false){
    const params=subjectParams(subject);
    if(!params)throw Error("Invalid work reference.");
    const url=new URL(base);url.search="";
    url.hash="/feed/work?"+new URLSearchParams({...params,...(validCode(ref)?{ref}:{}),...(compose?{compose:"1"}:{})});
    return url.href;
  }
  function isLocalLink(link){
    try{const u=new URL(link);return u.protocol==="file:"||["localhost","127.0.0.1","[::1]","0.0.0.0"].includes(u.hostname);}catch{return true;}
  }
  function parseToolLink(href){
    try{
      const u=new URL(href,"https://fixture.invalid/index.html"),[p,q]=u.hash.slice(2).split("?"),[type,tool]=p.split("/");
      const example=u.searchParams.get("example");const variant=Number(new URLSearchParams(q).get("variant")||0);
      const s={kind:"snapshot",type,tool,example,variant,sample:u.searchParams.get("sample")==="1"};
      return subjectParams(s)?s:null;
    }catch{return null;}
  }
  function toolSignature(type,tool,variant,example,stock=false){
    if(!Object.hasOwn(types,type)||!validId(tool)||!validId(example)||!Number.isInteger(variant)||variant<0||variant>=100)return "";
    return [type,tool,variant,stock&&!example.startsWith("stock:")?"stock:"+example:example].join("|");
  }
  const viewSignature=view=>view?.featured?toolSignature(view.r.type,view.r.id,view.r.variant||0,view.featured.id,view.featured.stockExample===true):"";
  function snapshotHref(s){
    const q=new URLSearchParams({example:s.example,...(s.sample?{sample:"1"}:{})});
    return "./index.html?"+q+"#/"+s.type+"/"+s.tool+(s.variant?"?variant="+s.variant:"");
  }
  function resolveSnapshot(kit,s){
    if(!subjectParams(s)||s.kind!=="snapshot")return null;
    // IDs must belong to known, non-comparison tools. No untrusted URL or text is accepted.
    const catalog=kit.detailCatalog.find(t=>t.id===s.tool&&window.AutoHDRToolView.kindType[t.kind]===s.type);
    const sample=kit.tools.find(t=>t.id===s.tool&&t.type===s.type&&!t.comparison);
    if(!catalog&&!sample)return null;
    if(s.variant>=Math.max(1,catalog?.variants?.length||0))return null;
    const r={type:s.type,id:s.tool,variant:s.variant},search="?"+new URLSearchParams({example:s.example,...(s.sample?{sample:"1"}:{})});
    let view;try{view=window.AutoHDRToolModel.createResolver(kit)(r,search);}catch{return null;}
    const requested=s.example.startsWith("stock:")?s.example.slice(6):s.example;
    if(!view||view.featured?.id!==requested||Boolean(view.featured.stockExample)!==s.example.startsWith("stock:")||!safeMedia(view.featured.output?.src))return null;
    const o=view.featured.output;
    const item={id:view.featured.id,workKey:normalPath(o.src),name:view.name,type:r.type,output:{src:o.src,poster:safeMedia(o.poster)?o.poster:undefined,kind:window.AutoHDRToolView.isVideo(o)?"video":"photo",width:o.width,height:o.height},inputs:[],href:snapshotHref(s)};
    return {subject:s,item,post:{id:"shared-"+subjectKey(s),creator:"Guest demo creator",creatorId:"shared-demo",category:r.type,rating:0,ratingCount:0,local:false,snapshot:true,media:[item]},signature:viewSignature(view)};
  }
  function resolveWork(kit,posts,s){
    if(!subjectParams(s))return null;
    if(s.kind==="snapshot")return resolveSnapshot(kit,s);
    const p=posts.find(x=>x.id===s.post&&!x.local&&!x.snapshot),item=p?.media.find(m=>m.id===s.media);
    if(!item)return null;
    const parsed=parseToolLink(item.href);
    const signature=parsed&&toolSignature(parsed.type,parsed.tool,parsed.variant,parsed.example);
    if(!signature)return null;
    return {subject:s,post:p,item,signature};
  }
  function subjectFromView(kit,view){
    if(!view?.featured?.output)return null;
    if(view.r.id.startsWith("local-")){
      // For custom tools the definition stays private; share only its explicitly supplied source example.
      const source=kit.tools.find(t=>!t.comparison&&t.type===view.r.type&&[t.creator,...(t.examples||[])].some(a=>a?.id===view.featured.id&&normalPath(a.output?.src)===normalPath(view.featured.output.src)));
      if(!source)return null;
      const subject={kind:"snapshot",type:source.type,tool:source.id,example:view.featured.id,variant:0,sample:true};
      return resolveSnapshot(kit,subject)?{subject,sourceOnly:true}:null;
    }
    const subject={kind:"snapshot",type:view.r.type,tool:view.r.id,example:(view.featured.stockExample?"stock:":"")+view.featured.id,variant:view.r.variant||0,sample:!!kit.tools.find(t=>t.type===view.r.type&&t.id===view.r.id&&!t.comparison)};
    const resolved=resolveSnapshot(kit,subject);
    return resolved&&resolved.item.workKey===normalPath(view.featured.output.src)?{subject,sourceOnly:false}:null;
  }
  function subjectFor(kit,posts,p,m){
    if(!p||!m)return null;
    if(p.snapshot&&p.shareSubject)return {subject:p.shareSubject,sourceOnly:false};
    if(!p.local){const subject={kind:"post",post:p.id,media:m.id};return resolveWork(kit,posts,subject)?{subject,sourceOnly:false}:null;}
    try{
      const u=new URL(m.href,"https://fixture.invalid/index.html"),[path,query]=u.hash.slice(2).split("?"),[type,id]=path.split("/");
      const view=window.AutoHDRToolModel.createResolver(kit)({type,id,variant:Number(new URLSearchParams(query).get("variant")||0)},u.search);
      return view&&normalPath(view.featured?.output?.src)===m.workKey?subjectFromView(kit,view):null;
    }catch{return null;}
  }
  function read(storage){
    let raw;try{raw=JSON.parse(storage?.getItem(KEY)||"null");}catch{}
    if(!raw||typeof raw!=="object")raw={};
    // Store only validated identifiers and explicit milestone booleans.
    const outgoing=(Array.isArray(raw.outgoing)?raw.outgoing:[]).slice(0,200).filter(x=>typeof x?.work==="string"&&x.work.length<=600&&parseSubject(x.work)).map(x=>({work:x.work,copied:x.copied===true,shared:x.shared===true}));
    const incoming=(Array.isArray(raw.incoming)?raw.incoming:[]).slice(0,200).filter(x=>validCode(x?.code)&&typeof x.work==="string"&&x.work.length<=600&&parseSubject(x.work)&&typeof x.signature==="string"&&x.signature.length<=560).map(x=>({code:x.code,work:x.work,signature:x.signature,recreate:x.recreate===true,generate:x.generate===true,publish:x.publish===true,join:x.join===true}));
    return {own:validCode(raw.own)?raw.own:"",outgoing,incoming,joined:validCode(raw.joined)?raw.joined:""};
  }
  function write(storage,state){try{storage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
  function prepare(storage,subject){
    const work=subjectKey(subject);if(!work)return null;
    const state=read(storage);
    if(!state.own){try{state.own=ownCode();}catch{return null;}}
    if(!state.outgoing.some(x=>x.work===work)){if(state.outgoing.length>=200)return null;state.outgoing.push({work,copied:false,shared:false});}
    return write(storage,state)?state.own:null;
  }
  function markOutgoing(storage,code,subject,action){
    const state=read(storage);
    if(code!==state.own||!["copied","shared"].includes(action))return false;
    const row=state.outgoing.find(x=>x.work===subjectKey(subject));if(!row)return false;
    row[action]=true;return write(storage,state);
  }
  function capture(storage,code,resolved){
    if(!validCode(code)||!resolved?.signature)return {status:"none"};
    const state=read(storage),work=subjectKey(resolved.subject);
    if(!work)return {status:"none"};
    if(code===state.own)return {status:"self"};
    let row=state.incoming.find(x=>x.code===code);
    if(row)return {status:row.work===work&&row.signature===resolved.signature?"accepted":"first-touch",row};
    if(state.incoming.length>=200)return {status:"unavailable"};
    row={code,work,signature:resolved.signature,recreate:false,generate:false,publish:false,join:false};state.incoming.push(row);
    return write(storage,state)?{status:"accepted",row}:{status:"unavailable"};
  }
  function referralToolLink(base,work,code){
    const url=new URL(work.item.href,base);
    if(validCode(code)){url.searchParams.set("ref",code);url.searchParams.set("refwork",subjectKey(work.subject));}
    return url.href;
  }
  function trackTool(storage,search,view,action){
    if(!["recreate","generate","publish"].includes(action))return false;
    const q=new URLSearchParams(search),code=q.get("ref"),work=q.get("refwork"),state=read(storage);
    if(!validCode(code)||code===state.own)return false;
    const row=state.incoming.find(x=>x.code===code&&x.work===work&&x.signature===viewSignature(view));
    if(!row||(action==="generate"&&!row.recreate)||(action==="publish"&&!row.generate))return false;
    if(row[action])return true;row[action]=true;return write(storage,state);
  }
  function join(storage,code){
    const state=read(storage);
    if(!validCode(code)||code===state.own||state.joined)return {ok:false,message:state.joined?"This browser already joined the demo.":"No eligible incoming invite."};
    const row=state.incoming.find(x=>x.code===code);if(!row)return {ok:false,message:"Open an invite first."};
    row.join=true;state.joined=code;
    return write(storage,state)?{ok:true,message:"Joined the demo in this browser."}:{ok:false,message:"Browser storage unavailable."};
  }
  function summary(storage){
    const s=read(storage);
    return {...s,counts:{prepared:s.outgoing.length,copied:s.outgoing.filter(x=>x.copied).length,shared:s.outgoing.filter(x=>x.shared).length,opened:s.incoming.length,recreated:s.incoming.filter(x=>x.recreate).length,generated:s.incoming.filter(x=>x.generate).length,published:s.incoming.filter(x=>x.publish).length,joined:s.incoming.filter(x=>x.join).length}};
  }
  function clearHistory(storage){
    const state=read(storage);state.outgoing=[];state.incoming=[];
    // Keep anonymous own code and joined marker to avoid counting self/repeat joins after reset.
    return write(storage,state);
  }
  window.AutoHDRGrowth={subjectParams,parseSubject,subjectKey,workLink,isLocalLink,parseToolLink,resolveWork,subjectFromView,subjectFor,viewSignature,prepare,markOutgoing,capture,referralToolLink,trackTool,join,summary,clearHistory,validCode};
})();
