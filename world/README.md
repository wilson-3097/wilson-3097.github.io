# world/: shared engine for the eight 3D sections

Contract: `WORLD2.md` section 5 and `types.ts`. Engine: `core.ts` (renderer, post chain, scroll, camera, tiers, portal passage). Helpers: `kit.ts`. Type classes: `world.css`.

## Add a section
1. Copy `sections/_stub-a/` to `sections/<id>/`; edit `section.ts` (it exports `create(ctx): Section` and optionally `span`, page height in viewport heights, default 3).
2. Text only from `../../../shared/content.js` (note three levels up). Build all scene objects through `ctx.kit` (materials, `grain`, `mirrorFloor`, `pin`); never touch the renderer or post chain.
3. `pose(p)`: `pos`/`look` in world units, `focus` = distance from camera to the sharp plane. pose(0) must be a good still (the previous section shows it inside its door); at pose(1) the `door` mesh must cover the whole frame. Core fixes near 0.02 / far 60.
4. `update(t, p, dt, pointer)`: drive grain phase, idle motion, overlay visibility. `ctx.reducedMotion`: no idle motion, p-driven only. Optional `section.parallax` scales the pointer parallax (default 1, 0 = off).
5. Register: the harness imports `sections/<id>/section.js`; the site passes `mount([{ id, create, span }...], container)` in order.

## Run and shoot
- `./build.sh` compiles `world/**/*.ts` (strict) and writes `.js` beside each `.ts`. Run it after every edit.
- Server on `http://127.0.0.1:8800/`: `world/run.html?s=<id>` (one section, scrollable), `?s=a,b` (passage), `&p=0.5` pin local progress of the first, `&tier=0|1|2`, `&t=12` freeze time (deterministic shots), `&debug=1` readout (section, p, tier, frame ms, CPU ms in render+composer, calls, triangles), `&reduced=1`.
- `node world/shots.mjs [name...]` writes the stub screenshots to `shots/`; `node world/diff.mjs a.png b.png x y w h` compares a region; `node world/measure.mjs` measures uncapped fps. `window.__world` holds the live stats (`ready` once frames are drawn).
- For your own shots copy `shots.mjs` and change the URLs; for motion sample p = 0, 0.1 ... 1.0.

## Budget (per section, tier 2)
At most 150 draw calls, 250k triangles, one shadow-casting light (map up to 2048), one planar reflection (`mirrorFloor`, tier 2 only). Tier 1 = no depth of field, grain halved, glossy floor. Tier 0 = no post chain, grain quarter, no reflection. The debug readout counts every pass of the frame (portal pass included).
Keep only the active section and, in a passage, the next one running: no timers or listeners outside `update`. Sections are created one ahead and disposed two behind (core disposes the scene's geometry, materials, textures, grains, floors; your `dispose()` only needs to free what is not in the scene).
Colours: `kit.palette` only (black, grey with four steps, red).

## First-visit load (r6)
- `site.ts` shows a poster at once: `poster-l.webp` (16:10) or `poster-p.webp` (portrait), CSS `object-fit: cover`, with the hero's real DOM text, links and buttons on top (`sections/hero/overlay.ts` builds that DOM for both the poster and the hero section) and a 2 px progress line at the bottom edge. When the world is live the still fades out over 0.4 s (opacity only; a cut with reduced motion) and the live overlay takes its place. `?poster=0` restores the old percentage preloader; `?plain=1` and the harness (`run.html`) never show the poster.
- Regenerate the stills after any change to the hero's first frame: `./build.sh && node world/gen-poster.mjs` (server on :8800). They are the hero wide shot fully powered (pt 99, cycle 6), time 0, rendered by the real renderer, under 250 KB each. The live hero starts in the same powered state (no power-on on first paint).
- While the poster is up, every program of the hero's wide-shot state is drawn once into the small offscreen portal target (same colour format, samples and depth format as the composer target, so the GPU pipelines are shared), then two full frames. The under-desk movement (`underdesk.ts`, invisible at the wide shot) is built in 5 ms slices on idle frames afterwards (`Section.build`); the hero's shots wait for it like they wait for any warm-up. Harness and pinned shots build it before the first draw.
- The under-desk light stays in the scene (intensity 0 when off) so light counts never change; the two Reflectors use a 4x multisampled target with a depth texture (the composer's kind). The quality benchmark runs only after all background warm-up; no frame during warm-up counts toward the adaptive quality drop.
- r8: the poster stays up until `world.settled` (capped 12 s): the under-desk build, every section's warm-up and the benchmark run in big slices behind it (`MountOpts.settle`), so no warm-up job lands on a live hero frame. The poster is a real cross-fade (transparent background, img at .995) and the nav sits at opacity .01 under it, which pre-pays its first raster (a 600 ms cold-cache stall at the cut). The monitor desktop canvas caches its blurred static layers and blurs the typed lines in one pass (per-rect `ctx.filter` blurs stalled the GPU process 40-60 ms on every redraw). The adaptive quality window uses the median frame time.
- One-shot canvases use `willReadFrequently: true` (kit `canvasTexture`, `textTargets`, hero `ctex`/blob/weave/particle text, the under-desk name plate). Never on canvases that redraw (hero monitor and phone screens).
