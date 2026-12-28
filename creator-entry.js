// Static-entry integration: the prebuilt React marketplace remains unchanged.
// Mount one native creator link and activate its existing disabled creator cards.
(() => {
  "use strict";
  const root=document.getElementById("editor");
  if(!root)return;
  const categories=new Set(["photo-models","photo-presets","video-presets","video-templates"]);
  const category=()=>location.hash.split("?")[0].split("/")[1];
  const href=type=>"./index.html#/create-tool?type="+encodeURIComponent(type);
  const cardLabel=new Set(["Create your own","Train your own model"]);
  function sync(){
    const type=category(),landing=root.querySelector("main[data-edit-landing]");
    if(!landing || !categories.has(type)){root.querySelector(".p2-catalog-entry")?.remove();return;}
    let entry=landing.querySelector(".p2-catalog-entry");
    if(!entry){
      entry=document.createElement("div");
      entry.className="p2-catalog-entry";
      const link=document.createElement("a");
      link.textContent="＋ Create a tool";
      entry.append(link);
      const nav=landing.querySelector("nav");
      if(nav)nav.after(entry);else landing.prepend(entry);
    }
    entry.querySelector("a").setAttribute("href",href(type));
    // Only these exact creator card labels are upgraded; all other disabled demo controls stay disabled.
    for(const card of landing.querySelectorAll("a.CatalogBrowser-module-scss-module__RHf2sa__trainCard,button.CatalogBrowser-module-scss-module__RHf2sa__trainCard")){
      if(cardLabel.has(card.textContent.trim())){
        card.dataset.creatorEntry="true";
        card.removeAttribute("aria-disabled");
        card.removeAttribute("disabled");
        if(card.tagName==="A"){
          card.setAttribute("href",href(type));
          card.setAttribute("tabindex","0");
        }
      }
    }
  }
  root.addEventListener("click",event=>{
    const card=event.target.closest("[data-creator-entry]");
    if(!card || !categories.has(category()))return;
    if(card.tagName==="A" && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)){event.stopImmediatePropagation();return;}
    event.preventDefault();event.stopImmediatePropagation();
    location.href=href(category());
  },true);
  new MutationObserver(sync).observe(root,{childList:true,subtree:true});
  window.addEventListener("hashchange",sync);
  sync();
})();
