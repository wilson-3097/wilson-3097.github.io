# Wilson Patro: portfolio

A real-time three.js portfolio. The page opens on a desk, rides into the monitor, and walks through seven sections.

- `world/`: the site. Strict TypeScript, compiled to `.js` beside each source by `world/build.sh`. three.js is vendored in `world/vendor/`; there is no bundler and no CDN.
- `shared/`: content, fonts and the résumé.
- `dist.sh`: assembles the publishable site into `dist/` with `world/` at the web root. GitHub Pages runs it on every push to `main`.

Run locally: serve this folder with any static server and open `/`. The root `index.html` is `world/index.html` plus `<base href="world/">`, so the site opens at the root when Pages publishes the branch as is.

The previous Next.js site is kept at the `old-site` tag.
