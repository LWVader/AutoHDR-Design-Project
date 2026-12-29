import { catalogSlug } from "../config/catalog-navigation";
import { ALL_MODEL_CATEGORIES } from "../config/new-models-navigation";
import { PHOTO_PRESET_CATEGORIES } from "../config/photo-preset-categories";
import {
  FEATURED_VIDEO_PRESET_ID,
  VIDEO_PRESET_CATEGORIES
} from "../config/video-preset-categories";
function catalogAsset(asset) {
  return window.KIT.display[window.KIT.catalog.findIndex((a) => a.id === asset.id)];
}
function knownNumber(value) {
  return value != null && Number.isFinite(value) && value >= 0 ? value : void 0;
}
function compareKnown(a, b, direction) {
  if (a == null) return b == null ? 0 : 1;
  if (b == null) return -1;
  return (a - b) * direction;
}
function creatorName(value) {
  const name = String(value || "").trim();
  return !name || /^\?+$/.test(name) ? "Creator not listed" : name;
}
function creatorPriority(asset) {
  const name = creatorName(asset.creator);
  return name === "AutoHDR" ? 1 : name === "Creator not listed" ? 2 : 0;
}
function orderCatalogAssets(list, task, sort = "featured") {
  const price = asset => {
    const display = asset.catalogCard || catalogAsset(asset) || {};
    return knownNumber(display.credits) ?? knownNumber(asset.credits) ??
      (display.category === "video" && display.isPreview ? 30 : undefined);
  };
  if (sort === "name") return [...list].sort((a,b) => a.title.localeCompare(b.title));
  if (sort === "price-asc" || sort === "price-desc")
    return [...list].sort((a,b) => compareKnown(price(a),price(b),sort === "price-asc" ? 1 : -1));
  // Featured is stable catalog order, with named independent photographers first.
  return [...list].sort((a,b) => task === "models" ? creatorPriority(a)-creatorPriority(b) :
    task === "video" ? Number(b.id === FEATURED_VIDEO_PRESET_ID)-Number(a.id === FEATURED_VIDEO_PRESET_ID) : 0);
}
function filterCatalogAssets(assets, task, primary, sort, query = "") {
  const family = task === "all" ? assets : assets.filter((asset) => asset.kind === task);
  const activeTags = primary === "all" ? [] : [primary];
  const terms = String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
  return orderCatalogAssets(
    family.filter((asset) => {
      const text = [asset.title, creatorName(asset.creator), asset.summary, ...(asset.categories || [])].join(" ").toLowerCase();
      if (!terms.every(term => text.includes(term))) return false;
      if (task === "all") {
        const selectedKind = ALL_MODEL_CATEGORIES.find(
          (category) => category.value === primary
        )?.kind;
        return !selectedKind || asset.kind === selectedKind;
      }
      return activeTags.every((tag) => {
        const categories = task === "video" ? VIDEO_PRESET_CATEGORIES : task === "photo" ? PHOTO_PRESET_CATEGORIES : [];
        const category = categories.find((item) => item.label === tag);
        return asset.categories.some(
          (value) => catalogSlug(value) === catalogSlug(tag)
        ) || (category ? category.tags.some((value) => asset.categories.includes(value)) : false);
      });
    }),
    task,
    sort
  );
}
export {
  catalogAsset,
  creatorName,
  filterCatalogAssets,
  orderCatalogAssets
};
