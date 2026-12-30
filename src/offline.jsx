import React,{useEffect,useRef,useState} from "react";
import personal from "./personal.json";
import {catalog} from "./fixtures";
const options=catalog.filter(a=>a.kind==="models"||a.kind==="templates"||(a.kind==="photo"&&(!a.ports?.length||a.ports.length===1)&&a.ports?.[0]?.kind!=="video"));
const typeFor={models:"photo-models",photo:"photo-presets",templates:"video-templates"};
const revoke=item=>{if(item?.src)URL.revokeObjectURL(item.src);};
export function ListingCreateTour({className}) {
  const [toolId,setToolId]=useState("preset-smoke-ember");
  const [files,setFiles]=useState([]),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[checking,setChecking]=useState(false),[error,setError]=useState("");
  const [drag,setDrag]=useState(false);
  const resultHeading=useRef(null),input=useRef(null),fileRef=useRef([]),resultRef=useRef(null),controller=useRef(null),seq=useRef(0);
  const source=options.find(a=>a.id===toolId)||options[0],type=typeFor[source.kind];
  const max=type==="photo-presets"?1:type==="photo-models"?5:12;
  useEffect(()=>()=>{seq.current++;controller.current?.abort();fileRef.current.forEach(revoke);revoke(resultRef.current);},[]);
  useEffect(()=>{if(result&&resultHeading.current){resultHeading.current.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});resultHeading.current.focus({preventScroll:true});}},[result]);
  function clearResult(){revoke(resultRef.current);resultRef.current=null;setResult(null);}
  async function choose(inputFiles){
    if(!inputFiles.length||busy)return;
    const id=++seq.current;setChecking(true);setError("");const selected=[];
    try{
      if(inputFiles.length>12)throw Error("Choose at most 12 photos.");
      for(const file of inputFiles){
        if(!/^image\/(jpeg|png|webp|avif)$/.test(file.type)||!file.size||file.size>25*1024*1024)throw Error("Choose JPEG, PNG, WebP or AVIF photos up to 25 MB each.");
        const src=URL.createObjectURL(file);selected.push({src,kind:"photo",name:file.name});
        const img=new Image();img.src=src;await img.decode();
      }
      if(seq.current!==id){selected.forEach(revoke);return;}
      fileRef.current.forEach(revoke);fileRef.current=selected;setFiles(selected);clearResult();
    }catch(e){selected.forEach(revoke);if(seq.current===id)setError(e.message||"An image could not be opened.");}
    finally{if(seq.current===id)setChecking(false);}
  }
  async function run(){
    if(!files.length||busy||checking)return;
    if(files.length>max){setError("This tool accepts "+(max===1?"one photo":"up to "+max+" matched photos")+". Replace the selection or choose a different tool.");return;}
    clearResult();setError("");setBusy(true);const c=new AbortController();controller.current=c;
    try{
      await import("../tool-page-view.js");await import("../local-processing.js");
      const output=await window.AutoHDRLocal.run({r:{type,id:source.id},name:source.title,source,generationPrompt:source.generationPrompt},files,c.signal);
      if(c.signal.aborted||controller.current!==c){revoke(output);return;}
      resultRef.current=output;setResult(output);
    }catch(e){if(!c.signal.aborted)setError(e.message||"Could not process your files.");}
    finally{if(controller.current===c){controller.current=null;setBusy(false);}}
  }
  function clear(){seq.current++;fileRef.current.forEach(revoke);fileRef.current=[];setFiles([]);setChecking(false);setError("");clearResult();}
  return <div className={className}>
    <section className="p5-upload-workspace">
      <header><h1>New upload</h1><p>Choose photos and a tool to create a private browser preview.</p></header>
      <div className="p5-upload-drop" data-dragging={drag} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);choose([...e.dataTransfer.files]);}}>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple aria-label="Choose photos" tabIndex={-1} className="p5-visually-hidden" disabled={busy} onChange={e=>{choose([...e.target.files]);e.target.value=""}}/>
        <button className="p5-upload-button" onClick={()=>input.current.click()} disabled={busy||checking}>{checking?"Checking files…":files.length?"Replace photos":"Browse files"}</button>
        <p>Drag and drop JPEG, PNG, WebP or AVIF · up to 25 MB each</p>
        {files.length>0&&<div className="p5-upload-thumbs">{files.map(f=><img key={f.src} src={f.src} alt={f.name}/>)}</div>}
      </div>
      <div className="p5-upload-actions">
        <label><span>Tool</span><select value={toolId} onChange={e=>{setToolId(e.target.value);clearResult();setError("")}} disabled={busy}>{["models","photo","templates"].map(kind=><optgroup key={kind} label={{models:"Photo models",photo:"Photo presets",templates:"Video tours"}[kind]}>{options.filter(a=>a.kind===kind).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</optgroup>)}</select></label>
        <p>{max===1?"One source photo":max===5?"Up to five aligned exposure photos":"Up to twelve photos in tour order"} · {type.startsWith("video")?"Silent video montage":"Edited JPEG"}</p>
        <button className="p5-upload-button p5-upload-primary" disabled={!files.length||checking||busy} onClick={run}>{busy?"Processing…":"Run local preview"}</button>
        {busy?<button className="p5-upload-button" onClick={()=>{controller.current?.abort();controller.current=null;setBusy(false)}}>Cancel</button>:files.length>0&&<button className="p5-upload-button" onClick={clear}>Remove photos</button>}
        {error&&<p role="alert" className="p5-upload-error">{error}</p>}
        <a href={"#/"+type+"/"+source.id}>See tool details and examples</a>
      </div>
      {result&&<section className="p5-upload-result" aria-label="Your local result"><h2 ref={resultHeading} tabIndex={-1}>Your local result</h2><p>{result.label} · {result.note||"Processed from your selected photo."}</p>{result.kind==="video"?<video src={result.src} controls playsInline/>:<img src={result.src} alt="Browser-processed result"/>}<a className="p5-upload-button p5-upload-primary" href={result.src} download={result.name}>Download result</a></section>}
      <p>Files stay in this tab. Browser processing is not AutoHDR AI. For multi-input presets, open their labeled tool page.</p>
    </section>
  </div>;
}
export function PersonalModels(){return <div dangerouslySetInnerHTML={{__html:personal}}/>}
