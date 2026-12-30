import { useState } from "react";
import { familyTitleSplit, gridMembers } from "@/shared/listing/config/modelRegistry";
import { SHOWCASES } from "@/app/edit/_config/showcases";
import demoComparisons from "@/demo-comparisons.json";
import cardThumbs from "@/card-thumbs.json";
import { ChevronRightIcon } from "@/shared/icons/ChevronRightIcon";
import { creatorName } from "./catalog-results";

// Use a matched pair from the same supplied example, or a separately marked
// illustrative pair. Never combine an unrelated original with a catalog result.
function proofFor(source, member, members) {
  if (member.beforeImage && member.afterImage)
    return { before: member.beforeImage, after: member.afterImage };
  if (members.length === 1 && demoComparisons.pairs[source.id])
    return { ...demoComparisons.pairs[source.id], illustrative: true };
  if (source.kind === "models" && members.length === 1) {
    const pair = SHOWCASES.find(item => "model-" + item.key === source.id)?.pairs?.[0];
    if (pair) return pair;
  }
  if (members.length === 1 && source.before && source.after)
    return { before: source.before, after: source.after };
  if (member.playSrc && source.inputs?.[0]?.url && source.inputs[0].kind !== "video" && !/\.(mp4|webm|mov)$/i.test(source.inputs[0].url))
    return { before: source.inputs[0].url, after: member.image, video: true };
  return { after: member.afterImage || member.image || source.poster, video: Boolean(member.playSrc) };
}
function priceFor(asset) {
  if (Number.isFinite(asset.credits)) return asset.credits + (asset.credits === 1 ? " credit" : " credits");
  if (asset.category === "video" && asset.isPreview) return "$30";
  return "Price not listed";
}
export function CatalogModelCard({ asset, source, eager = false, priority = false }) {
  const members = gridMembers(asset.family);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const member = members[selectedIndex] ?? members[0];
  const { base, variantOf } = familyTitleSplit(asset.family);
  const proof = proofFor(source, member, members);
  const generated = source.exampleProvenance === "ai-generated-demo";
  const title = base || member.title;
  const creator = creatorName(source.creator || asset.author);
  const modelHref = member.url;
  const [path, query] = modelHref.split("?");
  const galleryHref = path + "/outputs" + (query ? "?" + query : "");
  const description = member.text || source.summary || (proof.video ? "Preview the video and its required inputs." : "Explore the finished look.");
  const price = priceFor(asset);
  return <article className="p5-card">
    <a href={modelHref} className="p5-card-visual" aria-label={`Open ${member.title} tool`}>
      <img className="p5-result-photo" src={cardThumbs.after[proof.after] || proof.after} alt={`${title} ${proof.illustrative ? "illustrative" : "catalog"} ${proof.video ? "video poster" : "result"}`} loading={eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" />
      <span className="p5-photo-label p5-after-label">{proof.video ? "Video preview" : proof.before ? "After" : "Result"}</span>
      {proof.before && <span className="p5-before-inset"><img src={cardThumbs.before[proof.before] || proof.before} alt={proof.video ? "Source photo" : "Before photo"} loading="lazy" fetchPriority="low" decoding="async" /><span className="p5-photo-label">{proof.video ? "Input" : "Before"}</span></span>}
      {(generated || proof.illustrative) && <span className="p5-illustrative">{generated ? "AI demo" : "Illustrative demo"}</span>}
    </a>
    <div className="p5-card-content">
      <div className="p5-card-title-row"><h2><a href={modelHref}>{title}</a></h2><span className="p5-price" title="Prototype price; no billing">{price}</span></div>
      <p className="p5-style">{description}</p>
      <p className="p5-creator">{creator === "Creator not listed" ? creator : "By " + creator}</p>
      {proof.illustrative && <p className="p5-proof-note">AI-generated illustration, not model output.</p>}
      {generated && <p className="p5-proof-note">AI-generated creative example; demo preset.</p>}
      {!proof.before && !proof.video && <p className="p5-proof-note">Original not supplied</p>}
      {members.length > 1 && <label className="p5-variant"><span>Variant</span><select aria-label={`${title} variant`} value={selectedIndex} onChange={e => setSelectedIndex(Number(e.target.value))}>{members.map((item,i) => <option key={item.key} value={i}>{variantOf(item) || item.title}</option>)}</select></label>}
      <div className="p5-card-actions"><a className="p5-examples" href={galleryHref}>{proof.video ? "Watch examples" : "View examples"}</a><a className="p5-open-tool" href={modelHref}>Use tool <ChevronRightIcon /></a></div>
    </div>
  </article>;
}
