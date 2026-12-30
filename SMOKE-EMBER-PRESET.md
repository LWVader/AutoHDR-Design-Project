# Smoke & Ember — creative Photo Preset

- **Category:** Photo Presets → Trendy / Aesthetics
- **Creator:** LWVader
- **Input:** One clear architectural photograph (exterior or interior); JPEG, PNG, WebP, or AVIF
- **Output:** A dark-fantasy architectural fine-art composition in charcoal smoke, orange/crimson embers, and drifting ash
- **Price:** Not listed; no real billing
- **Tool route:** `#/photo-presets/preset-smoke-ember`
- **Creator example:** `creator-smoke-ember`

## Implementation

The exact matched source and AI-generated artistic example appear in the existing catalog card, before/after tool preview, upload guidance and creator-example picker. The photo owner confirmed the right to publish the pair in this demo. The two WebP derivatives are metadata-stripped; no private upload history or location data is published. The original source image is not modified.

The architecture-adapted prompt is versioned as `generationPrompt` and `promptVersion` in `src/catalog.json`. It keeps the user's charcoal-smoke/ember creative direction, adds strict architecture and camera-preservation instructions and avoids actual-disaster imagery. The optional Creative prompt details section exposes the configuration after the upload action.

The demo example was generated from the supplied source photo using an image-generation tool. It is not evidence that AutoHDR's production models can produce this result. The static prototype has no AI processing backend; a new upload only follows the existing file-check → simulated generate → supplied example flow. A future authorized backend must supply the uploaded photo as the reference image along with the preset's versioned prompt, return the new image, and handle consent, moderation and processing securely. Do not put provider credentials in GitHub Pages.

## Asset files
- `assets/presets/preset-smoke-ember-input.webp`
- `assets/presets/preset-smoke-ember-output.webp`

Use as artistic concept imagery, not a factual property listing photograph. No automatic community post is created; publishing retains the existing explicit rights confirmation.
