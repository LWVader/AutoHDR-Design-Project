// Render a branded vertical PNG from the existing local result (or its video poster).
// No network service, user upload, AI generation, soundtrack, or metadata is exported.
(() => {
  "use strict";
  const WIDTH=1080,HEIGHT=1920;
  const modes={story:"Instagram Story",reel:"Reels cover"};
  function layout(mode){
    return mode==="reel"
      ?{width:WIDTH,height:HEIGHT,brandY:326,image:{x:76,y:420,w:928,h:810},titleY:1295,creatorY:1478,ctaY:1550,maxTitleLines:3,titleSize:56}
      :{width:WIDTH,height:HEIGHT,brandY:195,image:{x:72,y:305,w:936,h:1010},titleY:1382,creatorY:1540,ctaY:1615,maxTitleLines:2,titleSize:64};
  }
  function fitRect(sw,sh,box,cover=false){
    if(!(sw>0&&sh>0&&box.w>0&&box.h>0))throw Error("Invalid media dimensions.");
    const scale=(cover?Math.max:Math.min)(box.w/sw,box.h/sh);
    const w=sw*scale,h=sh*scale;
    return {x:box.x+(box.w-w)/2,y:box.y+(box.h-h)/2,w,h};
  }
  function wrap(ctx,text,maxWidth,maxLines){
    const words=String(text).trim().split(/\s+/).filter(Boolean),lines=[];
    let row="";
    for(const word of words){
      if(ctx.measureText(row?row+" "+word:word).width<=maxWidth){row=row?row+" "+word:word;continue;}
      if(row){lines.push(row);row="";}
      if(lines.length>=maxLines)break;
      if(ctx.measureText(word).width<=maxWidth){row=word;continue;}
      // Bound long words, and never draw text outside the safe area.
      let chunk="";
      for(const ch of word){
        if(ctx.measureText(chunk+ch).width>maxWidth){lines.push(chunk);chunk="";if(lines.length>=maxLines)break;}
        chunk+=ch;
      }
      if(lines.length>=maxLines)break;row=chunk;
    }
    if(row&&lines.length<maxLines)lines.push(row);
    if(lines.length===maxLines&&lines.join(" ")!==words.join(" ")){
      let last=lines.at(-1);while(last&&ctx.measureText(last+"…").width>maxWidth)last=last.slice(0,-1);
      lines[lines.length-1]=last+"…";
    }
    return lines;
  }
  function rounded(ctx,x,y,w,h,r){
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);
  }
  function draw(canvas,source,work,mode="story"){
    const L=layout(mode),w=L.width,h=L.height;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Canvas is not available.");
    const sw=source.naturalWidth||source.videoWidth||source.width,sh=source.naturalHeight||source.videoHeight||source.height;
    if(!sw||!sh)throw Error("Example image has no usable dimensions.");
    ctx.fillStyle="#071014";ctx.fillRect(0,0,w,h);
    // Use the same still for the quiet backdrop, keeping the foreground result uncropped.
    ctx.save();ctx.globalAlpha=.28;ctx.filter="blur(45px)";
    const bg=fitRect(sw,sh,{x:-90,y:-90,w:w+180,h:h+180},true);
    ctx.drawImage(source,bg.x,bg.y,bg.w,bg.h);ctx.restore();
    const shade=ctx.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,"#05090bdb");shade.addColorStop(.42,"#05090b3d");shade.addColorStop(.73,"#05090bbd");shade.addColorStop(1,"#05090bfa");
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    // Existing AutoHDR dark/mint palette and binary-house motif.
    ctx.textBaseline="middle";ctx.fillStyle="#f8fcfd";ctx.font="bold 50px Geist, Arial, sans-serif";ctx.fillText("AutoHDR",76,L.brandY);
    ctx.fillStyle="#30d4f1";ctx.fillRect(76,L.brandY+47,92,5);
    ctx.font="21px monospace";ctx.fillStyle="#30d4f1b0";
    const house=["       1","      010","     10101","    0101010","   101010101","  01010101010","  1  01  01  1","  0  10  10  0","  1    01    1","  010101010101"];
    for(let i=0;i<house.length;i++)ctx.fillText(house[i],800,L.brandY-75+i*17);
    const frame=L.image;
    ctx.save();rounded(ctx,frame.x,frame.y,frame.w,frame.h,26);ctx.clip();ctx.fillStyle="#0b1318";ctx.fillRect(frame.x,frame.y,frame.w,frame.h);
    ctx.save();ctx.globalAlpha=.25;ctx.filter="blur(22px)";
    const softened=fitRect(sw,sh,frame,true);ctx.drawImage(source,softened.x,softened.y,softened.w,softened.h);ctx.restore();
    const full=fitRect(sw,sh,frame);ctx.drawImage(source,full.x,full.y,full.w,full.h);ctx.restore();
    rounded(ctx,frame.x,frame.y,frame.w,frame.h,26);ctx.strokeStyle="#ffffff38";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#ffffff";ctx.font="bold "+L.titleSize+"px Geist, Arial, sans-serif";ctx.textBaseline="top";
    const lines=wrap(ctx,work.item.name,920,L.maxTitleLines),lineHeight=L.titleSize*1.07;
    lines.forEach((line,i)=>ctx.fillText(line,76,L.titleY+i*lineHeight));
    ctx.font="30px Geist, Arial, sans-serif";ctx.fillStyle="#c2d2d8";
    const attribution=wrap(ctx,work.post.creator+" · "+(work.item.output.kind==="video"?"Video still":"Photo example"),920,1)[0];
    ctx.fillText(attribution,76,Math.max(L.creatorY,L.titleY+lines.length*lineHeight+12));
    ctx.fillStyle="#30d4f1";ctx.font="bold 36px Geist, Arial, sans-serif";ctx.fillText("Recreate with AutoHDR",76,L.ctaY);
    ctx.font="24px Geist, Arial, sans-serif";ctx.fillStyle="#b8c9cf";ctx.fillText("Sample work · link shared separately",76,L.ctaY+50);
    return canvas;
  }
  function imageSource(src){
    return new Promise((resolve,reject)=>{
      if(!src){reject(Error("No poster supplied."));return;}
      const image=new Image();let done=false;
      const timeout=setTimeout(()=>finish(false),10000);
      function finish(ok){if(done)return;done=true;clearTimeout(timeout);image.onload=image.onerror=null;ok?resolve({source:image,dispose(){}}):reject(Error("Could not load the example photo."));}
      image.onload=()=>finish(true);image.onerror=()=>finish(false);image.src=src;
    });
  }
  function videoSource(src){
    return new Promise((resolve,reject)=>{
      const v=document.createElement("video");v.muted=true;v.playsInline=true;v.preload="auto";
      let done=false;const timeout=setTimeout(()=>finish(false),12000);
      const dispose=()=>{v.pause();v.removeAttribute("src");v.load();};
      function finish(ok){if(done)return;done=true;clearTimeout(timeout);v.onloadeddata=v.onerror=null;if(ok)resolve({source:v,dispose});else{dispose();reject(Error("Could not load a still from the supplied video."));}}
      v.onloadeddata=()=>finish(true);v.onerror=()=>finish(false);v.src=src;v.load();
    });
  }
  async function load(work){
    const output=work.item.output;
    if(output.kind!=="video")return imageSource(output.src);
    if(output.poster){try{return await imageSource(output.poster);}catch{}}
    return videoSource(output.src);
  }
  function png(canvas){
    return new Promise((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(Error("PNG export failed. Open the kit with npm start.")),"image/png");}catch{reject(Error("PNG export is blocked by this browser. Open the kit with npm start."));}});
  }
  window.AutoHDRShareCard={WIDTH,HEIGHT,modes,layout,fitRect,wrap,draw,load,png};
})();
