// All views share one static entry point, including in a downloaded kit.
(() => {
  // Direct opens of the extracted kit should match the guided preview.
  if (!location.hash && !location.search) history.replaceState(null, "", "#/video-presets");
  function view() {
    const hash = location.hash.split("?")[0];
    if (/^#\/create-tool(?:\?|\/|$)/.test(location.hash)) return "creator";
    if (hash === "#/feed/examples" || /^#\/(photo|video)-presets\/example-/.test(hash)) return "community";
    if (/^#\/feed(?:\/|$)/.test(hash)) return "feed";
    if (/^#\/(photo-models|photo-presets|video-presets|video-templates)\/[^/]+/.test(hash)) return "sample";
    return "editor";
  }
  const current = view();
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
  if (current === "sample" || current === "creator" || current === "feed") {
    document.body.className = "";
    document.body.append(template.content);
  }
  template.remove();
  window.KIT = {};
  const styles = current === "feed" ? ["styles.css", "feed-page.css", "growth.css"] : current === "creator" ? ["styles.css", "tool-page.css", "creator.css"] : current === "sample" ? ["styles.css", "tool-page.css"] : ["editor-base.css", current + ".css", ...(current === "editor" ? ["creator-entry.css"] : [])];
  for (const file of styles) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = file;
    document.head.append(link);
  }
  const scripts = current === "editor" ? ["editor.js", "creator-entry.js"] :
    current === "feed" ? ["data.js", "examples.js", "tool-catalog.js", "tool-page-view.js", "creator-model.js", "tool-page-model.js", "feed-fixtures.js", "feed-model.js", "growth-model.js", "share-card.js", "feed-page.js"] :
    current === "sample" || current === "creator" ? ["data.js", "examples.js", "tool-catalog.js", "tool-page-view.js", "creator-model.js", ...(current === "sample" ? ["feed-fixtures.js", "tool-page-model.js", "growth-model.js"] : []), current === "creator" ? "creator.js" : "app.js"] : ["data.js", "examples.js", "community.js"];
  for (const file of scripts) {
    const script = document.createElement("script");
    script.async = false;
    script.src = file;
    document.head.append(script);
  }
})();
