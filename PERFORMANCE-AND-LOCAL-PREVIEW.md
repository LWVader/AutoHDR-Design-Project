# Performance and working local previews — December 30, 2026

## What changed

- Integrated the supplied creator files, preserving prompt entry, photo/result upload, drag-and-drop, live comparison, and local tool publication. Added validation, stale-request guards, cleanup of object URLs, prompt persistence, live prompt preview, and a working browser effect.
- New Upload now chooses a supported photo model, photo preset or photo-based tour. Individual tool pages preserve their labeled input slots. Uploaded photos no longer return the unrelated catalog output: a new JPEG is encoded from the input pixels. Video tools encode a silent montage from the selected images/clips. The sample-input path continues to show its exact original paired example.
- Browser-only output is clearly labeled, private, downloadable, and optionally shareable as a file with rights confirmation. It cannot count as a public feed/ranking publication. Current photo styles approximate named looks, including Smoke & Ember; arbitrary text prompts are not interpreted by an AI model. Source images are not transmitted or persisted.
- Removed the duplicated React detail renderer and runtime measured marketplace tab animation, retained ordinary selected tab controls and existing marketplace design. Deferred the browser-processing implementation until the New Upload action; static tool and creator views load the shared processor directly.
- Prioritized and preloaded the default marketplace first image and route assets directly in the initial HTML (CSP-hashed script). Inlined the tiny tooltip CSS. Reduced eager card images to the visible column count. Reduced forced layout reads and suspended background particles when hidden.
- Added 43 content-fingerprinted WebP card renditions for the initially visible nine cards in all four catalog categories (840px longest edge for after images, 280 for before insets; only keep renditions with meaningful byte savings). Original images are unchanged for full tool pages. Across these 62 source/role pairs, total potential transfer is about 2.36 MB lower when all those cards are visited; this is not a per-page Lighthouse saving.
- Versioned public JS/CSS and fingerprinted thumbnails can be reused across controlled repeat visits via a bounded service-worker cache. GitHub Pages controls HTTP Cache-Control, so the first-load HTTP cache-lifetime audit cannot be fully resolved by this project. The cache excludes navigation, private media, video ranges and external origins.

## Comparable Lighthouse audit

Mobile Lighthouse 13.9.1, simulated throttling, Photo Presets route on identical local static HTTP servers. Baseline editor and HTML verified by Git object hash against current main. A direct live Lighthouse run failed with ERR_EMPTY_RESPONSE; these local results are not measurements of production GitHub Pages. Missing preview assets required for this route were retrieved from the user's deployed repo; baseline also had an unused tabs texture 404 which the replacement native tabs removed.

| Metric | Main baseline | Refined local build |
| --- | ---: | ---: |
| Performance | 67 | 97 |
| LCP | 11.8 s | 2.2 s |
| Total blocking time | 210 ms | 80 ms |
| CLS | 0 | 0 |
| Total transferred | 2,497 KiB | 1,386 KiB |
| Render-blocking estimated savings | 110 ms | 0 ms |
| Image delivery estimated savings | 106 KiB | 8 KiB |
| Forced reflow insight | Flagged | Passed |
| LCP request discovery insight | Flagged | Passed |
| Network dependency tree insight | Flagged | Passed |
| Cold HTTP cache-lifetime estimated savings | 2,493 KiB | 1,381 KiB |

These are single lab runs; outcomes vary by device, host, network and selected tool. Lighthouse's cold cache estimate remains because the local static server and GitHub Pages do not expose immutable cache header configuration. Browser testing independently verified the service worker cached public versioned JS and thumbnails and served repeat-visit JS from the service worker. No cache storage contained navigation HTML or uploaded files.

## Verified workflow and constraints

- Automated: run `npm run build` and `node --test tests/*.test.cjs`.
- Browser: tested phone marketplace → Smoke & Ember → invalid-file feedback → upload → check → new JPEG → download; creator prompt preview → upload → run → rights confirmation → saved tool → uploaded-file result; five-shot video → five uploads → 12.07-second MP4 download; sample example generation preserved; New Upload → tool selection → downloadable local result; desktop tab navigation; repeat-visit cache and CSP checks.
- Browser photos support JPEG, PNG, WebP and AVIF on tool pages; creator input panel supports JPEG, PNG and WebP. RAW formats must be exported first. Photo preview resolution is capped at 2048 px; exposure blending is not AI registration/deghosting; video is a silent montage, not synthesized motion. Multi-reference photo presets use the primary frame only, explicitly disclosed. Video requires supported canvas MediaRecorder.
- The static demo has no AI inference API, billing, accounts, storage, public moderation or actual model training. For actual prompt-following AI processing, add an authenticated server-side inference endpoint using an approved provider and a secure secret store; do not put any API key in static JavaScript.

No live deployment was performed. Review the pull request and merge it to trigger the established GitHub Pages workflow.

## Video Presets mobile follow-up

The reported production audit used the older `45c8f3dc18a7d9f6` release. PR #8 had been merged at 20:57:48 UTC, but its Pages build was still queued at verification. A cache-busted request to the public Pages origin also returned the old release. The production report therefore cannot verify the PR #8 changes.

Reproduced the default marketplace route on a local static HTTP server with mobile Lighthouse. The PR #8 build already used a preloaded, high-priority arrival-poster WebP and compressed input insets, passed render-blocking, LCP discovery, forced reflow, and dependency-chain insights, and left a 49 KiB estimated image-delivery opportunity (Final Cut Pro's 240×240 PNG). This follow-up uses a 96×96 compressed WebP for that 24 CSS-pixel icon and lazy-loads it. It also renders the supplied AutoHDR SVG (which embeds a large raster) at a 144×144 lossless WebP plus a 64×64 PNG favicon, with the original source artwork retained. Public fingerprinted logo/icon files are included in the existing limited repeat-visit cache.

| Mobile lab metric, default Video Presets | PR #8 local | Follow-up local |
| --- | ---: | ---: |
| Performance | 76 | 83 |
| LCP | 1.3 s | 1.3 s |
| Total blocking time | 990 ms | 710 ms |
| Transferred bytes (local HTTP) | 1,367 KiB | 1,153 KiB |
| Estimated image delivery savings remaining | 49 KiB | 0 KiB |
| Render blocking / forced reflow / LCP discovery / dependency tree | Passed | Passed |
| Cold HTTP cache-lifetime opportunity | 1,362 KiB | 1,147 KiB |

Single local lab runs, not production results; performance scores and blocking times vary. The local static server does not use the same response compression or cache policies as Pages. GitHub Pages' observed 10-minute HTTP TTL is controlled by the host, not the site's JS or HTML. The service worker helps on controlled repeat visits but cannot remove the cold HTTP cache warning; use a configurable CDN/static host for long-lived immutable asset headers while keeping HTML revalidated. No additional preconnects are warranted for the same-origin critical resources. 31 automated tests pass.
