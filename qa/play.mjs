// node qa/play.mjs [url]  (default dev server on 3010). Prints PASS/FAIL lines.
import { chromium } from "playwright";
const SITE = process.argv[2] ?? "http://localhost:3010/";
const b = await chromium.launch({ channel: "chrome" });
let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
for (const [w, h] of [[360, 740], [390, 844], [768, 1024], [1280, 800], [1920, 1080]]) {
  const mobile = w < 900;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("response", (r) => r.status() >= 400 && errs.push(r.status() + " " + r.url()));
  await p.goto(SITE, { waitUntil: "load" });
  await p.waitForTimeout(1200);
  const T = `[${w}] `;
  // hero video plays once, then shows Replay
  await p.waitForFunction(() => document.querySelector("video").ended, null, { timeout: 15000 }).catch(() => {});
  ok(await p.evaluate(() => document.querySelector("video").ended && !document.querySelector("video").loop), T + "video ended, not looping");
  ok(await p.isVisible('button[aria-label="Replay intro video"]'), T + "replay button visible");
  await p.click('button[aria-label="Replay intro video"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => { const v = document.querySelector("video"); return !v.ended && v.currentTime < 3; }), T + "replay restarts video");
  // sweep for reveals + overflow
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += h * 0.7) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(150); }
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), T + "no horizontal overflow");
  // nav items
  const ids = ["about", "skills", "work", "experience", "achievements", "contact"];
  for (const id of ids) {
    if (mobile) { await p.click(".menu-btn"); await p.waitForTimeout(900); await p.click(`#menu-overlay a[href="#${id}"]`); }
    else await p.click(`.pill a[data-id="${id}"]`);
    await p.waitForTimeout(1800);
    const top = await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().top, id);
    const atEnd = await p.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2);
    ok(Math.abs(top) < 140 || (atEnd && top > 0), T + `nav ${id} lands (top=${Math.round(top)})`);
    if (mobile) ok(await p.getAttribute(".menu-btn", "aria-expanded") === "false", T + `menu closed after ${id}`);
    const h2 = await p.evaluate((id) => { const e = document.querySelector(`#${id} h2, #${id} h1`); return e ? e.getBoundingClientRect().top : 999; }, id);
    ok(h2 > 60 || h2 === 999, T + `${id} heading not under nav (top=${Math.round(h2)})`);
  }
  // logo
  await p.click(".brand"); await p.waitForTimeout(2000);
  ok(await p.evaluate(() => scrollY) < 5, T + "logo scrolls to top");
  // skills
  await p.evaluate(() => document.getElementById("skills").scrollIntoView()); await p.waitForTimeout(800);
  const tiles = await p.$$("#skills .tile");
  const first = await p.textContent("#skills .insp h3");
  await tiles[3].click();
  ok((await p.textContent("#skills .insp h3")) !== first, T + "tile click updates inspector");
  await p.mouse.move(1, 1); await tiles[7].focus(); await p.keyboard.press("Enter");
  ok((await tiles[7].getAttribute("aria-pressed")) === "true", T + "tile keyboard select");
  const small = await p.evaluate(() => [...document.querySelectorAll("#skills .tile *, #skills .chip, #skills .gl")].filter((e) => e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 14).length);
  ok(small === 0, T + "skills text >= 14px");
  if (!mobile) {
    await tiles[9].scrollIntoViewIfNeeded(); await p.waitForTimeout(900); await tiles[9].hover(); await p.waitForTimeout(200);
    ok((await tiles[9].getAttribute("aria-pressed")) === "true", T + "hover selects tile + inspector");
  }
  // work: accordion panels
  ok((await p.$$("#work .panel")).length === 4, T + "4 work panels");
  ok(await p.isVisible("#work h2"), T + "work header visible");
  ok((await p.$$eval('#work a[href="https://github.com/wilson-3097/Clickwright"]', (a) => a.length)) === 1, T + "Clickwright GitHub link present");
  // journey
  await p.evaluate(() => document.getElementById("experience").scrollIntoView()); await p.waitForTimeout(300);
  await p.evaluate(() => scrollTo(0, document.getElementById("experience").offsetTop + document.getElementById("experience").offsetHeight - innerHeight)); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => document.querySelectorAll("#experience .path>li.lit").length >= 4), T + "journey nodes light up on scroll");
  // achievements
  await p.evaluate(() => document.getElementById("achievements").scrollIntoView()); await p.waitForTimeout(800);
  const sl = () => p.evaluate(() => document.querySelector("#achievements .track").scrollLeft);
  const fit = await p.isDisabled('button[aria-label="Next achievement"]');
  if (fit) ok(true, T + "carousel: all cards fit, buttons disabled");
  else {
  const s0 = await sl();
  await p.click('button[aria-label="Next achievement"]'); await p.waitForTimeout(900);
  const s1 = await sl(); ok(s1 > s0, T + "next button slides");
  await p.click('button[aria-label="Previous achievement"]'); await p.waitForTimeout(900);
  ok((await sl()) < s1, T + "prev button slides");
  await p.focus("#achievements .track"); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(900);
  ok((await sl()) > 0, T + "ArrowRight scrolls");
  }
  if (!mobile && !fit) {
    const y0 = await p.evaluate(() => scrollY);
    await p.mouse.move(w / 2, h / 2 + 100); await p.mouse.wheel(0, 300); await p.waitForTimeout(1200);
    ok((await p.evaluate(() => scrollY)) !== y0, T + "vertical wheel over carousel still scrolls page (no trap)");
    const x0 = await sl(); await p.mouse.wheel(400, 0); await p.waitForTimeout(800);
    ok((await sl()) !== x0 || x0 > 0, T + "horizontal wheel/trackpad moves carousel");
  }
  // contact links
  const hrefs = await p.$$eval("#contact a", (as) => as.map((a) => a.getAttribute("href")));
  ok(hrefs.includes("tel:+919123146208") && hrefs.some((h) => h.startsWith("mailto:")), T + "tel + mailto present");
  // resume download
  const [dl] = await Promise.all([p.waitForEvent("download"), p.evaluate(() => document.querySelector("a[download]").click())]);
  ok(dl.suggestedFilename().endsWith(".pdf"), T + "resume download " + dl.suggestedFilename());
  // images
  await p.evaluate(() => scrollTo(0, 0));
  const broken = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  ok(broken.length === 0, T + "no broken images " + broken.join());
  ok(errs.length === 0, T + "no console/network errors " + errs.slice(0, 3).join(" | "));
  await p.screenshot({ path: new URL(`./play-${w}-top.png`, import.meta.url).pathname });
  await ctx.close();
}
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
await b.close();
