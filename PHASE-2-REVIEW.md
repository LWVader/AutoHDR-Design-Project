# Phase 2 — Creator publishing

This is a refinement of the existing offline kit. Phase 1's generated-output workflow and the original React marketplace/feed are preserved. No real platform actions are enabled.

## Review walkthrough

1. Run `npm start` (the existing static preview server). Open Models and choose **Create a tool**. Desktop creator cards also link to the studio. Direct route: `index.html#/create-tool?type=video-presets`.
2. Enter a tool name and a concise tool description. The optional creator display name is not an authenticated identity.
3. Choose an optional **supplied** example pair. For the five-shot preset, select Five Shot Sunlit Architecture Montage, then **Use example’s inputs**. This explicitly replaces the ordered input schema with the supplied descriptions.
4. Give every required input a name, media type, and useful description. Add, remove or reorder inputs as needed. Structural changes remove the paired example rather than wrongly associating its output with modified inputs. Editing descriptions alone retains the example.
5. Compare the result in Live preview. On desktop it updates beside the form; on mobile switch between Edit tool and Live preview. The preview and published detail page share hero, comparison, media and input-guide rendering. Phone/expanded preview sizes illustrate the responsive layout; preview upload controls are not functional.
6. Try **Review & publish** with a blank description. The form blocks review and focuses the error summary. Fill in the missing fields and review again. Explicitly confirm rights before the local publish button is enabled.
7. Choose **Open tool page**. With an example attached, use the creator sample inputs, check them and generate the existing result; no actual image generation occurs. Without a paired example, the tool page clearly states demo generation is unavailable.
8. Save draft to retain it in the current browser, or use **Your local tools** to edit or open published demo tools. Local tools are not listed in the public marketplace/feed and cannot be shared publicly. Editing a tool requires another rights confirmation.

## Scope and simulated features

- Existing Geist, dark/mint styling, binary-house motif, locally supplied imagery, and responsive tool-page system retained.
- Browser-only draft and publication records contain descriptions, ordered input definitions and supplied example IDs. No real media upload, location/EXIF extraction, creator account, verification, storage backend, public publication or new community ranking/referral mechanics. Avoid sensitive addresses/client details in free-text descriptions.
- Optional example sets are supplied fixtures, not an arbitrary creator media uploader. A tool without paired example media is publishable locally, but cannot generate a demo result.
- Marketplace entry is a small static compatibility script alongside the existing prebuilt React bundle; no generated bundle has been manually edited. A future React rebuild can move the publishing entry into the catalog components.
- Phase 3 and Phase 4 remain out of scope.

## Verification

`node --test tests/*.test.cjs` — 10 passing automated tests, including 95 existing catalog variants, 42 sample routes, field validation (including whitespace), matched four-category example sets, five-shot ordering/timing, draft recovery, explicit rights confirmation, safe text escaping, route loading, and the local tool's Phase 1 result flow.

All changed JavaScript passes `node --check`. These are dependency-free model/route/workflow tests using DOM doubles, not visual or assistive technology QA. The available environment does not contain a working browser executable; mobile/desktop live rendering, playback and touch QA remain a review step.
