// The contact window (v5): "New message", a mail composer, the most finished window on the site. Real controls, real links.
// Every readable word comes from shared/content.ts (CONTACT, PROFILE, OPTIONS contact place); field labels are skeleton bars.
// The message (CONTACT.lede) types itself on its own clock (set(u), u 0..1), then rests with a blinking caret. One red element at a time: the caret,
// and the primary button (the one primary action).
import { CONTACT, OPTIONS } from "../../../shared/content.js";
import { createWin, h, type Win } from "../../win.js";

export interface Composer {
  win: Win;
  /** seconds the message takes to type */ dur: number;
  /** u 0..1 = typing progress; 1 = finished (caret rests and blinks) */ set(u: number): void;
  /** the copy button lives here so the section can wire the live region */ copyBtn: HTMLButtonElement; addr: HTMLElement;
}

const TICK = '<svg class="ct-tick" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

export function buildComposer(): Composer {
  const place = OPTIONS[2].places.find((p) => p.id === "contact")!;
  const win = createWin({ title: place.name, cls: "ct-win" });
  win.body.removeAttribute("aria-hidden"); win.replay.remove();   // real controls live in this body; typing has no replay

  // recipient row: skeleton label + the real address as a chip with its Copy control
  const label = (w: number): HTMLElement => { const l = h("i", "ct-skel ct-lb"); l.style.width = w + "px"; return l; };
  const to = h("div", "ct-field"), chip = h("div", "ct-chip"), addr = h("span", "ct-addr", CONTACT.labels.email);
  const copyBtn = h("button", "ct-copybtn"); copyBtn.type = "button"; copyBtn.setAttribute("aria-label", "Copy e-mail address");
  copyBtn.innerHTML = `${TICK}<span class="w-cl">Copy</span>`;
  chip.append(addr, copyBtn); to.append(label(40), chip);
  const sub = h("div", "ct-field ct-subject"), sb = h("i", "ct-skel ct-sb"); sub.append(label(56), sb);

  // the message: one span per character (opacity only), a zero-width caret node moved after the last typed one
  const body = h("div", "ct-body"), msg = h("p", "ct-msg"), sr = h("span", "ct-sr", CONTACT.lede), vis = h("span", "ct-vis"), chars: HTMLElement[] = [];
  vis.setAttribute("aria-hidden", "true");
  CONTACT.lede.split(" ").forEach((w, wi, a) => {
    const ws = h("span", "ct-w");
    for (const ch of w) { const c = h("span", "ct-c", ch); chars.push(c); ws.append(c); }
    vis.append(ws);
    if (wi < a.length - 1) { const sp = h("span", "ct-c", " "); chars.push(sp); vis.append(sp); }
  });
  const caret = h("b", "ct-caret"); caret.setAttribute("aria-hidden", "true");
  msg.append(sr, vis);
  const more = h("div", "ct-more"); more.setAttribute("aria-hidden", "true");
  for (const w of [88, 71, 34]) { const l = h("i", "ct-skel"); l.style.width = w + "%"; more.append(l); }
  body.append(msg, more);

  // send row: the primary action, then the quiet links; all from CONTACT.actions
  const send = h("div", "ct-send");
  for (const a of CONTACT.actions) {
    const el = h("a", "primary" in a && a.primary ? "ct-pill ct-go" : "ct-ghost", a.label); el.href = a.href;
    if (!a.href.startsWith("mailto:")) { el.rel = "noopener"; el.target = "_blank"; }
    send.append(el);
  }
  win.body.append(to, sub, body, send);

  let last = -1;
  const set = (u: number): void => {
    const n = chars.length, k = Math.round(Math.min(1, Math.max(0, u)) * n);
    if (k === last) return;
    if (last < 0) chars.forEach((c, i) => c.classList.toggle("on", i < k));
    else for (let i = Math.min(k, last); i < Math.max(k, last); i++) chars[i].classList.toggle("on", i < k);
    last = k;
    if (k > 0) chars[k - 1].after(caret); else chars[0].before(caret);
    win.el.classList.toggle("fin", k >= n);
  };
  set(0);
  return { win, dur: 3, set, copyBtn, addr };
}

