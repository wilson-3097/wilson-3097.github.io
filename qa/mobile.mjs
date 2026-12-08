// node qa/mobile.mjs [url]   Mobile pass: iPhone 13 (WebKit), Pixel 7 (Chrome), 360x640 phone, iPhone 13 landscape.
// Prints PASS/FAIL/INFO lines; screenshots go to qa/mobile-<device>-<step>.png.
import { chromium, webkit, devices } from "playwright";
const SITE = process.argv[2] ?? "http://localhost:3010/";
let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const info = (m) => console.log("INFO " + m);

const RUNS = [
  { name: "iphone13", engine: webkit, opts: { ...devices["iPhone 13"] } },
  { name: "pixel7", engine: chromium, opts: { ...devices["Pixel 7"] }, channel: "chrome" },
  { name: "small360", engine: chromium, opts: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent }, channel: "chrome" },
  { name: "pixel7-nowebgl", engine: chromium, opts: { ...devices["Pixel 7"] }, channel: "chrome", args: ["--disable-webgl", "--disable-3d-apis"], expectPoster: true },
  { name: "iphone13-landscape", engine: webkit, opts: { ...devices["iPhone 13 landscape"] } },
];

for (const r of RUNS) {
  const T = `[${r.name}] `;
  const b = await r.engine.launch({ ...(r.channel && { channel: r.channel }), ...(r.args && { args: r.args }) });
  const ctx = await b.newContext({ ...r.opts, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [], failed = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("pageerror", (e) => errs.push(String(e)));
  p.on("requestfailed", (q) => failed.push(q.url().slice(-60)));
  p.on("response", (q) => q.status() >= 400 && failed.push(q.status() + " " + q.url().slice(-60)));
  await p.goto(SITE); await p.waitForTimeout(3500);
  const shot = (s) => p.screenshot({ path: `qa/mobile-${r.name}-${s}.png` });
  const vw = await p.evaluate(() => innerWidth);
  const small = vw < 900;
  const noOverflow = async (what) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && innerWidth === Math.round(visualViewport.width)), T + `no horizontal overflow ${what}`);

  // hero: cut-out path active, or the poster stays (never an empty box)
  const hero = await p.evaluate(() => {
    const v = document.querySelector("#top video"), c = document.querySelector("#top canvas.cut"), ps = document.querySelector("#top .pst");
    const r = c.getBoundingClientRect();
    return { video: !!v, w: Math.round(r.width), h: Math.round(r.height), webglDrawn: ps.classList.contains("off"), posterOk: ps.complete && ps.naturalWidth > 0, muted: v.muted, playsinline: v.hasAttribute("playsinline"), paused: v.paused, readyState: v.readyState };
  });
  ok(hero.video && hero.w > 100 && hero.h > 100 && (hero.webglDrawn || hero.posterOk), T + `hero visible (${hero.w}x${hero.h}, cut-out ${hero.webglDrawn ? "WebGL video" : "poster fallback"}, playing=${!hero.paused})`);
  if (r.expectPoster) ok(!hero.webglDrawn && hero.posterOk, T + "WebGL unavailable: cut-out poster stays, no empty box");
  ok(hero.playsinline, T + "hero video has playsinline (iOS inline autoplay)");
  await noOverflow("at load"); await shot("hero");

  // hero play/pause tap
  const lab0 = await p.getAttribute("[data-sound]", "aria-label");
  await p.tap("[data-sound]"); await p.waitForTimeout(500); // first gesture unmutes the intro
  await p.tap("[data-sound]"); await p.waitForTimeout(700);
  const lab1 = await p.getAttribute("[data-sound]", "aria-label");
  ok(lab0 !== lab1, T + `hero play/pause tap toggles (${lab0} -> ${lab1})`);

  // scroll end to end, check overflow at each stop
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  let worst = 0;
  for (let y = 0; y < H; y += Math.round(await p.evaluate(() => innerHeight * 0.8))) {
    await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(180);
    worst = Math.max(worst, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  }
  ok(worst <= 0, T + `no horizontal overflow while scrolling the whole page (worst ${worst}px)`);

  // menu (below 900px)
  if (small) {
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1100);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".menu-btn")).visibility === "hidden"), T + "menu button hidden over the hero");
    await p.evaluate(() => scrollTo(0, 1200)); await p.waitForTimeout(900);
    await p.tap(".menu-btn"); await p.waitForTimeout(900); await shot("menu");
    ok(await p.getAttribute(".menu-btn", "aria-expanded") === "true", T + "menu opens on tap");
    ok(!!(await p.$('#menu-overlay a[download][aria-label="Download résumé (PDF)"]')), T + "menu has résumé download");
    await p.tap('#menu-overlay a[href="#work"]'); await p.waitForTimeout(2000);
    ok(await p.evaluate(() => Math.abs(document.getElementById("work").getBoundingClientRect().top) < 140), T + "menu link scrolls to Work");
  }

  // Work: every panel opens fully inside the viewport
  const np = (await p.$$("#work .panel")).length;
  for (let i = 0; i < np; i++) {
    await p.evaluate((i) => document.querySelectorAll("#work .panel")[i].scrollIntoView({ block: "start" }), i); await p.waitForTimeout(500);
    if (!(await p.evaluate((i) => document.querySelectorAll("#work .panel")[i].classList.contains("on"), i))) { await p.evaluate((i) => document.querySelectorAll("#work .panel")[i].querySelector(".whead").click(), i); }
    let good = false, d = null;
    for (let k = 0; k < 4 && !good; k++) {
      await p.waitForTimeout(800);
      d = await p.evaluate((i) => { const pn = document.querySelectorAll("#work .panel")[i], c = pn.querySelector(".r"), l = pn.querySelector(".lbl"); const a = pn.getBoundingClientRect(), cr = c.getBoundingClientRect(), lr = l.getBoundingClientRect(); return { on: pn.classList.contains("on"), ok: cr.right <= a.right - 8 && cr.left >= a.left && lr.right <= cr.right && a.right <= innerWidth + 1 }; }, i);
      good = d.on && d.ok;
    }
    ok(good, T + `work panel ${i + 1} opens, card fully inside`);
    if (i === 1) await shot("work");
  }

  // Skills: tap tile shows details
  await p.evaluate(() => document.getElementById("skills").scrollIntoView()); await p.waitForTimeout(700);
  const t0 = await p.textContent("#skills .insp h3");
  const tiles = await p.$$("#skills .tile");
  await tiles[3].scrollIntoViewIfNeeded(); await tiles[3].tap(); await p.waitForTimeout(500);
  ok((await p.textContent("#skills .insp h3")) !== t0, T + "skills tile tap updates the details");

  // Achievements: next button tap moves the carousel
  await p.evaluate(() => document.getElementById("achievements").scrollIntoView()); await p.waitForTimeout(900);
  const sl = () => p.evaluate(() => document.querySelector("#achievements .track").scrollLeft);
  const s0 = await sl();
  if (!(await p.isDisabled('button[aria-label="Next achievement"]'))) { await p.tap('button[aria-label="Next achievement"]'); await p.waitForTimeout(900); ok((await sl()) > s0, T + "achievements next tap scrolls the carousel"); }
  else ok(true, T + "achievements: all cards fit");
  // touch swipe on the carousel
  const box = await (await p.$("#achievements .track")).boundingBox();
  if (box && small) {
    const before = await sl();
    await p.evaluate(({ x, y, dx }) => { const t = document.querySelector("#achievements .track"); t.scrollBy({ left: dx, behavior: "instant" }); }, { x: box.x, y: box.y, dx: 200 });
    ok((await sl()) !== before, T + "achievements carousel scrolls horizontally");
  }

  // footer: icons, copy, back-to-top
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(2500); await shot("footer");
  const icons = await p.$$eval("footer a.ico", (a) => a.map((x) => { const r = x.getBoundingClientRect(); return { label: !!x.getAttribute("aria-label"), href: !!x.getAttribute("href"), min: Math.min(r.width, r.height) }; }));
  ok(icons.length >= 5 && icons.every((i) => i.label && i.href && i.min >= 44), T + `footer icons labelled, linked, >=44px (${icons.length})`);
  const cp = await p.$$eval("footer button", (bs) => bs.map((b) => ({ t: b.textContent, h: b.getBoundingClientRect().height })).find((b) => /copy email/i.test(b.t)));
  ok(cp && cp.h >= 44, T + `copy-email target ${Math.round(cp?.h)}px`);
  await p.evaluate(() => [...document.querySelectorAll("footer button")].find((b) => /copy email/i.test(b.textContent)).click()); await p.waitForTimeout(500);
  const copied = await p.evaluate(() => /Copied/.test(document.querySelector("footer").textContent));
  if (r.engine === webkit) info(T + `copy confirmation ${copied ? "shown" : "not shown (WebKit automation has no clipboard permission)"}`); else ok(copied, T + "copy-email confirms");
  const btt = await p.$('button[aria-label="Back to top"]');
  const bb = await btt.boundingBox();
  ok(bb.width >= 44 && bb.height >= 44, T + `back-to-top target ${Math.round(bb.width)}x${Math.round(bb.height)}`);
  const inset = await p.evaluate(() => { const b = document.querySelector(".btt").getBoundingClientRect(); return { r: innerWidth - b.right, b: innerHeight - b.bottom }; });
  ok(inset.r >= 12 && inset.b >= 12, T + `back-to-top keeps clear of edges (${Math.round(inset.r)}px, ${Math.round(inset.b)}px)`);
  await btt.tap(); await p.waitForTimeout(2600);
  ok(await p.evaluate(() => scrollY) < 5, T + "back-to-top tap returns to top");
  await noOverflow("at the end");

  // touch: pointer-only effects are off (no chip loop, no hover reliance)
  ok(await p.evaluate(() => matchMedia("(hover:hover) and (pointer:fine)").matches === false), T + "touch device reports no fine hover pointer");
  // tap targets: primary controls >= 44px
  const small44 = await p.evaluate(() => [".menu-btn", ".btt", "[data-sound]", "#work .whead", "#skills .tile", '#achievements button[aria-label$="achievement"]'].map((s) => { const e = document.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== "fixed") return null; const r = e.getBoundingClientRect(); return r.width && Math.min(r.width, r.height) < 44 ? s + " " + Math.round(Math.min(r.width, r.height)) : null; }).filter(Boolean));
  ok(small44.length === 0, T + `primary tap targets >= 44px ${small44.join(", ")}`);
  // text size: body text >= 14px (decorative mock UI / ID card excluded)
  const tiny = await p.evaluate(() => [...document.querySelectorAll("main p, main li, main a, main button, main dd, main dt, footer p, footer a")].filter((e) => e.children.length === 0 && e.textContent.trim() && e.offsetParent && !e.closest(".mu, .front, .back, .strap, .band, .found, .hc, .term, [aria-hidden='true']") && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => (e.className || e.tagName) + ":" + getComputedStyle(e).fontSize).slice(0, 8));
  ok(tiny.length === 0, T + `text >= 14px ${tiny.join(" | ")}`);
  ok(errs.length === 0, T + `no console errors ${errs.slice(0, 2).join(" | ")}`);
  ok(failed.length === 0, T + `no failed requests ${failed.slice(0, 3).join(" | ")}`);
  await b.close();
}
console.log(fails ? `${fails} FAILURES` : "MOBILE ALL PASS");
process.exit(fails ? 1 : 0);
