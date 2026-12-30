// Private, browser-only media processing. No network, account, API key, or AI inference.
(() => {
  "use strict";
  const V = window.AutoHDRToolView;
  const abort = signal => { if (signal?.aborted) throw new DOMException("Canceled", "AbortError"); };
  const clamp = n => Math.max(0, Math.min(255, n));
  const sleep = (ms, signal) => new Promise((resolve,reject) => {
    if (signal?.aborted) return reject(new DOMException("Canceled","AbortError"));
    const cancel=()=>{clearTimeout(timer);reject(new DOMException("Canceled","AbortError"));};
    const timer=setTimeout(()=>{signal?.removeEventListener("abort",cancel);resolve();},ms);
    signal?.addEventListener("abort",cancel,{once:true});
  });
  function canvas(w,h) {
    const el=document.createElement("canvas");el.width=w;el.height=h;return el;
  }
  function encode(el,type,quality) {
    return new Promise((resolve,reject)=>el.toBlob(blob=>blob?resolve(blob):reject(Error("Could not encode the result.")),type,quality));
  }
  async function photo(item,signal) {
    abort(signal);
    if(!item?.src || item.kind==="raw" || V.isVideo(item))throw Error("Use a decodable JPEG, PNG, WebP or AVIF photo. RAW conversion needs the production backend.");
    const img=new Image();img.src=item.src;
    await img.decode();abort(signal);
    if(!img.naturalWidth||!img.naturalHeight)throw Error("This photo could not be decoded.");
    return img;
  }
  function style(tool) {
    const name=(tool.name+" "+(tool.r?.id||"")+" "+(tool.generationPrompt||"")).toLowerCase();
    if (/smoke.*ember|charcoal smoke|glowing ember ash/.test(name)) return "ember";
    if (/black.and.white|monochrome|noir|grayscale/.test(name)) return "mono";
    if (/moody|midnight|night|dark|dramatic|cinema|editorial/.test(name)) return "moody";
    if (/sunset|golden|warm|amber|twilight/.test(name)) return "warm";
    if (/cool|winter|snow|blue/.test(name)) return "cool";
    if (/bright|airy|light|pure|luxe/.test(name)) return "bright";
    return "balanced";
  }
  const labels={ember:"Charcoal & ember effect",mono:"Monochrome",moody:"Moody contrast",warm:"Warm color grade",cool:"Cool color grade",bright:"Bright color grade",balanced:"Balanced color grade"};
  function grade(data, w, h, mode) {
    const p=data.data, input=mode==="ember"?new Uint8ClampedArray(p):null;
    const lum=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
    let seed=918273;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4, l=lum(p,i);
      if(mode==="ember"){
        const e=Math.min(1,(Math.abs(l-lum(input,(y*w+Math.min(x+1,w-1))*4))+Math.abs(l-lum(input,(Math.min(y+1,h-1)*w+x)*4)))/75);
        const dx=(x/w-.5)*2,dy=(y/h-.5)*2,fade=Math.max(.12,1-.55*(dx*dx+dy*dy));
        const smoke=(Math.sin(x*.018+y*.012+Math.sin(y*.027)*2)+Math.sin(x*.009-y*.024))*5;
        const base=clamp((l*.48+smoke+e*24)*fade);
        const glow=e*e*(.45+rand()*.55)*fade, spark=rand()<.012*glow?100:0;
        p[i]=clamp(base+glow*140+spark);p[i+1]=clamp(base*.77+glow*49+spark*.38);p[i+2]=clamp(base*.70+glow*7);
      }else{
        const contrast=mode==="moody"?1.19:mode==="bright"?1.04:1.07;
        const light=mode==="bright"?17:mode==="moody"?-15:7;
        const sat=mode==="mono"?0:mode==="moody"?.82:1.07;
        const tint=mode==="warm"?[13,3,-12]:mode==="cool"?[-7,2,13]:[0,0,0];
        for(let c=0;c<3;c++)p[i+c]=clamp((l+(p[i+c]-l)*sat-128)*contrast+128+light+tint[c]);
      }
    }
  }
  async function processPhoto(tool,items,signal) {
    const primary=await photo(items[0],signal);
    const scale=Math.min(1,2048/Math.max(primary.naturalWidth,primary.naturalHeight));
    const w=Math.max(1,Math.round(primary.naturalWidth*scale)),h=Math.max(1,Math.round(primary.naturalHeight*scale));
    const surface=canvas(w,h),ctx=surface.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(primary,0,0,w,h);
    let note=items.length>1?"The first image is the primary frame; other inputs are reference only in this demo.":"";
    // Exposure fusion of aligned, equal-aspect bracket photos only. Do not claim registration.
    if(tool.r?.type==="photo-models"&&items.length>1&&items.length<=5){
      const first=ctx.getImageData(0,0,w,h),acc=new Float32Array(w*h*3),weights=new Float32Array(w*h);
      for(const item of items){
        const img=await photo(item,signal);
        if(Math.abs(img.naturalWidth/img.naturalHeight-w/h)>.01)throw Error("Exposure brackets must have matching aspect ratios. Use a single photo for other views.");
        ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);
        const pixels=ctx.getImageData(0,0,w,h).data;
        for(let i=0,j=0;i<pixels.length;i+=4,j++){
          const l=(pixels[i]+pixels[i+1]+pixels[i+2])/3/255;
          const weight=.06+Math.max(0,1-2*Math.abs(l-.5));
          weights[j]+=weight;for(let c=0;c<3;c++)acc[j*3+c]+=pixels[i+c]*weight;
        }
        await sleep(0,signal);
      }
      for(let i=0,j=0;i<first.data.length;i+=4,j++)for(let c=0;c<3;c++)first.data[i+c]=acc[j*3+c]/weights[j];
      ctx.putImageData(first,0,0);note="Exposure blend of the selected frames (same composition required; no AI alignment).";
    } else if(tool.r?.type==="photo-models"&&items.length>5)throw Error("Select up to five matched exposure frames for the local preview.");
    abort(signal);
    const pixels=ctx.getImageData(0,0,w,h),mode=style(tool);
    grade(pixels,w,h,mode);ctx.putImageData(pixels,0,0);
    if(mode==="ember"){
      // Small glowing flecks and soft charcoal haze, preserving the original composition.
      let seed=117;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      ctx.save();ctx.globalCompositeOperation="screen";
      for(let i=0;i<Math.min(350,Math.round(w*h/6500));i++){
        const x=r()*w,y=r()*h,rad=.6+r()*Math.max(1,w/640);
        ctx.fillStyle=i%5===0?"#ffd18a":"#f55a25";ctx.globalAlpha=.20+r()*.65;ctx.shadowBlur=rad*3;ctx.shadowColor="#eb410f";
        ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    abort(signal);
    const blob=await encode(surface,"image/jpeg",.9);abort(signal);
    return {blob,kind:"photo",name:"autohdr-preview.jpg",alt:"Browser-processed result",label:labels[mode],note};
  }
  async function clip(item,signal){
    if(!V.isVideo(item))return photo(item,signal);
    const video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";video.src=item.src;
    try{
      await Promise.race([new Promise((ok,no)=>{video.onloadeddata=ok;video.onerror=()=>no(Error("This video cannot be decoded."));}),sleep(8000,signal).then(()=>{throw Error("Video took too long to load.");})]);
      abort(signal);return video;
    }catch(e){video.removeAttribute("src");video.load();throw e;}
  }
  async function processVideo(tool,items,signal){
    if(!items.length||items.length>12)throw Error("Use 1–12 images or clips for a local video preview.");
    if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error("This browser cannot export video. Try a current desktop Chrome or Edge.");
    const vertical=tool.source?.aspect==="9:16"||tool.r?.type==="video-presets";
    const surface=canvas(vertical?540:960,vertical?960:540),ctx=surface.getContext("2d");
    const mime=["video/mp4","video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(x=>MediaRecorder.isTypeSupported(x));
    if(!mime)throw Error("No supported local video encoder in this browser.");
    const stream=surface.captureStream(24),recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2200000}),chunks=[];
    const finished=new Promise((ok,no)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=ok;recorder.onerror=()=>no(Error("Video export failed."));});finished.catch(()=>{});
    let current;
    const draw=(item,progress)=>{
      const w=item.videoWidth||item.naturalWidth,h=item.videoHeight||item.naturalHeight;
      const s=Math.min(surface.width/w,surface.height/h)*(1+.035*progress);
      ctx.fillStyle="#0a0a0a";ctx.fillRect(0,0,surface.width,surface.height);
      ctx.drawImage(item,(surface.width-w*s)/2,(surface.height-h*s)/2,w*s,h*s);
    };
    const release=()=>{if(current instanceof HTMLVideoElement){current.pause();current.removeAttribute("src");current.load();}current=null;};
    try{
      current=await clip(items[0],signal);draw(current,0);recorder.start();
      const seconds=Math.min(2.4,12/items.length);
      for(let i=0;i<items.length;i++){
        abort(signal);if(i){release();current=await clip(items[i],signal);}
        if(current instanceof HTMLVideoElement){await current.play();}
        const start=performance.now();
        while(performance.now()-start<seconds*1000){abort(signal);draw(current,(performance.now()-start)/(seconds*1000));await sleep(1000/24,signal);}
        release();
      }
      recorder.stop();await finished;abort(signal);
      const blob=new Blob(chunks,{type:recorder.mimeType||mime});if(!blob.size)throw Error("The video encoder returned no data.");
      return {blob,kind:"video",name:"autohdr-preview."+(blob.type.includes("mp4")?"mp4":"webm"),alt:"Local video montage",label:"Local motion montage",note:"Silent preview of selected inputs in order; no generative animation or AI motion."};
    } finally {release();if(recorder.state!=="inactive")recorder.stop();for(const t of stream.getTracks())t.stop();}
  }
  async function run(tool,items,signal){
    if(!items?.length)throw Error("Choose the required input first.");
    await sleep(0,signal);
    const output=tool.r?.type?.startsWith("video")?await processVideo(tool,items,signal):await processPhoto(tool,items,signal);
    abort(signal);return {...output,src:URL.createObjectURL(output.blob),objectUrl:true};
  }
  window.AutoHDRLocal={run,style,label:tool=>labels[style(tool)]};
})();