export const CSS = /* css */ `
.ct-layer, .ct-col { pointer-events: none; }
.ct-col { position: absolute; left: max(var(--w-safe-left), clamp(20px, 3.4vw, 48px)); top: max(var(--w-safe-top), 44px); bottom: max(var(--w-safe-bottom), clamp(24px, 5vh, 56px)); width: min(440px, 34vw); display: flex; flex-direction: column; justify-content: center; will-change: opacity; }
.ct-col > * { pointer-events: auto; user-select: text; }
.ct-h { font: 700 clamp(34px, 4vw, 60px)/1 var(--w-display); letter-spacing: -0.03em; margin: 0 0 28px; text-wrap: balance; }
.ct-sig { display: flex; flex-direction: column; gap: 6px; padding-top: 18px; border-top: 1px solid rgba(223, 229, 232, 0.14); width: max-content; max-width: 100%; }
.ct-name { font: 700 clamp(19px, 1.5vw, 22px)/1.1 var(--w-display); letter-spacing: -0.02em; }
.ct-role, .ct-loc { font: 400 14px/1.4 var(--w-sans); color: rgba(223, 229, 232, 0.8); margin: 0; }
.ct-back { align-self: flex-start; margin-top: 14px; background: none; border: 0; padding: 0; min-height: 48px; cursor: pointer; font: 400 15px/1 var(--w-sans); color: var(--grey); }
.ct-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.ct-win .w-win-body { gap: 0; padding: 0 28px 24px; }
.ct-field { flex: none; display: flex; align-items: center; gap: 18px; min-height: 64px; border-bottom: 1px solid var(--wv-line); }
.ct-subject { min-height: 54px; }
.ct-skel { display: block; height: 8px; border-radius: 4px; background: rgba(223, 229, 232, 0.14); }
.ct-lb { flex: none; background: rgba(223, 229, 232, 0.2); }
.ct-sb { width: 46%; }
.ct-chip { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 56px; padding: 0 3px 0 16px; border: 1px solid var(--wv-line); border-radius: 12px; background: var(--wv-0); box-shadow: inset 0 1px 0 var(--wv-top); }
.ct-addr { font: 500 15px/1.2 var(--w-mono); color: var(--grey); user-select: all; overflow-wrap: anywhere; }
.ct-copybtn { appearance: none; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0; min-width: 76px; min-height: 48px; margin: 0; padding: 0 14px; border: 1px solid rgba(223, 229, 232, 0.26); border-radius: 8px; background: var(--wv-2); color: var(--grey); font: 500 13px/1 var(--w-sans); transition: background-color 160ms ease-out, color 160ms ease-out, border-color 160ms ease-out; }
.ct-copybtn:hover { background: var(--wv-3); }
.ct-copybtn:focus-visible, .ct-ghost:focus-visible, .ct-go:focus-visible, .ct-back:focus-visible { outline: 2px solid var(--grey); outline-offset: 3px; }
.ct-copybtn.done { background: var(--grey); color: var(--ink); border-color: var(--grey); }
.ct-tick { width: 0; height: 16px; opacity: 0; flex: none; transform: scale(0.6); transition: opacity 140ms ease-out, transform 200ms var(--w-ease); }
.ct-tick path { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 260ms ease-out 60ms; }
.ct-copybtn.done .ct-tick { width: 16px; margin-right: 6px; opacity: 1; transform: none; }
.ct-copybtn.done .ct-tick path { stroke-dashoffset: 0; }

.ct-body { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 22px; padding: 18px 0; }
.ct-msg { margin: 0; font: 500 clamp(24px, 2.35vw, 34px)/1.28 var(--w-display); letter-spacing: -0.015em; color: var(--grey); text-wrap: pretty; }
.ct-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.ct-w { display: inline-block; white-space: nowrap; }
.ct-c { opacity: 0; transition: opacity 90ms ease-out; } .ct-c.on { opacity: 1; }
.ct-caret { display: inline-block; position: relative; width: 0; height: 1em; vertical-align: text-bottom; }
.ct-caret::after { content: ""; position: absolute; left: 1px; top: 0.06em; bottom: -0.04em; width: 3px; border-radius: 1px; background: var(--red); }
.w-win.fin .ct-caret::after { animation: w-blink 1.1s steps(1) infinite; }
.ct-more { display: flex; flex-direction: column; gap: 12px; } .ct-more .ct-skel { height: 7px; background: rgba(223, 229, 232, 0.08); }

.ct-send { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding-top: 20px; border-top: 1px solid var(--wv-line); }
.ct-go { min-height: 56px; padding: 0 32px; margin-right: 8px; font-size: 16px; }
.world-ov .ct-send a.ct-ghost.ct-ghost.ct-ghost { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; min-width: 48px; padding: 0 20px; border: 1px solid rgba(223, 229, 232, 0.2); border-radius: 999px; color: var(--grey); font: 500 14px/1 var(--w-sans); text-decoration: none; transition: background-color 160ms ease-out, border-color 160ms ease-out; }
.world-ov a.ct-ghost::before, .world-ov a.ct-ghost::after { display: none !important; }
.world-ov .ct-send a.ct-ghost:hover { background: rgba(223, 229, 232, 0.07); border-color: rgba(223, 229, 232, 0.4); }

.ct-stacked .ct-col { left: 16px; right: 16px; width: auto; top: max(var(--w-safe-top), 56px); bottom: calc(var(--ct-wh) + 24px); justify-content: flex-start; }
.ct-stacked .ct-h { font-size: 32px; margin-bottom: 14px; }
.ct-stacked .ct-sig { gap: 3px; padding-top: 10px; } .ct-stacked .ct-name { font-size: 17px; } .ct-stacked .ct-role, .ct-stacked .ct-loc { font-size: 13px; }
.ct-stacked .w-win-body { padding: 0 14px 14px; }
.ct-stacked .ct-field { min-height: 60px; gap: 12px; } .ct-stacked .ct-subject, .ct-stacked .ct-more { display: none; }
.ct-stacked .ct-chip { min-width: 0; } .ct-stacked .ct-addr { font-size: 13px; }
.ct-stacked .ct-msg { font-size: 21px; } .ct-stacked .ct-body { padding: 12px 0; }
.ct-stacked .ct-send { padding-top: 12px; gap: 8px; }
.ct-stacked .ct-go { flex: 1 0 100%; margin: 0; min-height: 52px; }
.ct-stacked .ct-ghost { flex: 1 1 0; padding: 0 8px; }
`;
