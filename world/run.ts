// Harness. ?s=id | ?s=a,b (passage test) | ?p=0.5 pin local progress of the first | ?tier=0|1|2 | ?t=12 freeze time | ?debug=1 | ?reduced=1
import { mount } from "./core.js";
import type { SectionDef, Tier } from "./types.js";

const q = new URLSearchParams(location.search);
const ids = (q.get("s") ?? "_stub-a,_stub-b").split(",").filter(Boolean);
const num = (k: string): number | null => (q.has(k) && q.get(k) !== "" ? Number(q.get(k)) : null);

async function main(): Promise<void> {
  try { await document.fonts.load('700 100px "Bricolage Grotesque"'); } catch { /* system font fallback */ }
  const defs: SectionDef[] = [];
  for (const id of ids) {
    const m = await import(`./sections/${id}/section.js`);
    defs.push({ id, create: m.create, span: m.span, rest: m.rest, stops: m.stops });
  }
  const tier = num("tier");
  mount(defs, document.getElementById("world")!, { pin: num("p"), tier: tier === null ? null : (tier as Tier), time: num("t"), debug: q.get("debug") === "1", reduced: q.get("reduced") === "1" ? true : undefined });
}
main().catch((e) => { console.error(e); (window as any).__worldError = String(e); });
