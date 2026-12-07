// node qa/sections-shot.mjs : section screenshots (skills/experience/work/about/contact) at 1280 and 390
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
for (const [w, h] of [[1280, 900], [390, 844]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto("http://localhost:3010/", { waitUntil: "load" });
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += h * 0.6) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); }
  for (const id of ["skills", "experience", "work", "contact"]) {
    const box = await p.evaluate((id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height]; }, id);
    await p.evaluate((y) => scrollTo(0, y), box[0]); await p.waitForTimeout(500);
    await p.screenshot({ path: `qa/sec-${id}-${w}.png`, clip: { x: 0, y: 0, width: w, height: h }, fullPage: false });
    if (box[1] > h * 1.2) { await p.evaluate((y) => scrollTo(0, y), box[0] + h * 0.9); await p.waitForTimeout(500); await p.screenshot({ path: `qa/sec-${id}-${w}b.png` }); }
  }
  await p.close();
}
await b.close();
