# PhotoFix v1 test report — 2026-12-24

Tested locally in Chromium with a real HEIC sample (600×800, 287KB) and generated JPG/PNG/WebP samples. Not deployed.

## Passed
- Heavy converter libraries lazy-load only when needed.
- HEIC → JPG: 287KB HEIC produced a valid 171,963-byte JPG at 600×800.
- Compress to 100KB: 374KB JPG produced 99,794 bytes at 1600×1200.
- JPG/PNG/WebP → one PDF: valid `%PDF` output, 581,887 bytes.
- Batch WebP + PNG → JPG: both converted.
- Duplicate output filenames are made unique (`sample.jpg`, `sample-2.jpg`).
- ZIP download builds successfully.
- A broken image in a batch is reported and skipped; the good image still converts.
- Mobile layout at 390px has no horizontal overflow.
- No uncaught browser exceptions.
- Desktop and mobile screenshots visually checked.

## Fixed during testing
- Removed CDN dependency: heic2any, JSZip and pdf-lib are now self-hosted under `assets/vendor/` with licence files.
- Libraries load lazily, so normal page views do not download about 2MB of converter code.
- Duplicate output names no longer overwrite each other in ZIP files.
- One damaged file no longer blocks the whole batch.
- Target-KB with PNG now gives a clear instruction to use JPG/WebP.

## Still to test before public launch
- A real iPhone HEIC photo in Safari on the user's iPhone.
- A large batch (for example 20 phone photos) for memory/time on a mid-range phone.
- Final name/domain/contact email, then canonical URLs and sitemap.
- Google Search Console, analytics, AdSense and affiliate setup after deployment.
