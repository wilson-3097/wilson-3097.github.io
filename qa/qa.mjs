// QA driver: node qa/qa.mjs  (needs `npm start -- -p 3111` running). Uses installed Chrome (H.264 + AAC).
import { chromium } from "playwright";
const SITE = "http://localhost:3111/";
const out = new URL("./", import.meta.url).pathname;
const log = [];
const browser = await chromium.launch({ channel: "chrome" });
async function run(name, vp, mobile) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  await page.goto(SITE, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}${name}-hero.png` });
  // scroll through so every .rv reveals, then full page
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += vp.height * 0.6) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(350); }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
  const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  log.push(`${name}: scrollWidth=${sw.sw} innerWidth=${sw.iw} equal=${sw.sw === sw.iw}`);
  // per-section screenshots
  for (const id of ["about", "skills", "work", "experience", "contact"]) {
    await page.evaluate((id) => document.getElementById(id).scrollIntoView(), id);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}${name}-${id}.png` });
  }
  // pinned achievements at 3 positions
  const a = await page.evaluate(() => { const r = document.getElementById("achievements"); return { top: r.offsetTop, h: r.offsetHeight }; });
  const travel = a.h - (await page.evaluate(() => innerHeight));
  const tr = [];
  for (const f of [0, 0.5, 1]) {
    await page.evaluate((y) => scrollTo(0, y), a.top + travel * f);
    await page.waitForTimeout(f === 0 ? 400 : 1900);
    tr.push(await page.evaluate(() => document.querySelector("#achievements .track").style.transform));
    await page.screenshot({ path: `${out}${name}-achievements-${f}.png` });
  }
  log.push(`${name}: achievements track transforms @0/.5/1 = ${tr.join(" | ")}`);
  log.push(`${name}: count-up finals = ${await page.evaluate(() => [...document.querySelectorAll("#achievements .big")].map((e) => e.textContent).join(", "))}`);
  if (!mobile) {
    await page.screenshot({ path: `${out}${name}-full.png`, fullPage: true });
    // video / voice
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(800);
    const st = () => page.evaluate(() => { const v = document.querySelector("video"); return { paused: v.paused, muted: v.muted, t: +v.currentTime.toFixed(2), src: v.currentSrc.split("/").pop() }; });
    log.push("hero at top: " + JSON.stringify(await st()));
    await page.evaluate(() => scrollTo(0, document.getElementById("skills").offsetTop)); await page.waitForTimeout(700);
    log.push("scrolled past hero: " + JSON.stringify(await st()));
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(700);
    log.push("back at top: " + JSON.stringify(await st()));
    const lab = () => page.getAttribute("[data-sound]", "aria-label");
    log.push("sound button label before: " + (await lab()) + " | " + JSON.stringify(await st()));
    await page.click("[data-sound]"); await page.waitForTimeout(300);
    log.push("after click 1: " + (await lab()) + " | " + JSON.stringify(await st()));
    await page.click("[data-sound]"); await page.waitForTimeout(300);
    log.push("after click 2: " + (await lab()) + " | " + JSON.stringify(await st()));
    // id card flip via keyboard
    await page.evaluate(() => document.getElementById("about").scrollIntoView()); await page.waitForTimeout(800);
    await page.mouse.move(5, 5);
    await page.focus(".id");
    const f0 = await page.getAttribute(".id", "aria-pressed");
    await page.keyboard.press("Enter"); await page.waitForTimeout(1100);
    const f1 = await page.getAttribute(".id", "aria-pressed");
    await page.screenshot({ path: `${out}${name}-card-flipped.png` });
    log.push(`card keyboard flip aria-pressed ${f0} -> ${f1}`);
    // card swing: move pointer fast and read transform
    await page.keyboard.press("Enter");
    await page.mouse.move(100, 400); await page.mouse.move(900, 420, { steps: 6 });
    const rot = [];
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(120); rot.push(await page.evaluate(() => document.querySelector(".swing").style.transform)); }
    log.push("swing transforms: " + rot.join(" | "));
    // nav active + mobile n/a
    await page.evaluate(() => document.getElementById("work").scrollIntoView()); await page.waitForTimeout(1000);
    log.push("nav active at #work: " + (await page.evaluate(() => document.querySelector(".pill a.on")?.textContent)));
    // work gallery hover
    await page.hover(".panel:nth-child(3) .whead"); await page.waitForTimeout(1100);
    await page.screenshot({ path: `${out}${name}-work-panel3.png` });
  } else {
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
    await page.click(".menu-btn"); await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}${name}-menu.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(800);
    log.push("mobile menu closed by Esc: " + !(await page.evaluate(() => document.getElementById("menu-overlay").classList.contains("is-open"))));
    await page.evaluate(() => document.getElementById("about").scrollIntoView()); await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelector(".id").scrollIntoView({ block: "center" })); await page.waitForTimeout(600);
    { const b = await page.locator(".id").boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } await page.waitForTimeout(1100);
    log.push("mobile card tap aria-pressed: " + (await page.getAttribute(".id", "aria-pressed")));
    await page.screenshot({ path: `${out}${name}-card-tapped.png` });
  }
  log.push(`${name}: console/page errors: ${errs.length ? errs.join(" || ") : "none"}`);
  await ctx.close();
}
try {
  await run("desktop-1440x900", { width: 1440, height: 900 }, false);
  await run("mobile-390x844", { width: 390, height: 844 }, true);
} finally {
  await browser.close();
  console.log(log.join("\n"));
}
