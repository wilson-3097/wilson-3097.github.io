import { chromium } from "/Users/wilsonpatro/wilson-portfolio-3d/portfolio-talking/node_modules/playwright/index.mjs";
// node qa/name-shots.mjs 1 2 3 4 5 6 -> qa/name-<n>.png (1440) and qa/name-<n>-390.png. The [data-nv] variant CSS was removed after the shots; this script only documents how they were taken.
const b = await chromium.launch({ channel: "chrome" });
for (const [w,h,sfx] of [[1440,900,""],[390,844,"-390"]]) for (const v of process.argv.slice(2)) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto("http://localhost:3010/"); await p.waitForTimeout(4500);
  await p.evaluate((v)=>document.getElementById("top").dataset.nv=v, v); await p.waitForTimeout(800);
  await p.screenshot({path:"qa/name-"+v+sfx+".png"});
}
await b.close();
