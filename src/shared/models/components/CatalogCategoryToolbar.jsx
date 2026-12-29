import { NEW_MODEL_CATEGORIES } from "../config/new-models-navigation";
import { CATALOG_SORT_OPTIONS } from "../config/catalog-sort";
export function CatalogCategoryToolbar({ kind, category, onCategory, sort, onSort, query, onQuery }) {
  return <div className="p5-toolbar" aria-label="Find a tool">
    <label className="p5-search"><span>Search tools</span><input type="search" aria-label="Search tools by name, creator or style" placeholder="Search name, creator or style" value={query} onChange={e=>onQuery(e.target.value)} /></label>
    <label className="p5-filter"><span>{kind === "models" ? "Creator type" : "Category"}</span><select value={category} onChange={e=>onCategory(e.target.value)}>{NEW_MODEL_CATEGORIES[kind].map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    <label className="p5-filter"><span>Sort by</span><select value={sort} onChange={e=>onSort(e.target.value)}>{CATALOG_SORT_OPTIONS.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
  </div>;
}
