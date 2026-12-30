"use client";
import { useRouter, useSearchParams } from "@/routing";
import { useState, useEffect } from "react";

import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { ListingCreateTour } from "@/offline";
import { resolveCatalogOption } from "@/shared/models/config/catalog-navigation";
import {
  resolveCatalogSort
} from "@/shared/models/config/catalog-sort";
import { NEW_MODEL_CATEGORIES } from "@/shared/models/config/new-models-navigation";
import {
  EDIT_LANDING_TABS,
  editLandingHref,
  editLandingTab
} from "../_config/edit-landing";

import s from "./EditLanding.styles";
import { CatalogBrowser } from "@/shared/models/components/CatalogBrowser";
function EditLanding() {
  const params = useSearchParams();
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const selected = editLandingTab(params.get("tab"));
  const sort = resolveCatalogSort(params.get("sort"));
  const categoryOption = selected.kind ? resolveCatalogOption(
    params.get("category"),
    NEW_MODEL_CATEGORIES[selected.kind]
  ) : void 0;
  const category = categoryOption?.value ?? "all";
  const [query, setQuery] = useState(params.get("q") || "");
  useEffect(() => {setQuery(params.get("q") || "");}, [selected.id, params.get("q")]);
  function changeQuery(value) {
    setQuery(value);
    const url = new URL(location.href);
    const [path, search] = url.hash.split("?");
    const q = new URLSearchParams(search);
    if (value) q.set("q", value); else q.delete("q");
    url.hash = path + (q.size ? "?" + q : "");
    history.replaceState(history.state, "", url);
  }
  const navigate = (tab, nextCategory, nextSort = sort) => {
    router.push(
      editLandingHref(tab === selected.id ? location.hash.split("?")[1] || "" : "", tab, nextCategory, nextSort),
      {
        scroll: false
      }
    );
  };
  return <main className={s.landing} data-edit-landing>
      <nav
    className={s.navigation + " p5-main-nav"}
    aria-label="Create a listing"
  >
        {isMobile ? <label className="p5-mobile-type"><span>Tool type</span><select aria-label="Tool type" value={selected.id} onChange={event => navigate(event.target.value)}>{EDIT_LANDING_TABS.map(tab => <option key={tab.id} value={tab.id}>{tab.label}</option>)}</select></label> : <div className="p5-light-tabs" role="group" aria-label="Tool type">{EDIT_LANDING_TABS.map(tab=><button type="button" key={tab.id} aria-pressed={selected.id===tab.id} onClick={()=>tab.id!==selected.id&&navigate(tab.id)}>{tab.label}</button>)}</div>}
      </nav>
      {selected.kind ? <CatalogBrowser
    key={selected.kind}
    kind={selected.kind}
    category={category}
    onCategory={(next) => navigate(selected.id, next)}
    sort={sort}
    query={query}
    onQuery={changeQuery}
    onSort={(next) => navigate(selected.id, category, next)}
  /> : <ListingCreateTour className={s.upload} hideHeadingOnMobile />}
    </main>;
}
export {
  EditLanding
};
