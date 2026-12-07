import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
for (const [w, h] of [[360, 740], [768, 1024], [1024, 768], [1920, 1080]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:3111/", { waitUntil: "load" });
  await p.waitForTimeout(800);
  console.log(w, await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
  await p.close();
}
await b.close();
