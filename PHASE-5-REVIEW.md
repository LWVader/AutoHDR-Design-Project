# Phase 5 — Marketplace refinement (review)
 
## Business intent
Make the existing AutoHDR marketplace feel like a professional buying and discovery experience. Photography is the evidence; the interface should help people choose a look or workflow without friction. Preserve the original React/static architecture, Geist typography, dark surfaces, mint accent, relative routes, and existing Phase 1–4 behavior.

## 5A — Credibility and navigation
- Restore the desktop header scrim so scrolling text and photography do not pass visibly behind the AutoHDR logo.
- Replace the unverifiable superlative with “Find your signature photo editing style,” accurately acknowledging independent creators and AutoHDR models.
- Editorial is labeled “Creator not listed”; no creator identity is guessed.
- Remove fictional ratings and edit counts from purchase-oriented cards and remove popularity-based sorting. Retain explicitly simulated community ratings and leaderboards.
- Featured photo models prioritize 11 named independent creators, then 13 AutoHDR models, then the uncredited Editorial model. Both creator/AutoHDR category filters remain.

## 5B — Selection and proof
- Full photo/result previews with a permanently visible matched before inset when one exists, not a hover-only state. Video covers show their actual source-photo inset where available; clicking the tool opens its existing video player.
- Catalog style descriptions, clear prototype credit prices, creator, variant picker, exact-tool example route, and clear use-tool link.
- Existing matched showcase pairs for Luma, Folio, Pulse, and Melt, and existing per-variant pairs elsewhere. Output-only examples are explicitly identified without fabricating an original.
- Three new illustrative before/after pairs for Pure, True, and Luxe, identified on cards and detail heroes as AI-generated illustrations, **not actual model outputs or creator photographs**. Supplied real catalog imagery and paired examples remain in each curated gallery.
- Search across names, creators, style descriptions and category tags; Featured, name and prototype price sorts; clear empty state and URL-backed filters.
- Creator publishing is a slim full-width strip after the first row (first card on phones), not a competing product tile. Existing integration links remain at the bottom of the marketplace.

## 5C — Phone browsing
- Explicit tool-type selector exposes all five destinations without horizontal swiping. Search, category/creator filter, sort, variant and price are available at phone widths.
- Single-column photography cards on phones, two on tablets, three on wide screens. Preserve desktop tabs. Visible focus, 44px primary controls, reduced-motion CSS, lazy-loaded fixed-aspect images and no autoplay on catalog cards (actual videos remain playable on tool pages).

## 5D — Upload clarity
- For RAW-capable photo models only, show the same illustrative room in dark, middle, bright and balanced HDR exposure frames; describe the JPEG alternative and same-composition requirement.
- Guide images are illustrative WebP files, not actual RAW files, measured exposures or tool outputs. Their EV labels are educational examples.
- The generated illustrative pairs and bracket guidance are stored in `assets/demo/phase-5/` with replaceable references in `src/demo-comparisons.json`. Do not substitute an unrelated original for a result.
- All uploads, generation, results, credits and creator publishing remain browser-only simulations; the existing opt-in rights and moderation controls are unchanged.

## 5E — Verification
- `npm ci` completed; `npm run build` completed. Committed source and regenerated static bundles.
- `node --test tests/*.test.cjs`: 24 passing; 95 catalog variants, 438 feed media placements, exact Recreate links, creator workflow, opt-in publishing, share/referral behavior, and added catalog discovery/demo provenance checks.
- Headless Chromium browser: desktop header scrim after scroll, search by creator/style, direct and Back navigation, phone category/price sorting, empty results + clear, Pure illustrative comparison, RAW guide, upload sample → review → generate demo, all four catalog types. Widths 320/375/390/768/1280/1440 checked for no horizontal overflow. No JavaScript page errors observed.
- Workspace preview used a partial local asset copy (the complete existing media remain in GitHub); original repository paths were checked. New demo assets were locally opened and tested. No production deployment, physical-phone test, complete accessibility audit or live processing/billing test is claimed.
 
## Production handoff
Replace the generated pairs and guide with consented, accurately paired real photos before presenting comparisons as actual model proof. Replace the prototype-only credits and simulated ratings, leaderboards, reports, accounts, referrals and publishing infrastructure with authenticated production services. No real upload, AI processing, billing, account creation, moderation enforcement, or fraud prevention is implemented by this static demo.
