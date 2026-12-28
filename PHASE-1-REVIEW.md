# Phase 1 — Tool-page refinement

## Review routes
Run `node preview.cjs --no-open` from a complete checkout and use the printed local URL. The starter remains offline-first; no accounts, API keys or installs are required for the prebuilt demo. The original marketplace/feed bundles remain unchanged.

- Five Shot Sunlit Architecture Montage: `index.html#/video-presets/clip-five-shot-sunlit-architecture-montage`
- Photo model: `index.html#/photo-models/model-iris`
- Photo preset: `index.html#/photo-presets/preset-pink-silk`
- Video template: `index.html#/video-templates/film-golden-penthouse`
- Sample deep link: `index.html?sample=1&example=creator-five-shot-sunlit-architecture-montage#/video-presets/five-shot-sunlit-architecture-montage`
- Existing feed: `index.html#/feed/video-presets`; select a post and use Recreate.

The tool page now uses the existing standalone JavaScript detail renderer for both marketplace and sample routes, to avoid maintaining two divergent workflows. React is retained for the marketplace, feed and comparison routes. `build-tool-catalog.cjs` generates `tool-catalog.js` from the existing catalog, variants, creator showcase pairs, cue sheets and stock feed fixture; the main build regenerates it. Relative asset paths are unchanged.

## Phase 1 acceptance checklist
- Mobile-first title, description, before/after or source-to-video, and primary Upload action.
- Each creator-described required input has an ordered upload slot; good source examples shown where supplied. Missing originals are explicitly identified, not fabricated.
- Creator examples and exact-tool community examples from both fixture feeds, with original/output pairs preserved and an accessible View examples link.
- Five-shot video synchronizes highlighted source photos to the existing timeline on play/seek/end; multiple shots are distinguishable.
- Choose files locally or use creator samples; required, empty, wrong-type, corrupt and duplicate inputs are checked. User confirms visual suitability; this is not semantic AI validation.
- Review, simulated loading, cancel, result/error, download existing result, optional rights-confirmed demo publication, tool sharing.
- Native file inputs, keyboard-accessible controls, reduced-motion styles, responsive layout and poster-led lazy loading.

## Mocked or deferred
- No upload is transmitted. AI editing is simulated with the supplied example, not the visitor's photo. RAW formats are extension-checked only; no RAW decoder. Video/photo semantic matching is manual.
- Publication only stores tool and example IDs plus confirmation and timestamp in browser storage. It does not add a public feed post; rights confirmation is required and filenames, user photo data, EXIF and location are not persisted. Moderation, reporting, live feed integration and server-side abuse safeguards are Phase 3.
- Download is the supplied result; sharing currently shares the tool deep link. Public work deep links/share cards, referrals and invite tracking are Phase 4.
- Accounts, billing, ranking, referral and real analytics systems are not connected.
- The prompt references homepage/pricing screenshots, but no separate attachment was available here. Existing signed-out navigation, supplied brand asset, Geist, dark/glass/mint tokens and a subtle binary-house motif were used. No public deployment or merge to main was performed.

## Verification
`node --test tests/tool-page.test.cjs`: four dependency-free checks passed (95 marketplace tool variants, 42 sample-tool routes, stock feed link resolution, required-input flow, wrong/empty file type, matched demo inputs, review and simulated generation, opt-in publication and exact-tool gallery filtering). JS syntax checked. The repository tree was checked for primary result and before-source paths. Missing before images in the starter are not manufactured.

A full browser execution was attempted, but the local Chromium executable was absent and the remote browser could not reach the local preview. Therefore screenshots, physical-phone usability, real video playback synchronization, touch interaction, actual file decoding and visual overflow/contrast have not yet been independently verified. The test DOM is a fixture, not a browser. Do not treat Phase 1 as visually accepted until the review routes are opened on phone and desktop.

### Suggested manual check
1. At a 390 × 844 and 320 × 568 viewport, verify title, outcome and Upload remain visible early, with no sideways overflow.
2. Play/pause/seek the five-shot clip and select each input thumbnail. Check both window views and their distinct examples.
3. Choose a wrong-format file, correct it, fill remaining slots, check inputs and generate; cancel once and retry.
4. Test rights confirmation, local-only publish state, result download, sharing, Back and exact-tool examples.
5. Repeat on a wide desktop and with reduced motion enabled.
