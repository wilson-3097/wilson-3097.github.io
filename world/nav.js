// The top navigation, "glass rail": one borderless glass pill (WP mark, all section names). A softly feathered lens sits behind the current name and is driven directly by the
// world's progress (it slides and stretches between names as the page travels; a far click glides it in one move); a red hairline in the lens fills with progress through the section.
// Narrow screens: the same pill shows mark + current name + counter, and grows downward into the full list. Only transform/opacity animate (the phone pill's height is the one
// exception: a rare, contained, layout-isolated transition). The rAF loop reads world.stats only (no layout reads) and writes only what changed.
import { PROFILE } from "../shared/content.js";
const NAMES = { hero: "Home", about: "About", story: "Story", work: "Work", system: "Systems", path: "Journey", skills: "Skills", proof: "Proof", contact: "Contact" };
const labelOf = (id) => NAMES[id] ?? id;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DEFAULT_SPAN = 3, LW = 60, LH = 48, ROW = 48, STRETCH = 0.12; // lens: desktop width / phone row height are the fixed sizes that scale to each name
// colours: Obsidian #111217, Ice Grey #dfe5e8, Racing Red #e5232c (the hairline only)
const SHADOW = "0 1px 10px rgba(0,0,0,.55)";
const CSS = `
.nv{position:fixed;left:0;right:0;top:0;z-index:45;height:0;pointer-events:none;color:#dfe5e8;color:oklch(0.93 0.006 215);font:500 13px/1 "Geist",var(--w-sans,system-ui,sans-serif);letter-spacing:.01em;-webkit-font-smoothing:antialiased;}
.nv *{box-sizing:border-box;margin:0;padding:0}
.nv-pill{position:absolute;right:calc(env(safe-area-inset-right,0px) + 24px);top:16px;width:max-content;display:flex;align-items:center;height:46px;padding:4px;border-radius:23px;pointer-events:auto;
  background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02)),rgba(14,15,19,.34);-webkit-backdrop-filter:blur(18px) saturate(1.35);backdrop-filter:blur(18px) saturate(1.35);
  box-shadow:0 14px 36px -12px rgba(0,0,0,.55),0 2px 10px rgba(0,0,0,.18);contain:layout style;clip-path:inset(-48px);
  transition:opacity .26s cubic-bezier(.23,1,.32,1),transform .26s cubic-bezier(.23,1,.32,1),clip-path .26s cubic-bezier(.23,1,.32,1),visibility 0s}
.nv[data-hide] .nv-pill{opacity:0;visibility:hidden;transform:translate3d(0,6px,0);clip-path:inset(-48px -48px -48px 100%);transition:opacity .16s linear,transform .16s ease-in,clip-path .16s ease-in,visibility 0s linear .16s} /* on the hero: a wipe off to the right; no paint, no backdrop-filter cost, no focus */
.nv-hd,.nv-clip{display:contents}
.nv-mark{position:relative;flex:none;margin-right:4px;display:flex;align-items:center;justify-content:center;width:38px;height:38px;border:0;border-radius:19px;background:none;color:inherit;text-decoration:none;cursor:pointer;
  font:700 15px/1 "Bricolage Grotesque",var(--w-display,system-ui,sans-serif);letter-spacing:-.02em;text-shadow:${SHADOW};-webkit-tap-highlight-color:transparent;transition:transform .09s ease-out}
.nv-mark::before,.nv-tg::before{content:"";position:absolute;inset:0;border-radius:inherit;background:rgba(255,255,255,.08);opacity:0;transition:opacity .12s linear;pointer-events:none}
.nv-mark:active,.nv-tg:active{transform:scale(.97)}
.nv-list{position:relative;display:flex;list-style:none;height:38px}
.nv-list li{display:flex}
.nv-ln,.nv-gh{position:absolute;left:0;top:0;width:${LW}px;height:38px;border-radius:19px;pointer-events:none;will-change:transform}
.nv-ln{z-index:0;background:radial-gradient(closest-side,rgba(255,255,255,.17) 62%,rgba(255,255,255,0))}
.nv-gh{z-index:0;background:radial-gradient(closest-side,rgba(255,255,255,.11) 55%,rgba(255,255,255,0));opacity:0;transition:transform .14s cubic-bezier(.23,1,.32,1),opacity .14s linear}
.nv-hl{position:absolute;left:0;top:33px;z-index:1;width:40px;height:2px;border-radius:1px;background:#e5232c;background:oklch(0.6 0.22 25);transform-origin:0 50%;pointer-events:none;will-change:transform,opacity}
.nv-b{position:relative;z-index:2;height:38px;padding:0 13px;border:0;border-radius:19px;background:none;color:inherit;font:inherit;letter-spacing:inherit;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent;transition:transform .09s ease-out,opacity .14s linear calc(var(--i,0) * 20ms)}
.nv[data-hide] .nv-b{opacity:0;transition:transform .09s ease-out,opacity .1s linear} /* the names follow the wipe right to left, 20 ms apart */
.nv-b:active{transform:scale(.97)}
.nv-t{display:block;opacity:calc(.62 + .38 * var(--w,0));text-shadow:${SHADOW};pointer-events:none} /* --w: the lens overlap, written per frame */
@media (hover:hover){.nv-b:hover .nv-t{opacity:max(.95,calc(.62 + .38 * var(--w,0)))}.nv-mark:hover::before,.nv-tg:hover::before{opacity:1}}
.nv :focus-visible{outline:2px solid #dfe5e8;outline:2px solid oklch(0.93 0.006 215);outline-offset:2px}
.nv-tg{display:none}
.nv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* narrow / touch: the same pill, grown downward */
.nv[data-m] .nv-pill{top:calc(env(safe-area-inset-top,0px) + 10px);right:calc(env(safe-area-inset-right,0px) + 16px);width:min(264px,calc(100% - 32px));flex-direction:column;align-items:stretch;justify-content:flex-start;
  max-height:calc(100dvh - 24px);transition:height .34s cubic-bezier(.32,.72,0,1),opacity .26s cubic-bezier(.23,1,.32,1),transform .26s cubic-bezier(.23,1,.32,1),clip-path .26s cubic-bezier(.23,1,.32,1),visibility 0s}
.nv[data-m][data-hide] .nv-pill{transition:opacity .16s linear,transform .16s ease-in,clip-path .16s ease-in,visibility 0s linear .16s}
.nv[data-m][data-open] .nv-pill{height:min(var(--nv-full,434px),calc(100dvh - 28px))}
.nv[data-m] .nv-hd{display:flex;align-items:center;flex:none;height:38px}
.nv[data-m] .nv-clip{display:block;flex:1;min-height:0;overflow:hidden;border-radius:0 0 19px 19px}
.nv[data-m] .nv-mark{margin-right:0}
.nv[data-m] .nv-tg{position:relative;flex:1;display:flex;align-items:center;gap:8px;height:38px;margin-left:2px;padding:0 10px 0 8px;border:0;border-radius:19px;background:none;color:inherit;font:inherit;letter-spacing:inherit;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent;transition:transform .09s ease-out}
.nv-cur{flex:1;font-size:14px;font-weight:600;text-shadow:${SHADOW};white-space:nowrap}
.nv-ct{font-size:12px;opacity:.7;font-variant-numeric:tabular-nums;letter-spacing:.04em;text-shadow:${SHADOW}}
.nv-ic{display:grid;width:16px;height:16px}
.nv-ic svg{grid-area:1/1;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;transition:opacity .16s linear,transform .22s cubic-bezier(.23,1,.32,1)}
.nv-ic .x{opacity:0;transform:rotate(-90deg) scale(.6)}
.nv[data-open] .nv-ic .x{opacity:1;transform:none}
.nv[data-open] .nv-ic .c{opacity:0;transform:rotate(90deg) scale(.6)}
.nv[data-m] .nv-list{display:block;height:auto;max-height:100%;margin-top:4px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y;visibility:hidden;opacity:0;transition:opacity .14s linear,visibility 0s linear .16s}
.nv[data-m][data-open] .nv-list{visibility:visible;opacity:1;transition:opacity .2s linear .1s,visibility 0s}
.nv[data-m] .nv-list li{display:block}
.nv[data-m] .nv-b{display:flex;align-items:center;width:100%;height:${ROW}px;padding:0 16px;font-size:15px;text-align:left;border-radius:16px}
.nv[data-m] .nv-b:focus-visible{outline-offset:-3px}
.nv[data-m] .nv-ln{width:100%;height:${LH}px;border-radius:16px}
.nv[data-m] .nv-gh{display:none}
@media (prefers-reduced-motion:reduce){
  .nv-pill,.nv[data-m] .nv-pill,.nv-b,.nv-t,.nv-mark,.nv-tg,.nv-ic svg,.nv-list,.nv-gh,.nv-mark::before,.nv-tg::before{transition:none!important}}
`;
export function mountNav(defs, world) {
    // the engine's hash/goto bridge (hero mark, contact's back button): lives here so it works with or without the visible nav
    const onGoto = (e) => { const d = e.detail; e.preventDefault(); world.goTo(d.id, d.p); };
    window.addEventListener("world:goto", onGoto);
    const qs = new URLSearchParams(location.search);
    if (qs.get("nav") === "0" || qs.get("plain") === "1")
        return () => window.removeEventListener("world:goto", onGoto);
    // ---- data: sections, stops (the same rule as core.ts), global progress positions
    const secs = [];
    let total = 0;
    defs.forEach((d, i) => {
        const span = d.span ?? DEFAULT_SPAN, ps = (d.stops?.length ? d.stops : [d.rest ?? 0.4]).map((x) => clamp(x, 0, 1));
        const gf = total + Math.min(...ps) * span, gl = total + Math.max(...ps) * span;
        secs.push({ id: d.id, name: labelOf(d.id), start: total, span, gf, gl });
        total += span;
    });
    const S = secs.length, firstG = secs[0]?.gf ?? 0, END_G = total + 0.05;
    if (!S)
        return () => window.removeEventListener("world:goto", onGoto);
    // ---- DOM
    const mk = (tag, cls, parent) => { const el = document.createElement(tag); el.className = cls; parent?.appendChild(el); return el; };
    const root = document.createElement("nav");
    root.className = "nv";
    root.dataset.hide = "1";
    root.inert = true;
    root.setAttribute("aria-label", "Sections");
    root.style.setProperty("--nv-full", `${8 + 38 + 4 + S * ROW}px`);
    const style = document.createElement("style");
    style.textContent = CSS;
    const pill = mk("div", "nv-pill", root);
    const hd = mk("div", "nv-hd", pill);
    const mark = mk("a", "nv-mark", hd);
    mark.href = "#hero";
    mark.textContent = PROFILE.initials;
    mark.setAttribute("aria-label", `${PROFILE.name}, back to the top`);
    const tg = mk("button", "nv-tg", hd);
    tg.type = "button";
    tg.setAttribute("aria-expanded", "false");
    tg.setAttribute("aria-controls", "nv-list");
    const curName = mk("span", "nv-cur", tg), ct = mk("span", "nv-ct", tg), ic = mk("span", "nv-ic", tg);
    ic.setAttribute("aria-hidden", "true");
    ic.innerHTML = '<svg class="c" viewBox="0 0 16 16"><path d="M4 6.5l4 4 4-4"/></svg><svg class="x" viewBox="0 0 16 16"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>';
    const clip = mk("div", "nv-clip", pill);
    const list = mk("ul", "nv-list", clip);
    list.id = "nv-list";
    const gh = mk("i", "nv-gh", list), lens = mk("i", "nv-ln", list), hl = mk("i", "nv-hl", list);
    [gh, lens, hl].forEach((el) => el.setAttribute("aria-hidden", "true"));
    const btns = [], ts = [], ws = [];
    secs.forEach((s, i) => {
        const li = mk("li", "", list), b = mk("button", "nv-b nv-seg", li);
        b.type = "button";
        b.setAttribute("aria-label", s.name);
        li.style.setProperty("--i", String(S - 1 - i));
        const t = mk("span", "nv-t", b);
        ts.push(t);
        t.textContent = s.name;
        t.setAttribute("aria-hidden", "true");
        b.addEventListener("click", () => jump(s.id));
        b.addEventListener("pointerenter", (e) => hover(i, e));
        btns.push(b);
    });
    list.addEventListener("pointerleave", () => { gh.style.opacity = "0"; });
    const sr = mk("div", "nv-sr", root);
    sr.setAttribute("role", "status");
    sr.setAttribute("aria-live", "polite");
    document.head.appendChild(style);
    document.body.appendChild(root);
    // ---- layout (measured once, again on resize / font load / breakpoint)
    const mq = matchMedia("(max-width: 959px)"), rq = matchMedia("(prefers-reduced-motion: reduce)");
    let mob = false, reduced = rq.matches, pillW = 0, listW = 0, pos = [], sz = [];
    function layout() {
        mob = mq.matches;
        if (mob)
            root.dataset.m = "1";
        else
            delete root.dataset.m;
        pos = btns.map((b) => (mob ? b.offsetTop + b.offsetHeight / 2 : b.offsetLeft + b.offsetWidth / 2));
        sz = btns.map((b) => (mob ? b.offsetHeight : b.offsetWidth));
        pillW = pill.offsetWidth;
        listW = list.clientWidth; // phone: width of the rows (the lens fills it)
        hl.style.width = (mob ? Math.max(8, listW - 32) : LW - 20) + "px";
        list.inert = mob && !open;
        wake();
    }
    // ---- state
    let open = false, curI = -1, dirty = true, fresh = true, lastG = NaN, raf = 0, shownF = 0;
    let tw = null, shownC = 0, shownS = LW, shownV = 0; // the world teleports on a far click / End / hash jump: the lens then glides in one move; the world's own progress takes over once the page has arrived
    let hidden = true;
    function setHidden(v) { if (v === hidden)
        return; hidden = v; root.toggleAttribute("data-hide", v); root.inert = v; if (v)
        setOpen(false, false); }
    function wake() { dirty = true; }
    function jump(id, p) { try {
        world.goTo(id, p);
    }
    catch { /* the world is not ready yet: ignore */ } if (mob)
        setOpen(false, true); }
    function setOpen(v, focusToggle) {
        if (v === open)
            return;
        open = v;
        root.toggleAttribute("data-open", v);
        tg.setAttribute("aria-expanded", String(v));
        tg.setAttribute("aria-label", v ? "Close sections" : `Sections, now at ${secs[Math.max(0, curI)].name}`);
        list.inert = mob && !v;
        if (!v && focusToggle)
            tg.focus({ preventScroll: true });
    }
    function setCur(ci, announce) {
        curI = ci;
        btns.forEach((b, i) => { if (i === ci)
            b.setAttribute("aria-current", "true");
        else
            b.removeAttribute("aria-current"); });
        curName.textContent = secs[ci].name;
        ct.textContent = `${String(ci + 1).padStart(2, "0")} / ${String(S).padStart(2, "0")}`;
        if (!open)
            tg.setAttribute("aria-label", `Sections, now at ${secs[ci].name}`);
        if (announce) {
            sr.textContent = secs[ci].name;
            if (!reduced)
                curName.animate?.([{ opacity: 0, transform: "translate3d(0,4px,0)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: "cubic-bezier(.23,1,.32,1)" });
        }
    }
    function setT(el, v) { if (el.style.transform !== v)
        el.style.transform = v; }
    setCur(0, false); // the page starts on the hero: the lens is in place from the first frame
    const place = (el, c, size) => { setT(el, mob ? `translate3d(0,${(c - LH / 2).toFixed(2)}px,0) scaleY(${(size / LH).toFixed(4)})` : `translate3d(${(c - LW / 2).toFixed(2)}px,0,0) scaleX(${(size / LW).toFixed(4)})`); };
    function hover(i, e) {
        if (mob || e.pointerType === "touch" || !sz.length)
            return;
        if (gh.style.opacity !== "1") {
            gh.style.transition = "opacity .14s linear";
            place(gh, pos[i], sz[i]);
            void gh.offsetWidth;
            gh.style.transition = "";
        }
        else
            place(gh, pos[i], sz[i]); // first show: appear in place, no glide from the left
        gh.style.opacity = "1";
    }
    // ---- events
    tg.addEventListener("click", (e) => { setOpen(!open, false); if (open && e.detail === 0)
        btns[Math.max(0, curI)].focus({ preventScroll: true }); });
    mark.addEventListener("click", (e) => { e.preventDefault(); jump("hero", 0); });
    const onDown = (e) => { if (open && !root.contains(e.target))
        setOpen(false, false); };
    const onKey = (e) => { if (e.key === "Escape" && open) {
        const inside = root.contains(document.activeElement);
        setOpen(false, inside);
    } };
    addEventListener("pointerdown", onDown);
    addEventListener("keydown", onKey);
    root.addEventListener("keydown", (e) => {
        const i = btns.indexOf(e.target), k = e.key;
        if (i < 0 && !(mob && open))
            return;
        const f = (j) => { btns[clamp(j, 0, S - 1)].focus({ preventScroll: true }); e.preventDefault(); };
        if (i >= 0) {
            if (k === "ArrowRight" || (mob && k === "ArrowDown"))
                f(i + 1);
            else if (k === "ArrowLeft" || (mob && k === "ArrowUp"))
                f(i - 1);
            else if (k === "Home")
                f(0);
            else if (k === "End")
                f(S - 1);
        }
        if (["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " ", "PageUp", "PageDown"].includes(k) || (mob && (k === "ArrowDown" || k === "ArrowUp")))
            e.stopPropagation(); // the engine's own keys never fire while focus is on the rail
    });
    root.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    root.addEventListener("touchmove", (e) => e.stopPropagation(), { passive: true });
    root.addEventListener("wheel", (e) => { if (open) {
        e.preventDefault();
        e.stopPropagation();
    } }, { passive: false });
    const onMq = () => { reduced = rq.matches; if (!mq.matches && open)
        setOpen(false, false); layout(); };
    mq.addEventListener("change", onMq);
    rq.addEventListener("change", onMq);
    const ro = new ResizeObserver(() => layout());
    ro.observe(pill);
    ro.observe(list);
    void document.fonts?.ready.then(layout);
    // ---- the loop: no layout reads; writes only when the (smoothed) progress or the layout changed
    const fOf = (g) => {
        if (g <= secs[0].gf)
            return 0;
        for (let i = S - 1; i >= 0; i--)
            if (g >= secs[i].gf) {
                if (i === S - 1 || g <= secs[i].gl)
                    return i;
                return i + clamp((g - secs[i].gl) / (secs[i + 1].gf - secs[i].gl || 1), 0, 1);
            }
        return 0;
    };
    const prog = (x, g) => clamp(x.gl > x.gf ? (g - x.gf) / (x.gl - x.gf) : (g - x.start) / x.span, 0, 1);
    function frame(now) {
        raf = requestAnimationFrame(frame);
        if (document.hidden)
            return;
        const st = world.stats, g = Number(st.g);
        if (!isFinite(g))
            return;
        const ci = secs.findIndex((x) => x.id === String(st.section ?? ""));
        if (ci >= 0 && ci !== curI)
            setCur(ci, !hidden);
        setHidden(String(st.section ?? "hero") === "hero"); // the nav lives below the hero: it shows from About on and hides again on the way back (loop wrap included)
        if (hidden) {
            tw = null;
            dirty = true;
            fresh = true;
            return;
        } // frozen while hidden, so the wipe-out never shows the lens snapping home; it is re-placed on the first visible frame
        if (g === lastG && !dirty && !tw)
            return; // at rest: nothing to write
        lastG = g;
        dirty = false;
        if (!pos.length)
            return;
        let sk = 1, c, base, v, f = fOf(g);
        if (reduced)
            f = Math.round(f);
        if (!tw && !fresh && !reduced && Math.abs(f - shownF) > 1.2)
            tw = { t0: now, c0: shownC, s0: shownS, v0: shownV, i: Math.round(f), f0: shownF }; // the page jumped (a step is < 0.1 per frame)
        fresh = false;
        if (tw) {
            const u = clamp((now - tw.t0) / 520, 0, 1), e = 1 - (1 - u) ** 3, k = tw.i; // one ease-out move to the target name, droplet-stretched
            c = tw.c0 + (pos[k] - tw.c0) * e;
            base = tw.s0 + (sz[k] - tw.s0) * e;
            sk = 1 + 0.16 * Math.sin(Math.PI * e);
            v = tw.v0 + (prog(secs[k], secs[k].gf) - tw.v0) * e;
            f = tw.f0 + (k - tw.f0) * e;
            if (u >= 1 && (Math.abs(fOf(g) - k) < 0.02 || now - tw.t0 > 3000))
                tw = null;
        }
        else {
            const i0 = Math.min(S - 1, Math.floor(f)), i1 = Math.min(S - 1, i0 + 1), t = f - i0;
            c = pos[i0] + (pos[i1] - pos[i0]) * t;
            base = sz[i0] + (sz[i1] - sz[i0]) * t;
            sk = 1 + STRETCH * Math.sin(Math.PI * t); // a droplet: widest mid-travel
            const ve = prog(secs[i0], secs[i0].gl), vs = prog(secs[i1], secs[i1].gf);
            v = t === 0 ? prog(secs[i0], g) : ve + (vs - ve) * t; // the bar drains into the next section as the lens travels, then fills from there
        }
        const size = base * sk;
        shownF = f;
        shownC = c;
        shownS = base;
        shownV = v;
        place(lens, c, size);
        const lx = c - size / 2, vv = Math.max(v, 0.001);
        setT(hl, mob ? `translate3d(16px,${(c + LH / 2 - 38).toFixed(2)}px,0) scaleX(${vv.toFixed(4)})` : `translate3d(${(lx + 10).toFixed(2)}px,0,0) scaleX(${(vv * (size - 20) / (LW - 20)).toFixed(4)})`);
        ts.forEach((t, i) => { const w = clamp(1 - Math.abs(f - i), 0, 1).toFixed(2); if (ws[i] !== w) {
            ws[i] = w;
            t.style.setProperty("--w", w);
        } }); // names cross-fade with the lens overlap
    }
    layout();
    raf = requestAnimationFrame(frame);
    return () => {
        cancelAnimationFrame(raf);
        raf = 0;
        ro.disconnect();
        mq.removeEventListener("change", onMq);
        rq.removeEventListener("change", onMq);
        removeEventListener("pointerdown", onDown);
        removeEventListener("keydown", onKey);
        window.removeEventListener("world:goto", onGoto);
        root.remove();
        style.remove();
    };
}
