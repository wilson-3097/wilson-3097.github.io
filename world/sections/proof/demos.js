// The four evidence windows of the proof section (v6). Each is a software window that explains one number.
// Words: only the four ACHIEVEMENTS lines, ILLUS_WORDS and the story labels of OPTIONS[1]. Everything else is skeleton bars. One red element (or group) per window.
// Animation: transform and opacity only; each demo plays on its own clock (set(u, ct)), then holds with CSS ambient life under `.pf-anim .fin` (and `live` for the ring).
import { ACHIEVEMENTS, ILLUS_WORDS, OPTIONS } from "../../../shared/content.js";
import { createWin, graph, h, seg, smooth } from "../../win.js";
const tog = (e, c, v) => { if (e.classList.contains(c) !== v)
    e.classList.toggle(c, v); };
const lerp = (a, b, k) => a + (b - a) * k;
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const A = ACHIEVEMENTS, ILLUS = ILLUS_WORDS[ILLUS_WORDS.length - 1], TOP15 = ILLUS_WORDS[10], REVIEW = ILLUS_WORDS[9];
const story = OPTIONS[1].places.find((p) => p.id === "story").labels; // Before: hours, After: minutes
const word = (line, w) => { if (!line.includes(w))
    throw new Error("proof: '" + w + "' is not in its source line"); return w; };
