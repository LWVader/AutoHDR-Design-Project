// Only cache public, immutable-by-release runtime URLs and fingerprinted card and branding images.
// Never intercept navigation, uploads, blob URLs, video range requests, or other origins.
const CACHE="autohdr-versioned-assets-v1";
const LIMIT=100;
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope);
  if(req.method!=="GET"||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||req.headers.has("range"))return;
  const file=url.pathname.slice(scope.pathname.length);
  const versioned=/^[a-z0-9-]+\.(js|css)$/.test(file)&&/^[0-9a-f]{16}$/.test(url.searchParams.get("v")||"")&&["script","style"].includes(req.destination);
  const fingerprintedImage=/^(?:assets\/card-thumbs\/[0-9a-f]{16}\.webp|brand\/autohdr-[0-9a-f]{16}\.webp|brand\/favicon-[0-9a-f]{16}\.png|chrome\/final-cut-pro-[0-9a-f]{16}\.webp)$/.test(file)&&!url.search&&req.destination==="image";
  if(!versioned&&!fingerprintedImage)return;
  event.respondWith((async()=>{
    let cache;
    try{cache=await caches.open(CACHE);const saved=await cache.match(req);if(saved)return saved;}catch{}
    const response=await fetch(req);
    if(cache&&response.ok&&response.type==="basic"){
      try{await cache.put(req,response.clone());const keys=await cache.keys();for(const old of keys.slice(0,Math.max(0,keys.length-LIMIT)))await cache.delete(old);}catch{}
    }
    return response;
  })());
});
