import { chromium } from "/Users/wilsonpatro/wilson-portfolio-3d/portfolio-talking/node_modules/playwright/index.mjs";
// node qa/fonts-shots.mjs before|after -> qa/fonts/<tag>-<width>-<section>.png
const tag = process.argv[2] ?? "after";
const b = await chromium.launch({ channel: "chrome" });
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto("http://localhost:3010/"); await p.waitForTimeout(4500);
  await p.screenshot({ path: `qa/fonts/${tag}-${w}-hero.png` });
  for (const [id, off] of [["about", 0], ["skills", 80], ["work", 40], ["experience", 40], ["achievements", 0], ["contact", 0]]) {
    await p.evaluate(([id, off]) => scrollTo(0, document.getElementById(id).offsetTop + off), [id, off]); await p.waitForTimeout(2600);
    await p.screenshot({ path: `qa/fonts/${tag}-${w}-${id}.png` });
  }
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(2600);
  await p.screenshot({ path: `qa/fonts/${tag}-${w}-footer.png` });
}
await b.close();
