// The hero's DOM overlay (text, links, buttons), shared by the section and by the site's poster (which shows it before the 3D scene exists).
import { PROFILE } from "../../../shared/content.js";

export const CSS = `.hero-ui{position:absolute;inset:0}
.hero-ui>*{pointer-events:auto}
.hero-mark{position:absolute;top:32px;left:48px;font:700 18px "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.02em;color:var(--grey);text-decoration:none}
.hero-copy{position:absolute;left:max(var(--w-safe-left),clamp(20px,3.4vw,48px));bottom:max(var(--w-safe-bottom),clamp(24px,5vh,56px));max-width:min(460px,88vw)}
.hero-kicker{font:400 13px/1.5 var(--w-sans);margin:0 0 12px}
.hero-kicker .role{opacity:.55;margin-left:2.4em}
.hero-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.hero-h{font:700 clamp(30px,3.6vw,54px)/1 var(--w-display);letter-spacing:-.03em;margin:0 0 16px;text-wrap:balance}
.hero-h em{font-style:normal;color:var(--red)}
.hero-row{display:flex;align-items:center;gap:22px}
.hero-row a{color:var(--grey);font-size:15px}
.hero-hint{margin:16px 0 0;font:400 13px/1.5 var(--w-sans);opacity:0;transition:opacity .6s}
.hero-hint.show{opacity:.7}
.hero-topv{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:none!important;color:var(--grey);opacity:.5;transition:opacity .25s;will-change:transform}
.hero-topv span{font:600 11px/1 var(--w-sans);letter-spacing:.14em;text-transform:uppercase}
.hero-topv svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;animation:hero-bob 2.4s ease-in-out infinite}
.hero-topv.on{opacity:1}
@keyframes hero-bob{50%{transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.hero-topv svg{animation:none}}
.hero-twins{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.hero-twins:focus-within{width:auto;height:auto;overflow:visible;clip:auto;top:24px;left:50%;transform:translateX(-50%);display:flex;gap:8px;padding:8px;border-radius:16px;background:rgba(17,18,23,.9)}
.hero-twins button{appearance:none;border:1px solid rgba(223,229,232,.3);background:none;color:var(--grey);font:500 13px/1 var(--w-sans);padding:0 14px;min-height:40px;border-radius:999px;cursor:pointer}
@media (max-width:600px){.hero-row{gap:16px}.hero-mark{left:20px;top:24px}}`;

/** The overlay element with its text filled in; no handlers (the section and the poster each wire their own). */
export function buildHeroOverlay(): HTMLElement {
  const overlay = document.createElement("div");
  overlay.innerHTML = `<style>${CSS}</style><div class="hero-ui">
  <a class="hero-mark" href="#top" aria-label="Wilson Patro, back to the top">WP</a>
  <p class="hero-sr">Camera shots: press 1 for the CPU, 2 for the keyboard, 3 for the mug, 4 for the phone, 5 for the top view, 6 for the headphones, 7 for the PC monitor with code running, Escape to go back.</p>
  <div class="hero-copy">
    <p class="hero-kicker"><span class="nm"></span><span class="role"></span></p>
    <h1 class="hero-h"></h1>
    <div class="hero-row"><button class="hero-pill" type="button">Step inside</button><a class="hero-cv"></a></div>
    <p class="hero-hint">Click the desk to look closer.</p>
  </div>
  <div class="hero-topv" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg><span>Top view</span></div>
  <div class="hero-twins" role="group" aria-label="Look closer"></div>
  <div class="w-cur" aria-hidden="true"></div><div class="w-curl" aria-hidden="true"></div></div>`;
  (overlay.querySelector(".nm") as HTMLElement).textContent = PROFILE.name;
  (overlay.querySelector(".role") as HTMLElement).textContent = PROFILE.role;
  { const h = overlay.querySelector(".hero-h") as HTMLElement, cut = PROFILE.introLine.indexOf("built from scratch"), em = document.createElement("em");
    h.append(PROFILE.introLine.slice(0, cut)); em.textContent = PROFILE.introLine.slice(cut); h.append(em); }
  { const a = overlay.querySelector(".hero-cv") as HTMLAnchorElement; a.href = PROFILE.resume; a.textContent = "Résumé"; }
  return overlay;
}
