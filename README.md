# Wilson Patro portfolio

Next.js 15 (App Router), React 19, Tailwind 4, GSAP (ScrollTrigger) and Lenis smooth scroll. Strict TypeScript. Self-hosted fonts, no runtime network requests.

## Run
```bash
npm install
npm run dev -- -p 3010      # http://localhost:3010
npm run build && npm start
```

## Content
All text lives in `src/lib/data.ts` and comes from the résumé (`public/Wilson-Patro-Resume.pdf`). Sections: hero video, About (hanging ID card), Skills, Selected work, Experience, Achievements, Contact.

## Hero video
```bash
python3 -m venv .venv && .venv/bin/pip install numpy pillow scipy imageio-ffmpeg
python3 -m venv scripts/.venv-cv && scripts/.venv-cv/bin/pip install opencv-python-headless numpy   # badge inpaint (clean-badge.py); both venvs are git-ignored
.venv/bin/python scripts/build-hero-assets.py path/to/video.mp4
```
Source: a green-screen clip. Writes `public/hero/hero.mp4` (colour and matte side by side, joined in WebGL by `Hero.tsx`), `poster.webp`, `public/portrait-bust.webp` and `public/og.jpg`. The badge is painted out per frame; no colour grade is applied.

## Deploy (GitHub Pages)
The site exports to static files with `EXPORT=1`.
1. Create a repo named `wilson-3097.github.io` (a user site, so no base path is needed) and push this folder to `main`.
2. Repo Settings > Pages > Source: GitHub Actions. `.github/workflows/pages.yml` builds with `EXPORT=1` and publishes `out/`.
3. Custom domain: add it under Settings > Pages, set the DNS records GitHub shows, and set the repository variable `SITE_URL` to `https://your-domain` so the canonical URL, sitemap and social preview use it.

Local check of the static build:
```bash
EXPORT=1 npm run build && npx serve out
```

## QA
`node qa/play.mjs [url]` drives every nav item, the work panels, carousel, résumé download and links at 360, 390, 768, 1280 and 1920 widths (needs Playwright and Chrome, and the site running on 3010 by default).
