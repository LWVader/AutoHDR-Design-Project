// Do not rank products using fictional popularity or review metrics.
const CATALOG_SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "name", label: "Name A–Z" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" }
];
function resolveCatalogSort(value) {
  return CATALOG_SORT_OPTIONS.find(option => option.value === value)?.value ?? "featured";
}
export { CATALOG_SORT_OPTIONS, resolveCatalogSort };
