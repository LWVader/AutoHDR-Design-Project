"use client";
import "./catalog.css";
import { Fragment, useState } from "react";
import { Button } from "@/shared/components/Button";
import { catalog } from "@/fixtures";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { ChevronRightIcon } from "@/shared/icons/ChevronRightIcon";
import { resolveCatalogOption } from "../config/catalog-navigation";
import { NEW_MODEL_CATEGORIES } from "../config/new-models-navigation";
import { familyLabels } from "../types";
import s from "./CatalogBrowser.styles";
import { CatalogCategoryToolbar } from "./CatalogCategoryToolbar";
import { CatalogIntegrationLinks } from "./CatalogIntegrationLinks";
import { CatalogIntro } from "./CatalogIntro";
import { CatalogModelCard } from "./CatalogModelCard";
import { catalogAsset, filterCatalogAssets } from "./catalog-results";
const COLLAPSED_MODEL_COUNT = 9;
const kinds = {models:"photo-models",photo:"photo-presets",video:"video-presets",templates:"video-templates"};
function CatalogBrowser({ kind, category, onCategory, sort, onSort, query, onQuery }) {
  const [expandedFor, setExpandedFor] = useState("");
  const narrow = useMediaQuery("(max-width: 560px)");
  const medium = useMediaQuery("(max-width: 1000px)");
  const columns = narrow ? 1 : medium ? 2 : 3;
  const selectedCategory = resolveCatalogOption(category, NEW_MODEL_CATEGORIES[kind])?.value ?? "all";
  const selectionKey = `${kind}/${selectedCategory}/${sort}/${query}`;
  const expanded = expandedFor === selectionKey;
  const results = filterCatalogAssets(catalog, kind, selectedCategory, sort, query);
  const visibleResults = expanded ? results : results.slice(0, COLLAPSED_MODEL_COUNT);
  const isModel = kind === "models";
  const creatorStrip = <section className="p5-creator-strip" aria-label="Creator publishing"><div><h2>{isModel ? "Train your own model" : "Create your own tool"}</h2><p>Share your signature workflow. Set up a draft and preview your tool.</p></div><a href={"#/create-tool?type=" + kinds[kind]}>{isModel ? "Create a model" : "Create a tool"} <ChevronRightIcon /></a></section>;
  return <div className={s.contents + " p5-marketplace"}>
    <CatalogIntro kind={kind} />
    <CatalogCategoryToolbar kind={kind} category={selectedCategory} onCategory={onCategory} sort={sort} onSort={onSort} query={query} onQuery={onQuery} />
    <section className="p5-library" aria-label={`${familyLabels[kind]} examples`}>
      <div className="p5-results-heading"><p role="status" aria-live="polite">{results.length} {results.length === 1 ? "tool" : "tools"}</p><p>Demo catalog · prices illustrative</p></div>
      <div className="p5-grid">
        {visibleResults.map((asset,i) => <Fragment key={asset.id}><div data-asset-id={asset.id} data-asset-kind={asset.kind}>
          <CatalogModelCard asset={catalogAsset(asset)} source={asset} eager={i < columns} priority={i === 0} />
        </div>{i === Math.min(columns-1,visibleResults.length-1) && creatorStrip}</Fragment>)}
      </div>
      {results.length > COLLAPSED_MODEL_COUNT && <div className={s.showMore}><Button variant="dark" onClick={() => setExpandedFor(expanded ? "" : selectionKey)} aria-expanded={expanded}>{expanded ? "Show less" : `Show all ${results.length} tools`} <span className={expanded ? "-rotate-90" : "rotate-90"}><ChevronRightIcon /></span></Button></div>}
      {!results.length && <div className={s.empty}><h3>No tools match.</h3><p>Try a different name, creator or category.</p><Button variant="glass" size="sm" onClick={() => {onQuery("");onCategory("all");}}>Clear filters</Button></div>}
    </section>
    {!results.length && creatorStrip}
    <div className="p5-integrations"><CatalogIntegrationLinks kind={kind} /></div>
  </div>;
}
export { CatalogBrowser };
