// node qa/hero-shot.mjs : hero screenshots at 1280/390 + max delta of video-stage edge pixels vs page paper (#f4f2ee)
import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome" });
const PAPER = [244, 242, 238];
for (const [w, h, ended] of [[1280, 800, false], [1280, 800, true], [390, 844, false], [390, 844, true]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
  await p.goto("http://localhost:3010/", { waitUntil: "load" });
  await p.waitForTimeout(1500);
  if (ended) await p.waitForFunction(() => document.querySelector("video").ended, null, { timeout: 15000 });
  else await p.evaluate(() => { const v = document.querySelector("video"); v.pause(); v.currentTime = 3; });
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => { const r = document.querySelector(".stage video").getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const name = `qa/hero-${w}${ended ? "-ended" : ""}.png`;
  await p.screenshot({ path: name });
  const { data, info } = await sharp(name).raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { x = Math.max(0, Math.min(info.width - 1, Math.round(x))); y = Math.max(0, Math.min(info.height - 1, Math.round(y))); const i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]]; };
  let max = 0;
  const [x, y, vw, vh] = r;
  const pts = [];
  for (let t = 0.02; t < 1; t += 0.05) { pts.push([x + 2, y + t * vh], [x + vw - 3, y + t * vh], [x + t * vw, y + 2]); }
  for (const [a, c] of pts) { if (c < 0 || c >= h) continue; const q = px(a, c); max = Math.max(max, ...q.map((v, i) => Math.abs(v - PAPER[i]))); }
  console.log(name, "stage", r.map(Math.round).join(","), "max edge delta vs paper:", max);
  await p.context().close();
}
await b.close();