// ---- 1. "2nd": a leaderboard. Skeleton rows settle into order; the second row (Clickwright) is the marked one.
function board() {
    const win = createWin({ title: A[0].line1, tag: ILLUS, cls: "pf-w" });
    const N = 6, START = [2, 4, 0, 5, 1, 3], NAME = [46, 38, 0, 34, 44, 30], SCORE = [0.92, 0.84, 0.7, 0.58, 0.46, 0.34];
    const head = h("div", "pf-hd");
    for (const w of [8, 26, 30]) {
        const b = h("i", "w-bar w-bar-s");
        b.style.width = w + "%";
        head.append(b);
    }
    const lb = h("div", "pf-lb");
    const rows = Array.from({ length: N }, (_, i) => {
        const r = h("div", "pf-r"), ri = h("div", "pf-ri"), mk = h("i", "pf-mk");
        const nm = i === 1 ? h("span", "pf-nm", word(A[0].line2, "Clickwright")) : h("i", "w-bar w-bar-s");
        if (i !== 1)
            nm.style.width = NAME[i] + "%";
        else
            nm.style.flex = "none";
        const sc = h("div", "w-bar pf-sc"), fl = h("i", "w-bar-f");
        sc.append(fl);
        ri.append(mk, h("i", "pf-rk"), nm, sc);
        r.append(ri);
        lb.append(r);
        return { r, fl, mk, last: "", lastF: "", lastO: "" };
    });
    win.body.append(head, lb);
    return { id: "board", win, dur: 3.6, set(u) {
            rows.forEach((o, i) => {
                const k = smooth(0.1 + i * 0.03, 0.62 + i * 0.03, u), tf = `translateY(${(lerp(START[i], i, k) * 100).toFixed(2)}%)`;
                if (tf !== o.last) {
                    o.last = tf;
                    o.r.style.transform = tf;
                }
                const op = seg(u, 0, 0.12).toFixed(2);
                if (op !== o.lastO) {
                    o.lastO = op;
                    o.r.style.opacity = op;
                }
                const f = (SCORE[i] * smooth(0.45 + i * 0.03, 0.85 + i * 0.02, u)).toFixed(3);
                if (f !== o.lastF) {
                    o.lastF = f;
                    o.fl.style.transform = `scaleX(${f})`;
                }
            });
            tog(rows[1].r, "hi", u > 0.72);
        } };
}
// ---- 2. "Top 15": a field of 5000 dots (one canvas drawn once per size); a sweep crosses it and 15 stay lit, scattered, unranked.
function field() {
    const win = createWin({ title: TOP15, tag: ILLUS, cls: "pf-w" });
    const r = rng(15), COLS = 100, ROWS = 50, dots = []; // 100 x 50 = 5000, normalised 0..1
    for (let j = 0; j < ROWS; j++)
        for (let i = 0; i < COLS; i++)
            dots.push((i + 0.5 + (r() - 0.5) * 0.7) / COLS, (j + 0.5 + (r() - 0.5) * 0.7) / ROWS);
    const pick = [];
    while (pick.length < 15) {
        const n = Math.floor(r() * (dots.length / 2)), x = dots[n * 2], y = dots[n * 2 + 1];
        if (x > 0.05 && x < 0.95 && y > 0.08 && y < 0.92 && pick.every((q) => Math.hypot((q[0] - x) * 2, q[1] - y) > 0.2))
            pick.push([x, y]);
    }
    pick.sort((a, b) => a[0] - b[0]);
    const top = h("div", "pf-cap"), lg = h("span", "pf-lg");
    lg.append(h("i", "pf-sw8"), h("span", "", TOP15));
    top.append(h("span", "", word(A[1].line2, "5000+ teams")), lg);
    const fld = h("div", "pf-fld"), cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    const draw = () => {
        const w = fld.clientWidth, hh = fld.clientHeight;
        if (!w || !hh)
            return;
        const pr = Math.min(2, devicePixelRatio || 1);
        cv.width = Math.round(w * pr);
        cv.height = Math.round(hh * pr);
        const g = cv.getContext("2d");
        g.fillStyle = "rgba(223,229,232,0.34)";
        const rad = Math.max(0.9, Math.min(w / COLS, hh / ROWS) * 0.2) * pr;
        for (let k = 0; k < dots.length; k += 2) {
            g.beginPath();
            g.arc(dots[k] * cv.width, dots[k + 1] * cv.height, rad, 0, 6.2832);
            g.fill();
        }
    };
    new ResizeObserver(draw).observe(fld); // one-time per size, never per frame
    const sw = h("div", "pf-swp"), tint = h("i", "pf-swt"), line = h("i", "pf-swl");
    sw.append(tint, line);
    const lit = pick.map(([x, y]) => { const d = h("i", "pf-ld"); d.style.left = x * 100 + "%"; d.style.top = y * 100 + "%"; return d; });
    fld.append(cv, sw, ...lit);
    win.body.append(top, fld);
    return { id: "field", win, dur: 4, set(u) {
            const k = smooth(0.12, 0.8, u);
            tint.style.transform = `scaleX(${k.toFixed(4)})`;
            tint.style.opacity = k > 0 && k < 1 ? "1" : "0";
            line.style.transform = `translateX(${((k - 1) * 100).toFixed(3)}%)`;
            line.style.opacity = k > 0 && k < 1 ? "1" : "0";
            lit.forEach((d, i) => tog(d, "on", k > 0 && (pick[i][0] <= k || k >= 1)));
        } };
}
// ---- 3. "90%": Before: hours (full) against After: minutes shrinking to a tenth, the removed 90% kept as a faint outline.
function bars2() {
    const win = createWin({ title: A[2].line1, tag: ILLUS, cls: "pf-w" });
    const mk = (label, red) => {
        const row = h("div", "pf-br"), track = h("div", "pf-tr"), fill = h("i", "pf-fill" + (red ? " pf-red" : ""));
        track.append(fill);
        row.append(h("p", "pf-bl", label), track);
        return { row, fill, track };
    };
    const bef = mk(story[0], false), aft = mk(story[1], true), out = h("i", "pf-out");
    aft.track.append(out);
    const axis = h("div", "pf-ax");
    for (let i = 0; i < 10; i++)
        axis.append(h("i"));
    win.body.append(bef.row, aft.row, axis);
    return { id: "bars", win, dur: 3.6, set(u) {
            bef.fill.style.transform = `scaleX(${smooth(0.04, 0.3, u).toFixed(4)})`;
            const a = smooth(0.26, 0.42, u), s = lerp(1, 0.1, smooth(0.46, 0.86, u));
            aft.fill.style.transform = `scaleX(${(a * s).toFixed(4)})`;
            out.style.opacity = String(smooth(0.5, 0.9, u).toFixed(3));
        } };
}
// ---- 4. "10": ten agent nodes around one command node; a review loop (a pulse) circulates the ring.
function ring() {
    const win = createWin({ title: A[3].line1, tag: ILLUS, cls: "pf-w pf-ag" });
    const N = 10, nodes = Array.from({ length: N }, (_, i) => ({ x: 50 + 41 * Math.sin((i / N) * Math.PI * 2), y: 30 - 23 * Math.cos((i / N) * Math.PI * 2) }));
    const all = [...nodes, { x: 50, y: 30, label: word(A[3].line2, "One command"), cls: "pf-hub" }];
    const edges = [...nodes.map((_, i) => [N, i]), ...nodes.map((_, i) => [i, (i + 1) % N])];
    const g = graph(60, all, edges, 2.4), cap = h("p", "pf-rl", REVIEW);
    win.body.append(g.el, cap);
    // the review loop: a round pulse with a short tail rides the ring in HTML (transform only, pixel size cached); nodes it passed stay lit for a moment
    const pu = [12, 9, 7, 5].map((d) => { const e = h("i", "pf-pu"); e.style.width = e.style.height = d + "px"; e.style.margin = -d / 2 + "px 0 0 " + -d / 2 + "px"; g.el.append(e); return e; });
    let W = 0, H = 0, shown = false;
    new ResizeObserver(() => { W = g.el.clientWidth; H = g.el.clientHeight; }).observe(g.el);
    const lit = nodes.map(() => false);
    const hide = () => { if (!shown)
        return; shown = false; pu.forEach((e) => { e.style.opacity = "0"; }); lit.forEach((_, j) => { lit[j] = false; tog(g.nodes[j], "pf-act", false); }); };
    const pulse = (t) => {
        shown = true;
        pu.forEach((e, i) => {
            const tt = t - i * 0.13, n = ((Math.floor(tt) % N) + N) % N, f = tt - Math.floor(tt), a = nodes[n], b = nodes[(n + 1) % N];
            e.style.transform = `translate3d(${(((a.x + (b.x - a.x) * f) / 100) * W).toFixed(1)}px,${(((a.y + (b.y - a.y) * f) / 60) * H).toFixed(1)}px,0)`;
            e.style.opacity = ["1", "0.55", "0.32", "0.18"][i];
        });
        lit.forEach((was, j) => { const d = (((t - j) % N) + N) % N, on = d < 0.9 || d > N - 0.15; if (on !== was) {
            lit[j] = on;
            tog(g.nodes[j], "pf-act", on);
        } });
    };
    return { id: "ring", win, dur: 3.8, set(u) {
            g.nodes.forEach((n, i) => tog(n, "on", i === N ? u > 0.02 : u > 0.06 + i * 0.04));
            nodes.forEach((_, i) => g.drawEdge(i, seg(u, 0.08 + i * 0.04, 0.24 + i * 0.04))); // spokes from the command
            nodes.forEach((_, i) => g.drawEdge(N + i, seg(u, 0.4 + i * 0.02, 0.5 + i * 0.02))); // the ring
            if (u < 0.6) {
                hide();
                return;
            }
            pulse(seg(u, 0.6, 1) * N);
        }, live(ct) { pulse(N + ct * 4); } };
}
export const buildDemos = () => [board(), field(), bars2(), ring()];
export const CSS = `
.pf-layer,.pf-col,.pf-head{pointer-events:none}
.pf-head{position:absolute;left:max(var(--w-safe-left),clamp(20px,3.4vw,48px));top:max(var(--w-safe-top),44px);right:16px}
.pf-head .w-h{margin:0;font-size:clamp(28px,3vw,44px)}
.pf-col{position:absolute;left:max(var(--w-safe-left),clamp(20px,3.4vw,48px));top:max(var(--w-safe-top),44px);bottom:max(var(--w-safe-bottom),clamp(24px,5vh,56px));width:var(--pf-cw,420px);display:grid;grid-template-columns:minmax(0,1fr);align-content:center}
.pf-t{grid-area:1/1;pointer-events:none;color:var(--grey)}
.pf-t>*{pointer-events:auto;user-select:text}
.pf-n{margin:0 0 .12em;font:700 var(--pf-ns,160px)/.9 var(--w-display);letter-spacing:-.045em;font-variant-numeric:tabular-nums;white-space:nowrap;text-shadow:0 2px 24px rgba(17,18,23,.7)}
.pf-l1{margin:0 0 10px;font:600 clamp(20px,1.9vw,28px)/1.15 var(--w-display);letter-spacing:-.015em;text-wrap:balance;text-shadow:0 1px 14px rgba(17,18,23,.85)}
.pf-l2{margin:0;font:400 clamp(15px,1.15vw,18px)/1.5 var(--w-sans);color:rgba(223,229,232,.88);max-width:46ch;text-shadow:0 1px 14px rgba(17,18,23,.85)}
.pf-stacked .pf-head{top:max(var(--w-safe-top),56px)}
.pf-stacked .pf-head .w-h{font-size:24px}
.pf-stacked .pf-col{left:16px;right:16px;width:auto;top:calc(max(var(--w-safe-top),56px) + 40px);bottom:calc(var(--pf-wh) + 24px);align-content:start}
.pf-stacked .pf-n{margin-bottom:6px}
.pf-stacked .pf-l1{font-size:17px;margin-bottom:6px}
.pf-stacked .pf-l2{font-size:13.5px;line-height:1.4}
.pf-w .w-win-body{gap:12px;padding:16px}
.pf-stacked .pf-w .w-win-body{padding:10px;gap:8px}
/* 1 board */
.pf-hd{flex:none;display:flex;gap:14px;align-items:center;height:16px;padding:0 14px}
.pf-hd .w-bar{height:6px}
.pf-lb{position:relative;flex:1;min-height:0}
.pf-r{position:absolute;left:0;right:0;top:0;height:calc(100%/6);will-change:transform}
.pf-ri{position:absolute;inset:4px 0;display:flex;align-items:center;gap:14px;padding:0 14px;border-radius:8px;background:rgba(223,229,232,.04);border:1px solid var(--wv-line)}
.pf-r.hi .pf-ri{background:var(--wv-3);border-color:rgba(223,229,232,.4);box-shadow:inset 0 1px 0 var(--wv-top)}
.pf-mk{position:absolute;left:-1px;top:6px;bottom:6px;width:4px;border-radius:2px;background:var(--red);transform:scaleY(0);opacity:0;transition:transform 160ms ease-out,opacity 160ms ease-out}
.pf-r.hi .pf-mk{transform:none;opacity:1}
.pf-rk{flex:none;width:24px;height:24px;border-radius:6px;border:1px solid var(--wv-line);background:rgba(223,229,232,.06)}
.pf-nm{font:500 14px/1 var(--w-mono);color:var(--grey)}
.pf-sc{flex:none;margin-left:auto;width:34%;height:8px}
.pf-stacked .pf-rk{width:18px;height:18px}.pf-stacked .pf-ri{gap:10px;padding:0 10px}
/* 2 field */
.pf-cap{flex:none;display:flex;justify-content:space-between;align-items:center;font:500 12.5px/1 var(--w-mono);color:rgba(223,229,232,.88)}
.pf-lg{display:inline-flex;align-items:center;gap:8px}
.pf-sw8{width:8px;height:8px;border-radius:50%;background:var(--red)}
.pf-fld{position:relative;flex:1;min-height:0}
.pf-fld canvas{position:absolute;inset:0;width:100%;height:100%}
.pf-swp{position:absolute;inset:0;pointer-events:none}
.pf-swt{position:absolute;inset:0;background:rgba(223,229,232,.05);transform-origin:0 50%;transform:scaleX(0);opacity:0}
.pf-swl{position:absolute;inset:0;border-right:1px solid rgba(223,229,232,.6);transform:translateX(-100%);opacity:0}
.pf-ld{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--red);transform:scale(0);opacity:0;transition:transform 140ms ease-out,opacity 140ms ease-out}
.pf-ld.on{transform:none;opacity:1}
/* 3 bars */
.pf-w:has(.pf-br) .w-win-body{justify-content:center;gap:0;padding:20px 22px}
.pf-br{margin-bottom:clamp(18px,4vh,40px)}
.pf-bl{margin:0 0 10px;font:500 13px/1 var(--w-mono);color:rgba(223,229,232,.92)}
.pf-tr{position:relative;height:clamp(40px,10vh,76px)}
.pf-fill{position:absolute;inset:0;border-radius:6px;background:rgba(223,229,232,.42);transform-origin:0 50%;transform:scaleX(0)}
.pf-fill.pf-red{background:var(--red)}
.pf-out{position:absolute;left:10%;right:0;top:0;bottom:0;border:1px dashed rgba(223,229,232,.4);border-radius:6px;opacity:0}
.pf-ax{display:flex;height:8px;margin-top:-6px}
.pf-ax i{flex:1;border-left:1px solid rgba(223,229,232,.22)}.pf-ax i:last-child{border-right:1px solid rgba(223,229,232,.22)}
/* 4 ring */
.pf-ag .w-win-body{position:relative}
.pf-ag .w-graph{flex:1;width:100%;height:100%;min-height:0;aspect-ratio:auto!important}
.pf-ag .w-node{min-width:28px;min-height:28px;padding:5px 8px;opacity:0;transition:opacity 140ms ease-out}
.pf-ag .w-node.on{opacity:1}
.pf-ag .w-node::after{content:"";position:absolute;inset:-1px;border-radius:inherit;background:rgba(223,229,232,.32);border:1px solid rgba(223,229,232,.7);opacity:0;transition:opacity 320ms ease-out}
.pf-ag .w-node.pf-act::after{opacity:1;transition-duration:90ms}
.pf-pu{position:absolute;left:0;top:0;border-radius:50%;background:var(--red);opacity:0;will-change:transform}
.pf-ag .w-node .w-bar{width:16px}
.pf-ag .pf-hub{padding:10px 16px;font:500 13px/1.2 var(--w-mono);background:var(--wv-2);border-color:rgba(223,229,232,.4);max-width:30%}
.pf-ag .w-edge{stroke-width:.35}
.pf-rl{position:absolute;right:16px;bottom:12px;margin:0;font:500 12px/1 var(--w-mono);color:rgba(223,229,232,.7)}
.pf-stacked .pf-ag .w-node{min-width:20px;min-height:20px;padding:3px 5px}.pf-stacked .pf-ag .w-node .w-bar{width:10px}.pf-stacked .pf-ag .pf-hub{padding:6px 8px;font-size:11.5px}
/* the shared window pulse would let the spokes show through the nodes: the ring has its own life */
.pf-ag.w-win.fin .w-node:not(.w-node-hub):not(.pf-x){animation:none}
/* ambient life once a demo has finished (no keyframes in reduced motion) */
@keyframes pf-sweep{0%{transform:translateX(-100%);opacity:.5}92%{opacity:.5}100%{transform:translateX(0);opacity:0}}
.pf-anim .w-win.fin .pf-swl{animation:pf-sweep 6s linear infinite}
.pf-anim .w-win.fin .pf-ld.on{animation:w-pulse 2.6s ease-in-out infinite}
.pf-anim .w-win.fin .pf-ld:nth-child(3n+4){animation-delay:.9s}.pf-anim .w-win.fin .pf-ld:nth-child(3n+5){animation-delay:1.7s}
.pf-anim .w-win.fin .pf-mk{animation:w-pulse 2.2s ease-in-out infinite}
.pf-anim .w-win.fin .pf-out{animation:w-pulse 3s ease-in-out infinite}
`;
