# Phase 4 — Growth and sharing

## What changed

Phase 4 extends the existing static tool and community experience, without replacing the design system, data, media, or prebuilt stack.

- **Share work:** from any feed card or opted-in demo publication, preview a 1080 × 1920 Story or Reels cover PNG. Cards use the dark AutoHDR palette, binary house and supplied photo/video still, preserve the entire result, and include creator attribution and Recreate messaging. Download the PNG and copy the exact work URL or a caption containing it. The native share sheet is available where supported. The Reels cover is a still image, not a newly generated video.
- **Direct work links:** open the individual supplied result, creator and matching Recreate action instead of dumping the recipient into the general feed. No sign-in gate. Links use a validated post/media or matched example/variant identifier. Ordinary fixture links keep the supplied sample creator profile. A locally published result uses the generic “Guest demo creator” label, not an account identity. Private custom definitions are excluded; share their original supplied example/tool instead, with a notice.
- **Invite:** a voluntary anonymous code can be attached to a work link. The Invite page shows distinct prepared/copied links and share sheets, and incoming first-touch milestones (opened, recreated, generated, locally published, joined demo). Counts start at zero and reflect only local activity. No contact imports, fake notifications, rewards, or scarcity.
- **Recognition and loop:** the existing local publication/my work/profile, category recognition and challenges remain available. A local publication receives the profile's published-demo-work badge. Share from the result, feed, or Invite route. Local contributions do not affect the fixture leaderboards. Publishing, including sharing a personal demo result, needs explicit rights confirmation.

## Review route and walkthrough

Run `npm start` (no build/install for the static kit).

1. Open `index.html#/feed/shoot`; share a card. Select Story, then Reels cover. Download each PNG and copy the work link/caption.
2. Open the copied link in another browser or private window on the same reachable host: exact result, sample creator, Recreate. Try a different media item in a photoshoot.
3. Click Recreate; set the supplied sample inputs, review, confirm, generate, choose Share result. Confirm photo rights to save a local demo publication and open its share composer. Visit My work and Your creator profile.
4. Open `index.html#/feed/invite`. Prepare an invite for the supplied five-shot example or a locally published example. Copy link, then open it in a separate browser context. Recreate, generate, publish, and optionally Join demo. Return to the recipient's Invite page and confirm the actual local milestones. Repeat opens and reopens do not increment the same first-touch record. The sender cannot see the recipient's conversion counts because there is no server.
5. Open a self-invite; confirm that it is not counted. Report/hide a work and check that the direct share route respects the local hide. Clear invite activity: publications and ratings remain unchanged; own invite code and joined marker are retained.
6. Test mobile and desktop layouts, keyboard/escape/modal focus, reduced motion, browser Back, download, and native share on target devices.

## Privacy and prototype boundaries

Only bundled media and allowlisted identifiers in share links; no uploaded file, custom descriptions, EXIF, addresses, or recipient contact information are serialized. PNG render uses the supplied still and encodes a new raster; a visible link is copied separately rather than printing a non-clickable long URL on the image. A local/file/loopback URL requires a reachable host for another device.

All uploading, AI processing, accounts, actual public publishing, identity verification, referral analytics, ratings/ranking abuse prevention, and reporting/moderation remain mocked, fixture-based, or local. No external network service, database or analytics dependency was added. Referrals are browser-local and anonymous, not real registrations, conversions or cross-device analytics. One first-touch record per invite code per browser, explicit demo join, matched tool signature and ordered milestones; no claim of server-side fraud protection. Rankings continue to use supplied sample votes only. Production needs authenticated publication IDs, verified creator profiles, consent/rights moderation and server-enforced voting/referral controls if these features go beyond the design challenge.

## Validation

- `node --test tests/*.test.cjs`: 21 passing checks (including all previous phases).
- 244 posts / 438 feed media placements validated for exact post, creator, work and tool. 170 catalog, sample, stock snapshot routes checked across separate storage contexts.
- Actual tool controller tested from inbound invite through Recreate, input review, generated supplied result, explicit rights confirmation, local publication, exact share URL and optional demo join. Tests use a small DOM double.
- Share card geometry checked in both sizes; both actual video-still PNGs and a photo PNG rendered at 1080 × 1920 through the same Canvas drawing function. 
- Full mobile/desktop browser visual and interaction QA still required: local Chromium wrapper exists but its browser binary is missing. The automation tests are not physical-device, screen-reader or native-share verification. No public deployment or merge performed during Phase 4 review.

