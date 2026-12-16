// The story window: one multi-week plan grid, two states. "before" = a single caret filling slots one at a time, slowly, looping and never finishing.
// "after" = a prompt is typed, then all four weeks fill in a fast cascade and the plan is ready. Words come only from shared/content.ts; the rest is skeleton bars.
// One red element at a time (`.w-live`): the prompt caret, then the cascade cursor, then the ready dot.
import { OPTIONS } from "../../../shared/content.js";
import { bars, createWin, h, seg, type Win } from "../../win.js";

const story = OPTIONS[4].places.find((p) => p.id === "story")!, L = story.labels!, X = story.extra!;
export const TAB = String(OPTIONS[2].places.find((p) => p.id === "story")!.extra!.tab);

export interface StoryDemo {
  win: Win;
  /** seconds of the "after" clock */ dur: number;
  /** "before": ct = seconds since the stop arrived; loops */ before(ct: number): void;
  /** "after": u 0..1 */ after(u: number): void;
  /** a static mid-way "before" frame (reduced motion) */ still(): void;
}

const WEEKS = 4, PER = 4, N = WEEKS * PER;
export function buildStory(): StoryDemo {
  const win = createWin({ title: TAB, tag: "Illustrative", cls: "st-win" });
  const prompt = h("div", "st-prompt"), pb = bars([86, 46], true); prompt.append(h("p", "st-lb", L[0]), pb.el);
  const wks = h("div", "st-wks"), slots: { el: HTMLElement; f: HTMLElement[]; c: HTMLElement[]; k: number }[] = [];
  for (let w = 0; w < WEEKS; w++) {
    const col = h("div", "st-wk"); col.append(h("p", "st-wh", L[1 + w]));
    for (let s = 0; s < PER; s++) {
      const el = h("div", "st-slot"), f: HTMLElement[] = [], c: HTMLElement[] = [];
      for (const wd of [58, 80]) { const l = h("div", "w-bar"), fl = h("i", "w-bar-f"), cr = h("b", "w-caret"); l.style.width = wd + "%"; l.append(fl, cr); el.append(l); f.push(fl); c.push(cr); }
      col.append(el); slots.push({ el, f, c, k: -1 });
    }
    wks.append(col);
  }
  const diff = h("div", "st-diff"), oldW = h("span", "st-oldw"), old = h("span", "st-old", String(X.diffOld)), strike = h("i", "st-strike"), nw = h("span", "st-new"), nin = h("span", "", String(X.diffNew));
  oldW.append(old, strike); nw.append(nin); diff.append(oldW, nw);
  const ready = h("span", "st-chip"), dot = h("i", "st-dot"); ready.append(dot, h("span", "", L[5]));
  const eng = h("span", "st-chip", L[6]), chips = h("div", "st-chips"); chips.append(ready, eng);
  const foot = h("div", "st-foot"); foot.append(diff, chips);
  win.body.append(prompt, wks, foot);

  let live: HTMLElement | null = null, lw = -1, lc: [boolean, boolean] = [false, false];
  const setLive = (e: HTMLElement | null): void => { if (e === live) return; live?.classList.remove("w-live"); live = e; live?.classList.add("w-live"); };
  const setSlot = (i: number, k: number): void => {
    const s = slots[i]; if (k === s.k) return; s.k = k;
    const a = seg(k, 0, 0.55), b = seg(k, 0.55, 1);
    s.f[0].style.transform = `scaleX(${a})`; s.f[1].style.transform = `scaleX(${b})`;
    s.c[0].style.transform = `translateX(${(a - 1) * 100}%)`; s.c[1].style.transform = `translateX(${(b - 1) * 100}%)`;
    s.c[0].style.opacity = a > 0 && a < 1 ? "1" : "0"; s.c[1].style.opacity = b > 0 && b < 1 ? "1" : "0";
    s.el.classList.toggle("st-on", k >= 1);
  };
  const setWipe = (k: number): void => {
    if (k === lw) return; lw = k;
    strike.style.transform = `scaleX(${seg(k, 0, 0.45)})`; oldW.classList.toggle("st-struck", k > 0.4);
    const m = seg(k, 0.4, 1); nw.style.transform = `translateX(${(m - 1) * 101}%)`; nin.style.transform = `translateX(${(1 - m) * 101}%)`;
  };
  const setChips = (r: boolean, e: boolean): void => { if (r === lc[0] && e === lc[1]) return; lc = [r, e]; ready.classList.toggle("on", r); eng.classList.toggle("on", e); };
  const idle = (): void => { pb.set(0); prompt.classList.remove("w-live"); setWipe(0); setChips(false, false); win.el.classList.remove("fin"); };
  idle();
  for (let i = 0; i < N; i++) setSlot(i, 0);

  // before: 10 of 16 slots take 1.7 s each, one caret, then the grid is wiped and the planner starts over
  const T = 1.7, NB = 10, LOOP = NB * T + 1.6;
  const before = (ct: number): void => {
    idle(); const c = ct % LOOP, j = Math.floor(c / T);
    for (let i = 0; i < N; i++) setSlot(i, i < j ? 1 : i === j && j < NB ? c / T - j : 0);
    setLive(j < NB ? slots[j].el : null);
  };
  return {
    win, dur: 4.2, before,
    still() { before(5.3 * T); },
    after(u) {
      pb.set(seg(u, 0.02, 0.3));
      for (let i = 0; i < N; i++) setSlot(i, seg(u, 0.32 + (i / (N - 1)) * 0.4, 0.42 + (i / (N - 1)) * 0.4));
      let cur = -1; for (let i = 0; i < N; i++) if (slots[i].k > 0 && slots[i].k < 1) cur = i;
      setLive(u < 0.3 ? pb.el : u < 0.86 ? (cur >= 0 ? slots[cur].el : null) : null);
      setWipe(seg(u, 0.84, 0.97)); setChips(u > 0.86, u > 0.93);
      win.el.classList.toggle("fin", u >= 1);
    },
  };
}

