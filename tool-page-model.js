// Shared tool resolver for the detail page and browser-only publication feed.
(()=>{
  "use strict";
  const {types,kindType,escape,isVideo,local,visual,slug,sampleId}=window.AutoHDRToolView;
  function createResolver(kit){
  const photos = kit.shoots || [];
  const shootById = new Map(photos.map(s => [s.id,s]));
  const sampleTools = kit.tools || [];
  const catalogue = kit.detailCatalog || [];
  const posts = kit.posts || [];
  const assetById = new Map();
  for (const t of sampleTools) for (const a of [t.creator,...(t.examples || [])]) if (a) assetById.set(a.id,a);
  for (const s of photos) for (const a of s.assets || []) assetById.set(a.id,a);
  function normalizeExample(a, variant, sample) {
    const input = (a.inputs || []).map(p => ({src:p.url,alt:p.label,kind:p.kind}));
    const before = variant?.beforeImage || a.before;
    if (a.kind !== "video" && a.kind !== "templates" && local(before))
      input.splice(0,input.length,{src:before,alt:"Original photo"});
    const movie = variant?.playSrc || a.video;
    const output = movie ? {src:movie,poster:variant?.afterImage || a.poster,alt:a.title,kind:"video"} :
      {src:variant?.afterImage || a.after || variant?.image || a.poster,alt:a.title};
    if (a.cuts?.length) output.timeline = a.cuts.map(([startSeconds,inputIndex],i) => ({startSeconds,inputIndex,endSeconds:a.cuts[i+1]?.[0] ?? Number.MAX_SAFE_INTEGER}));
    const fallback = {id:"catalog-"+a.id, inputs:input, output, generatedExample:a.exampleProvenance==="ai-generated-demo"};
    if (a.exampleProvenance==="ai-generated-demo" && sample?.creator?.generatedExample && sample.creator.inputs?.[0]?.src===before && sample.creator.output?.src===output.src) return sample.creator;
    // Preserve a matched creator's original/result pair, never mix media from different shoots.
    if (!input.length && a.showcasePairs?.length) return a.showcasePairs[0];
    if (sample?.creator && (a.kind === "video" || !input.length || !visual(output))) return sample.creator;
    return fallback;
  }
  function resolve(r, search="") {
    if (r.id?.startsWith("local-")) return window.AutoHDRCreator?.resolvePublished(kit,r) || null;
    const qs = new URLSearchParams(search);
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
    const suppliedFeatured = featured;
    // Explicitly labeled AI-generated imagery is a display illustration only.
    // Preserve all real paired samples in the curated gallery and honor exact feed selections.
    if (!sampleRoute && catalog?.demoPair && catalog.variants.length === 1) {
      featured = {id:"illustration-"+catalog.id, illustrative:true, inputs:[{src:catalog.demoPair.before,alt:"Illustrative original photo"}],output:{src:catalog.demoPair.after,alt:"Illustrative edited photo"}};
    }
    const requested = qs.get("example");
    const selected = requested && assetById.get(requested);
    if (selected && sample && selected.toolId === sample.id) featured = selected;
    // Stock feed cards may have several unique works for the same catalog tool.
    const stockId=requested?.startsWith("stock:")?requested.slice(6):null;
    const stock=stockId && (kit.detailFeedExamples||[]).find(row=>row.asset.id===stockId && (row.toolId===catalog?.id || row.toolId===sample?.id));
    if(stock && visual(stock.asset.output)){
      const timing=(kit.stockFeedPosts||[]).flatMap(p=>p.media).find(m=>m.id===stockId&&m.assetId===stock.toolId)?.timing;
      featured={...stock.asset,stockExample:true,output:{...stock.asset.output,...(timing?.length?{timeline:timing.map((startSeconds,inputIndex)=>({startSeconds,inputIndex,endSeconds:timing[inputIndex+1]??Number.MAX_SAFE_INTEGER}))}:{})}};
    }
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
        example:inputs[i] || null,
        rawGuide: raw && i === 0 ? kit.demoBracketGuide : null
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
    const curated = (catalog?.showcasePairs || []).filter(a=>a.id!==featured?.id).map(asset=>({asset,author:"Catalog paired example"}));
    if (featured?.illustrative && suppliedFeatured && visual(suppliedFeatured.output) && !curated.some(row=>row.asset.output.src===suppliedFeatured.output.src)) curated.unshift({asset:suppliedFeatured,author:"Supplied catalog example"});
    if (sample) for (const a of [sample.creator,...(sample.examples || [])]) {
      if (a && a.id !== featured?.id && !related.has(a.id) && !curated.some(x=>x.asset.id===a.id) && visual(a.output)) curated.push({asset:a,author:shootById.get(a.shootId)?.author || "Catalog example"});
    }
    // Catalog-only variant galleries often provide output-only images. Do not imply a before pair.
    if (!sampleRoute && variant) for (const [i,ex] of (variant.examples || []).entries()) {
      if (!visual({src:ex.image}) || ex.image === featured?.output?.src) continue;
      curated.push({asset:{id:"variant-"+i,inputs:ex.rawImage?[{src:ex.rawImage,alt:"Original photo"}]:[],output:{src:ex.image,alt:name+" output"}},author:"Catalog example"});
    }
    return {r,name,baseName:catalog?.title || sample?.name || name,description:sampleRoute?sample.description:variant?.text || catalog.summary || sample?.description || (catalog.id==="preset-midnight-in-aspen"?"Re-edit an interior with large windows, mountain views and visible sky.":"Transform a photo using the supplied preset."),generationPrompt:catalog?.generationPrompt || sample?.generationPrompt,creator:catalog?.creator && !/^\?+$/.test(catalog.creator) ? catalog.creator : (featured?.shootId && shootById.get(featured.shootId)?.author) || "Creator not listed",featured,slots,collection,raw,curated,related:[...related.values()],source,output:types[r.type].output,sampleId:sampleIdValue};
  }
    return resolve;
  }
  window.AutoHDRToolModel={createResolver};
})();
