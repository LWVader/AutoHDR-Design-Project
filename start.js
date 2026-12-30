// All views share one static entry point, including in a downloaded kit.
(() => {
  // Designer info is the project home; keep explicit tool/feed deep links and query parameters.
  if (!location.hash || location.hash === "#/") {
    const landing = new URL(location.href);
    landing.hash = "#/designer-info";
    history.replaceState(history.state, "", landing);
  }
  function view() {
    const hash = location.hash.split("?")[0];
    if (!hash || hash === "#/" || hash === "#/designer-info") return "designer";
    if (/^#\/create-tool(?:\?|\/|$)/.test(location.hash)) return "creator";
    if (hash === "#/feed/examples" || /^#\/(photo|video)-presets\/example-/.test(hash)) return "community";
    if (/^#\/feed(?:\/|$)/.test(hash)) return "feed";
    if (/^#\/(photo-models|photo-presets|video-presets|video-templates)\/[^/]+/.test(hash)) return "sample";
    return "editor";
  }
  const current = view();
  // A release token on the bootstrap script keeps all per-route code and CSS
  // on the same cache generation across GitHub Pages deployments.
  const release = document.currentScript?.src
    ? new URL(document.currentScript.src, location.href).searchParams.get("v")
    : null;
  const versioned = file => release && /^[0-9a-f]{16}$/.test(release)
    ? file + "?v=" + release
    : file;
  // GitHub Pages controls HTTP TTL. Cache only versioned public scripts/styles and
  // fingerprinted thumbnails on repeat visits; never cache private media or HTML.
  if (location.protocol==="https:" || location.hostname==="localhost" || location.hostname==="127.0.0.1") {
    if(window.navigator?.serviceWorker)window.addEventListener("load",()=>{
      const register=()=>window.navigator.serviceWorker.register(versioned("cache-worker.js")).catch(()=>{});
      if(window.requestIdleCallback)window.requestIdleCallback(register,{timeout:2500});else setTimeout(register,800);
    },{once:true});
  }
  // A return from a feed example must not route the next editor card to the sample renderer.
  const url = new URL(location.href);
  if (current !== "sample" && (url.searchParams.has("sample")||url.searchParams.has("example")||url.searchParams.has("challenge")||url.searchParams.has("ref")||url.searchParams.has("refwork"))) {
    url.searchParams.delete("sample");
    url.searchParams.delete("example");
    url.searchParams.delete("challenge");
    url.searchParams.delete("ref");
    url.searchParams.delete("refwork");
    history.replaceState(history.state, "", url);
  }
  window.addEventListener("hashchange", () => {
    if (view() !== current) location.reload();
  });
  const template = document.getElementById("sample");
  if (current === "sample" || current === "creator" || current === "feed" || current === "designer") {
    document.body.className = "";
    document.body.append(template.content);
  }
  template.remove();
  window.KIT = {};
  const styles = current === "designer" ? ["styles.css", "tool-page.css", "designer-info.css"] : current === "feed" ? ["styles.css", "feed-page.css", "growth.css"] : current === "creator" ? ["styles.css", "tool-page.css", "creator.css"] : current === "sample" ? ["styles.css", "tool-page.css"] : ["editor-base.css", current + ".css"];
  for (const file of styles) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = versioned(file);
    document.head.append(link);
  }
  const scripts = current === "editor" ? ["editor.js"] :
    current === "designer" ? ["designer-info.js"] :
    current === "feed" ? ["data.js", "examples.js", "tool-catalog.js", "tool-page-view.js", "creator-model.js", "tool-page-model.js", "feed-fixtures.js", "feed-model.js", "growth-model.js", "share-card.js", "feed-page.js"] :
    current === "sample" || current === "creator" ? ["data.js", "examples.js", "tool-catalog.js", "tool-page-view.js", "creator-model.js", "local-processing.js", ...(current === "sample" ? ["feed-fixtures.js", "tool-page-model.js", "growth-model.js"] : []), current === "creator" ? "creator.js" : "app.js"] : ["data.js", "examples.js", "community.js"];
  for (const file of scripts) {
    const script = document.createElement("script");
    script.async = false;
    script.src = versioned(file);
    document.head.append(script);
  }
})();