// styles injected by the section (class prefix st-); window classes (.w-win ...) are reused as they are
export const CSS = /* css */ `
.st-layer, .st-col { pointer-events: none; }
.st-col { position: absolute; left: max(var(--w-safe-left), clamp(20px, 3.4vw, 48px)); top: max(var(--w-safe-top), 44px); bottom: max(var(--w-safe-bottom), clamp(24px, 5vh, 56px)); width: min(400px, 34vw); display: grid; align-content: center; }
.st-t { grid-area: 1 / 1; pointer-events: none; }
.st-t > :is(p, h2, h3) { pointer-events: auto; user-select: text; }
.st-t .w-k { margin: 0 0 10px; } .st-t .w-p { margin: 0 0 16px; }
.st-t h2.w-h { font-size: clamp(34px, 4vw, 60px); margin: 0 0 14px; } .st-t h3.w-h { font-size: clamp(26px, 2.6vw, 38px); margin: 0 0 14px; }
.st-win .w-win-body { gap: 14px; padding: 16px; }
.st-prompt { flex: none; display: flex; flex-direction: column; gap: 12px; padding: 12px 14px; border: 1px solid var(--wv-line); border-radius: 8px; background: var(--wv-0); box-shadow: inset 0 1px 0 var(--wv-top); }
.st-lb { margin: 0; font: 500 12px/1 var(--w-mono); color: rgba(223, 229, 232, 0.72); }
.st-prompt .w-bars { gap: 9px; }
.st-wks { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.st-wk { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.st-wh { margin: 0; font: 500 12px/1 var(--w-mono); color: rgba(223, 229, 232, 0.72); }
.st-slot { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 9px; padding: 0 10px; border: 1px solid var(--wv-line); border-radius: 6px; }
.st-slot::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: rgba(223, 229, 232, 0.07); opacity: 0; transition: opacity 140ms ease-out; }
.st-slot.st-on::before { opacity: 1; }
.st-slot .w-bar { z-index: 1; } .st-slot:not(.w-live) .w-caret { opacity: 0 !important; }
.st-foot { flex: none; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; }
.st-diff { display: inline-flex; align-items: center; gap: 12px; font: 500 13px/1.5 var(--w-mono); color: var(--grey); }
.st-oldw { position: relative; display: inline-block; padding: 4px 0; transition: opacity 200ms ease-out; } .st-oldw.st-struck { opacity: 0.5; }
.st-strike { position: absolute; left: 0; right: 0; top: 50%; height: 1.5px; background: var(--grey); transform-origin: 0 50%; }
.st-new { display: inline-block; overflow: hidden; padding: 4px 0; font-weight: 700; will-change: transform; } .st-new > span { display: block; will-change: transform; }
.st-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.st-chip { display: inline-flex; align-items: center; gap: 8px; padding: 6px 11px; border: 1px solid var(--wv-line); border-radius: 999px; font: 500 12px/1.2 var(--w-mono); opacity: 0; transform: translateY(4px); transition: opacity 160ms ease-out, transform 160ms ease-out; }
.st-chip.on { opacity: 1; transform: none; }
.st-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--red); }
.w-win.fin .st-dot { animation: st-pulse 2.4s ease-in-out infinite; }
@keyframes st-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
.st-stacked .st-col { left: 16px; right: 16px; width: auto; top: max(var(--w-safe-top), 56px); bottom: calc(var(--st-wh) + 20px); align-content: start; }
.st-stacked .st-t h2.w-h { font-size: 32px; margin-bottom: 8px; } .st-stacked .st-t h3.w-h { font-size: 24px; margin-bottom: 8px; }
.st-stacked .st-t .w-p { font-size: 14px; margin-bottom: 8px; } .st-stacked .st-t .w-k { margin-bottom: 6px; }
.st-stacked .w-win-body { padding: 10px; gap: 10px; }
.st-stacked .st-prompt { padding: 9px 10px; gap: 8px; } .st-stacked .st-prompt .w-bar:nth-child(n+2) { display: none; }
.st-stacked .st-wks { gap: 6px; } .st-stacked .st-wk { gap: 6px; } .st-stacked .st-slot { padding: 0 6px; gap: 7px; } .st-stacked .st-wh, .st-stacked .st-lb { font-size: 11px; }
.st-stacked .st-diff, .st-stacked .st-chip { font-size: 11px; } .st-stacked .st-chip:not(.on) { display: none; }
.st-stacked .w-win-bar { flex-wrap: wrap; height: auto; min-height: 48px; padding: 0 0 0 14px; row-gap: 0; }
.st-stacked .w-win-t { flex: 1 1 calc(100% - 66px); overflow: visible; font-size: 12px; } .st-stacked .w-win-re span { display: none; } .st-stacked .w-win-re { min-width: 48px; justify-content: center; padding: 0; }
.st-stacked .w-win-tag { order: 3; flex: 0 0 auto; margin: 0 0 8px; }
`;
