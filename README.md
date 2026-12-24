# PhotoFix v1

Free, private, in-browser photo tools. Files are converted on the visitor's device; they are not uploaded.

## Built
- HEIC/HEIF to JPG/PNG/WebP/PDF
- WebP/PNG/JPG conversion
- Batch conversion and ZIP download
- Quality, maximum dimension and target-KB controls
- Images combined into one PDF
- SEO landing pages: HEIC to JPG, HEIC to PDF, WebP to JPG, PNG to JPG, JPG to PDF, compress image to 100KB
- Privacy, About and Contact pages
- Sitemap and robots.txt (domain placeholder must be replaced before launch)

## Run locally
```bash
cd ~/workspace/photo-tools-site-v1
python3 -m http.server 8765
```
Open http://127.0.0.1:8765/

## Deploy free
Recommended: Cloudflare Pages direct upload or Git integration.
Before launch:
1. Choose final site name/domain.
2. Replace `https://roland123444.github.io/photofix-tools` in `build_site.py`, rebuild, and update canonical/sitemap URLs.
3. Add a real contact email.
4. Test with real HEIC files on iPhone Safari, Android Chrome and desktop Chrome/Edge/Firefox.
5. Add Google Search Console and privacy-respecting analytics.
6. Apply for AdSense only after the site is live with complete legal/contact pages and indexed tool pages.
7. Add affiliate links only where relevant and clearly disclosed.

## Libraries (self-hosted, lazy-loaded)
- heic2any 0.0.4 — browser HEIC/HEIF decoding, MIT
- JSZip 3.10.1 — ZIP downloads, MIT OR GPL-3.0-or-later
- pdf-lib 1.17.1 — PDF creation, MIT

Pinned copies and licence files are in `assets/vendor/`. They load only when a conversion needs them.

See `TEST_REPORT.md` for the 2026-12-24 browser test results.
