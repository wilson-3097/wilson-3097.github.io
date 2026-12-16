// The four demos of the about section: each is a software window running a tiny generic version of what the product does.
// Words: ILLUS_WORDS from shared/content.ts, plus the words the owner used himself for these products (see PUB and INS below). Everything else is skeleton bars. One red element per window.
import { ILLUS_WORDS, OWN_CARDS } from "../../../shared/content.js";
import { bars, createWin, h, seg } from "../../win.js";
const on = (e, c, v) => { e.classList.toggle(c, v); };
const [WEEK1, WEEK2, WEEK3, WEEK4, UNIT_IDEA, PLAN_READY, , , PUBLISHED, , , ILLUS] = ILLUS_WORDS;
const INS_TABS = ["Subject", "Grade", "Department", "Course", "Student"], INS_COVERAGE = "Coverage", INS_GROUPS = ["Units", "Assignments", "Portfolios"]; // the owner's words for Insights
const PUB_HEADS = ["Courses", "Units", "Subjects"]; // the owner's words for Publishing
const ease = (x) => 1 - Math.pow(1 - x, 3);
const bar = (w, s = false) => { const b = h("i", "w-bar" + (s ? " w-bar-s" : "")); b.style.width = w + "%"; return b; };
const mkWin = (i) => createWin({ title: OWN_CARDS[i].title, tag: ILLUS, cls: "ab-win" });
/** 1. A prompt is typed, then a four-week plan fills in column by column. */
function cda() {
    const win = mkWin(0);
    win.el.classList.add("ab-cda");
    const pr = h("div", "ab-pr"), field = h("div", "ab-field w-live"), pb = bars([86, 48], true), chip = h("span", "ab-chip");
    field.append(pb.el);
    chip.append(h("i", "ab-ck"), h("span", "", PLAN_READY));
    pr.append(h("span", "ab-lb", UNIT_IDEA), field, chip);
    const wks = h("div", "ab-wks"), W = [WEEK1, WEEK2, WEEK3, WEEK4], tbl = [[1.2, 1, 1.5], [1, 1.5, 1, 1.1], [1.4, 1, 1.2], [1, 1.3, 1, 1.5]];
    const cols = W.map((label, j) => {
        const col = h("div", "ab-wk"), cs = h("div", "ab-cards");
        col.append(h("p", "ab-lb", label), cs);
        const cards = tbl[j].map((g, n) => { const c = h("div", "ab-card ab-amb"); c.style.setProperty("--g", String(g)); c.style.setProperty("--d", ((j * 3 + n) * 0.37).toFixed(2) + "s"); c.append(bar(40 + ((j * 3 + n * 5) % 4) * 12, true), bar(86 - ((j + n) % 3) * 14)); cs.append(c); return c; });
        wks.append(col);
        return { col, cards };
    });
    win.body.append(pr, wks);
    return { id: "cda", win, dur: 5, set(u) {
            pb.set(seg(u, 0.02, 0.24));
            cols.forEach((c, j) => { const a = 0.26 + j * 0.165; on(c.col, "on", u > a); c.cards.forEach((k, n) => on(k, "on", u > a + 0.02 + n * 0.035)); });
            on(chip, "on", u >= 0.94);
        } };
}
/** 2. Five view tabs, the active mark travels along them; under it a coverage table fills to different levels per tab. */
const ROWS = 6, COLS = 12, LV = [0, 0.22, 0.45, 0.78];
const levels = INS_TABS.map((_, t) => Array.from({ length: ROWS * COLS }, (_, k) => {
    const r = Math.floor(k / COLS), c = k % COLS, n = (Math.sin((r * 12.9898 + c * 78.233 + t * 37.719) * 4.1) * 43758.5453) % 1, nz = Math.abs(n);
    const v = 0.45 * nz + 0.55 * (0.5 + 0.5 * Math.sin(c * (0.55 + t * 0.21) + r * (0.9 + t * 0.35) + t * 2.1));
    return v < 0.22 ? 0 : v < 0.46 ? 1 : v < 0.7 ? 2 : 3;
}));
function insights() {
    const win = mkWin(1);
    win.el.classList.add("ab-ins");
    const tabs = h("div", "ab-tabs"), tl = INS_TABS.map((t) => { const e = h("span", "ab-tab", t); tabs.append(e); return e; }), ind = h("i", "ab-ind");
    tabs.append(ind);
    const cov = h("div", "ab-cov"), leg = h("span", "ab-leg");
    LV.slice(1).forEach((o) => { const i = h("i"); i.style.opacity = String(o); leg.append(i); });
    cov.append(h("span", "ab-lb", INS_COVERAGE), leg);
    const tbl = h("div", "ab-tbl"), fills = [];
    INS_GROUPS.forEach((g) => {
        const gp = h("div", "ab-gp"), gc = h("div", "ab-gc");
        gp.append(h("span", "ab-lb", g), gc);
        for (let k = 0; k < 2 * COLS; k++) {
            const c = h("i", "ab-cell"), f = h("b");
            f.style.transitionDelay = (k % COLS) * 26 + "ms";
            c.append(f);
            gc.append(c);
            fills.push(f);
        }
        tbl.append(gp);
    });
    const band = h("i", "ab-band");
    tbl.append(band);
    win.body.append(tabs, cov, tbl);
    let ph = -2, pos = -1;
    return { id: "insights", win, dur: 5, set(u) {
            const q = seg(u, 0.04, 0.96) * 5, p = u <= 0 ? -1 : Math.min(4, Math.floor(q)), f = u >= 1 ? 1 : ease(seg(q - p, 0, 0.3));
            const x = p <= 0 ? 0 : p - 1 + f; // eased slide from the previous tab
            if (x !== pos) {
                pos = x;
                ind.style.transform = `translateX(${(x * 100).toFixed(1)}%)`;
                ind.style.opacity = u > 0 ? "1" : "0";
            }
            if (p === ph)
                return;
            ph = p;
            tl.forEach((t, i) => on(t, "on", i === p));
            ind.style.opacity = p < 0 ? "0" : "1";
            fills.forEach((fl, k) => { fl.style.opacity = p < 0 ? "0" : String(LV[levels[p][k]]); });
        } };
}
/** 3. A year's catalogue opens level by level: Courses, then Units, then Subjects, and ends Published. */
function publishing() {
    const win = mkWin(2);
    win.el.classList.add("ab-pub");
    const hd = h("div", "ab-hd"), sts = h("div", "ab-sts"), pw = h("span", "ab-pub-w"), chip = h("span", "ab-chip");
    pw.append(bar(100, true), h("span", "ab-pub-t", PUBLISHED));
    chip.append(h("i", "ab-live"), pw);
    sts.append(chip);
    const hb = bar(26, true);
    hb.style.flex = "none";
    hd.append(hb, sts);
    const heads = h("div", "ab-cols");
    PUB_HEADS.forEach((t) => heads.append(h("span", "ab-lb", t)));
    const tr = h("div", "ab-tr"), cs = [], us = [], ss = [];
    for (let c = 0; c < 4; c++) {
        const bd = h("div", "ab-bd"), co = h("div", "ab-nd c"), un = h("div", "ab-us"), su = h("div", "ab-ss");
        co.append(h("i", "sq"), bar(70 - c * 6));
        cs.push(co);
        for (let n = 0; n < 2; n++) {
            const u = h("div", "ab-nd u");
            u.append(h("i", "sq"), bar(62 - ((c + n) % 3) * 9));
            un.append(u);
            us.push(u);
            const sr = h("div", "ab-sr");
            for (let k = 0; k < 3; k++) {
                const pl = h("i", "ab-pl ab-amb");
                pl.style.setProperty("--d", ((c * 6 + n * 3 + k) * 0.29).toFixed(2) + "s");
                pl.append(h("i"));
                sr.append(pl);
                ss.push(pl);
            }
            su.append(sr);
        }
        bd.append(co, un, su);
        tr.append(bd);
    }
    win.body.append(hd, heads, tr);
    return { id: "publishing", win, dur: 4.5, set(u) {
            cs.forEach((e, i) => on(e, "on", u > 0.05 + i * 0.055));
            us.forEach((e, i) => on(e, "on", u > 0.3 + i * 0.035));
            ss.forEach((e, i) => on(e, "on", u > 0.6 + i * 0.012));
            on(sts, "on", u >= 0.92);
        } };
}
/** 4. One student's plan gains skeleton items one by one in two groups, each ticking in. */
function plans() {
    const win = mkWin(3);
    win.el.classList.add("ab-plan");
    const who = h("div", "ab-who"), nm = h("div", "ab-nm"), live = h("i", "ab-live");
    const nb = bar(34, true), nr = h("div", "ab-nr");
    nb.style.height = "12px";
    nr.append(nb, live);
    nm.append(nr, bar(20));
    who.append(h("i", "ab-av"), nm);
    const grs = h("div", "ab-grs"), rows = [[], []], gs = [];
    [0, 1].forEach((g) => {
        const gr = h("div", "ab-gr"), rs = h("div", "ab-rs");
        gr.append(bar(36, true), rs);
        gs.push(gr);
        for (let i = 0; i < 5; i++) {
            const r = h("div", "ab-rw ab-amb"), ls = h("div", "ab-ls");
            r.style.setProperty("--d", ((g * 5 + i) * 0.41).toFixed(2) + "s");
            ls.append(bar(78 - ((i * 2 + g * 3) % 4) * 11, true), bar(46 + ((i + g) % 3) * 12));
            r.append(h("i", "ab-bx"), ls);
            rs.append(r);
            rows[g].push(r);
        }
        grs.append(gr);
    });
    win.body.append(who, grs);
    return { id: "plans", win, dur: 4.5, set(u) {
            [0, 1].forEach((g) => {
                const a = 0.08 + g * 0.46;
                on(gs[g], "on", u > a);
                rows[g].forEach((r, i) => { const t = a + 0.03 + i * 0.075; on(r, "on", u > t); on(r, "ok", u > t + 0.05); });
            });
        } };
}
export const buildDemos = () => [cda(), insights(), publishing(), plans()];
/** One-time bake of a product's finished layout onto a slab face (the wide shot shows four different products). Panel `i` of 4 sits at x offset i * w in the atlas; rad/bar in canvas px. */
export function drawFace(g, i, w, hh, rad, barH) {
    const ox = i * w, A = (a) => `rgba(223,229,232,${a})`, m = 18, top = barH + m;
    const rr = (x, y, ww, hg, c, q = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(ox + x, y, ww, hg, q); g.fill(); };
    const ln = (x, y, ww, a = 0.3, hg = 6) => rr(x, y, ww, hg, A(a), hg / 2);
    g.save();
    g.beginPath();
    g.roundRect(ox, 0, w, hh, rad);
    g.clip();
    g.fillStyle = "#171a20";
    g.fillRect(ox, 0, w, hh);
    g.fillStyle = "#222630";
    g.fillRect(ox, 0, w, barH);
    ln(16, barH / 2 - 4, w * 0.3, 0.55, 8);
    rr(w - 16 - w * 0.12, barH / 2 - 9, w * 0.12, 18, A(0.14), 9);
    const bw = w - 2 * m, bh = hh - top - m;
    if (i === 0) {
        rr(m, top, bw, 40, "#0f1115", 7);
        ln(m + 12, top + 10, bw * 0.7, 0.4, 7);
        ln(m + 12, top + 24, bw * 0.4, 0.4, 7);
        const cy = top + 54, cw = (bw - 36) / 4, ch = hh - m - cy, nc = [3, 4, 3, 4];
        for (let c = 0; c < 4; c++) {
            const x = m + c * (cw + 12);
            rr(x, cy, cw, ch, "#0f1115", 8);
            ln(x + 10, cy + 10, cw * 0.4, 0.5, 6);
            const n = nc[c], cg = 8, chh = (ch - 34 - cg * (n - 1)) / n;
            for (let k = 0; k < n; k++) {
                const y = cy + 28 + k * (chh + cg);
                rr(x + 8, y, cw - 16, chh, "#242934", 5);
                ln(x + 16, y + chh / 2 - 8, (cw - 32) * 0.55, 0.4, 5);
                ln(x + 16, y + chh / 2 + 3, (cw - 32) * 0.8, 0.22, 5);
            }
        }
    }
    else if (i === 1) {
        const tw = bw / 5;
        for (let t = 0; t < 5; t++)
            ln(m + t * tw + tw * 0.2, top + 8, tw * 0.6, t === 4 ? 0.8 : 0.35, 7);
        rr(m + 4 * tw, top + 28, tw, 3, "#e5232c", 1.5);
        ln(m, top + 40, bw * 0.12, 0.5, 6);
        const gy = top + 58, gh = hh - m - gy, rw = (bw - 90) / 12, rh = (gh - 5 * 6) / 6;
        for (let r = 0; r < 6; r++) {
            if (r % 2 === 0)
                ln(m, gy + r * (rh + 6) + rh, 60, 0.4, 6);
            for (let c = 0; c < 12; c++) {
                const v = 0.45 * Math.abs((Math.sin(r * 12.9 + c * 78.2 + 4 * 37.7) * 43758.5) % 1) + 0.55 * (0.5 + 0.5 * Math.sin(c * 1.39 + r * 2.15 + 8.4)), L = v < 0.22 ? 0 : v < 0.46 ? 0.22 : v < 0.7 ? 0.45 : 0.78;
                rr(90 + m + c * rw, gy + r * (rh + 6), rw - 4, rh, L ? A(L) : "#0f1115", 3);
            }
        }
    }
    else if (i === 2) {
        rr(m, top, bw * 0.26, 14, A(0.2), 7);
        rr(m + bw - 82, top - 4, 82, 22, "#0f1115", 11);
        rr(m + bw - 74, top + 4, 8, 8, "#e5232c", 4);
        ln(m + bw - 60, top + 5, 46, 0.45, 6);
        const ty = top + 32, th = hh - m - ty, bg = (th - 3 * 8) / 4, c1 = bw * 0.28, c2 = bw * 0.34, c3 = bw - c1 - c2 - 40;
        for (let c = 0; c < 4; c++) {
            const y = ty + c * (bg + 8);
            rr(m, y + bg * 0.24, c1, bg * 0.52, "#2a2f3a", 6);
            ln(m + 22, y + bg * 0.5 - 3, c1 * 0.5, 0.4, 6);
            for (let u = 0; u < 2; u++) {
                const uy = y + u * (bg / 2 + 2), uh = bg / 2 - 2;
                rr(m + c1 + 20, uy, c2, uh, "#242934", 5);
                ln(m + c1 + 34, uy + uh / 2 - 3, c2 * 0.5, 0.3, 6);
                for (let k = 0; k < 3; k++)
                    rr(m + c1 + c2 + 40 + k * (c3 / 3), uy, c3 / 3 - 6, uh, "#242934", 5);
            }
        }
    }
    else {
        rr(m, top, 52, 52, "#2a2f3a", 12);
        ln(m + 68, top + 8, bw * 0.3, 0.45, 11);
        ln(m + 68, top + 30, bw * 0.18, 0.25, 6);
        rr(m + 68 + bw * 0.3 + 12, top + 10, 8, 8, "#e5232c", 4);
        const gy = top + 66, gh = hh - m - gy, gw = (bw - 14) / 2, rh = (gh - 30 - 4 * 7) / 5;
        for (let c = 0; c < 2; c++) {
            const x = m + c * (gw + 14);
            rr(x, gy, gw, gh, "#0f1115", 8);
            ln(x + 12, gy + 10, gw * 0.35, 0.5, 8);
            for (let k = 0; k < 5; k++) {
                const y = gy + 30 + k * (rh + 7);
                rr(x + 10, y, gw - 20, rh, "#242934", 5);
                rr(x + 18, y + rh / 2 - 7, 14, 14, A(0.4), 4);
                ln(x + 44, y + rh / 2 - 8, (gw - 80) * (0.6 + 0.1 * ((k + c) % 3)), 0.4, 6);
                ln(x + 44, y + rh / 2 + 3, (gw - 80) * 0.4, 0.22, 5);
            }
        }
    }
    g.restore();
}
