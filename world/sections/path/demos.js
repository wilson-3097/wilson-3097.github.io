// The road's software windows: one small demo per thing built at each career stage. Skeleton bars everywhere except words lifted from that stage's own TIMELINE text
// (lift() throws if a phrase is not in the stage text, so AUDIT is the text audit) and ILLUS_WORDS. At most one red element per window (the live() helper moves it).
import { TIMELINE } from "../../../shared/content.js";
import { bars, createWin, graph, h, seg, typed } from "../../win.js";
export const AUDIT = [];
const FULL = TIMELINE.map((s) => [s.title, s.place, s.when, ...s.bullets, ...(s.subs ?? []).flatMap((b) => [b.title, b.place, b.when, ...b.bullets])]);
const lift = (stage, win, text) => {
    const from = FULL[stage].find((t) => t.includes(text));
    if (!from)
        throw new Error(`path: "${text}" is not in stage ${stage} text`);
    AUDIT.push({ win, text, from });
    return text;
};
const illus = (win, w) => { AUDIT.push({ win, text: w, from: "ILLUS_WORDS" }); return w; };
const on = (e, c, v) => { e.classList.toggle(c, v); };
/** the one red element of a window: live(el) moves it, live(null) clears it */
const liveOf = () => { let cur = null; return (e) => { if (e === cur)
    return; cur?.classList.remove("pa-hot"); e?.classList.add("pa-hot"); cur = e; }; };
const many = (n, cls, into) => Array.from({ length: n }, () => { const e = h("i", cls); into?.append(e); return e; });
const skel = (w, cls = "w-bar w-bar-s") => { const b = h("i", cls); b.style.width = w + "%"; return b; };
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
// ---------- stage 1: 2020 ----------
function table() {
    const T = (t) => lift(0, "matchmaking", t), lv = liveOf();
    const win = createWin({ title: T("matchmaking"), cls: "pa-w pa-tb" }), felt = h("div", "pa-felt"), tbl = h("div", "pa-table");
    const seats = ["n", "e", "s", "w"].map((k) => { const s = h("div", `pa-seat pa-at-${k}`), d = h("i", "pa-dot"); s.append(d, skel(60)); felt.append(s); return { s, d }; });
    const cards = many(3, "pa-pc", tbl), mv = h("i", "pa-pc pa-mv");
    tbl.append(mv);
    felt.append(tbl);
    const caps = h("div", "pa-caps"), c1 = h("span", "pa-cap", T("matchmaking")), c2 = h("span", "pa-cap", T("move validation")), tick = h("i", "pa-ck");
    c2.append(tick);
    caps.append(c1, c2);
    win.body.append(felt, caps);
    let last = "";
    return { id: "table", stage: 0, win, dur: 4.6, set(u) {
            const t = (i) => 0.05 + 0.13 * i, cur = seats.findIndex((_, i) => u > t(i) && u < t(i) + 0.1), m = ease(seg(u, 0.64, 0.82)), key = `${seats.map((_, i) => +(u > t(i))).join("")}${cur}${cards.map((_, i) => +(u > 0.5 + i * 0.04)).join("")}${m.toFixed(3)}${+(u > 0.84)}`;
            if (key === last)
                return;
            last = key;
            seats.forEach((s, i) => on(s.s, "on", u > t(i)));
            cards.forEach((c, i) => on(c, "on", u > 0.5 + i * 0.04));
            mv.style.setProperty("--m", String(1 - m));
            on(mv, "on", u > 0.62);
            on(c1, "on", u > 0.02);
            on(c2, "on", u > 0.62);
            on(tick, "on", u > 0.84);
            lv(u >= 0.62 ? mv : cur >= 0 ? seats[cur].d : null);
        } };
}
function login() {
    const T = (t) => lift(0, "login and signup", t), lv = liveOf(), win = createWin({ title: T("login and signup"), cls: "pa-w pa-lg" });
    const form = h("div", "pa-form"), fld = [bars([62], true), bars([38], true)];
    fld.forEach((b) => { const f = h("div", "pa-field"); f.append(skel(22), b.el); form.append(f); });
    const btn = h("span", "pa-btn", T("login"));
    const cg = h("span", "pa-cap on"), cd = h("i", "pa-dot");
    cg.append(cd, T("AWS Cognito"));
    form.append(btn, cg);
    lv(cd);
    const pane = h("div", "pa-pane"), cards = many(6, "pa-tile"), tiles = h("div", "pa-tiles");
    cards.forEach((c) => c.append(skel(70), skel(46), skel(58)));
    tiles.append(...cards);
    pane.append(h("span", "pa-cap on", T("classroom feature")), tiles);
    win.body.append(form, pane);
    let last = -1;
    return { id: "login", stage: 0, win, dur: 4.4, set(u) {
            fld[0].set(seg(u, 0.05, 0.3));
            fld[1].set(seg(u, 0.3, 0.5));
            on(btn, "press", u > 0.55 && u < 0.62);
            const k = u > 0.62 ? 1 + Math.floor(seg(u, 0.66, 0.95) * 6 + 1e-6) : 0;
            if (k === last)
                return;
            last = k;
            on(form, "ok", k > 0);
            on(pane, "on", k > 0);
            cards.forEach((c, i) => on(c, "on", i < k - 1));
        } };
}
// ---------- stage 2: 2021 SDE intern ----------
function schedule() {
    const T = (t) => lift(1, "scheduling engine", t), lv = liveOf();
    const win = createWin({ title: T("scheduling engine"), tag: illus("scheduling engine", "Illustrative"), cls: "pa-w pa-sc" });
    const hd = h("div", "pa-colhd");
    many(5, "w-bar w-bar-s", hd);
    const g = h("div", "pa-slots"), cells = Array.from({ length: 20 }, () => { const c = h("div", "w-cell"); g.append(c); return c; });
    const cap = h("span", "pa-cap on"), dot = h("i", "pa-dot");
    cap.append(dot, T("MYP projects backend"));
    win.body.append(hd, g, cap);
    const seq = [2, 8, 13, 5, 8, 18, 10, 15, 0, 11, 16, 7], first = seq.map((c, i) => seq.indexOf(c) === i);
    let last = -9;
    return { id: "schedule", stage: 1, win, dur: 4.8, set(u) {
            const x = seg(u, 0.06, 0.94) * seq.length, t = Math.min(seq.length - 1, Math.floor(x)), f = x - t, hot = u > 0.06 && u < 1 && f <= 0.55, key = u >= 1 ? 1e3 : u <= 0.06 ? -1 : t * 2 + (f > 0.55 ? 1 : 0);
            if (key === last)
                return;
            last = key;
            const done = new Set();
            seq.forEach((c, j) => { if (first[j] && (u >= 1 || j < t || (j === t && f > 0.55)))
                done.add(c); });
            cells.forEach((c, i) => on(c, "on", done.has(i)));
            lv(hot ? cells[seq[t]] : dot);
        } };
}
function issues() {
    const T = (t) => lift(1, "Sentry issues", t), lv = liveOf();
    const win = createWin({ title: T("Sentry issues"), tag: illus("Sentry issues", "Illustrative"), cls: "pa-w pa-is" });
    const top = h("div", "pa-strip"), sd = h("i", "pa-dot");
    top.append(sd, skel(26), skel(12));
    const list = h("div", "pa-iss");
    const rs = [58, 44, 66, 38, 52, 46].map((w) => { const r = h("div", "pa-irow"), d = h("i", "pa-dot"); r.append(d, skel(w, "w-bar w-bar-s pa-main"), skel(14), skel(9)); list.append(r); return { r, d }; });
    win.body.append(top, list);
    let last = -9;
    return { id: "issues", stage: 1, win, dur: 4.6, set(u) {
            const x = seg(u, 0.1, 0.92) * rs.length, cur = u >= 1 || u < 0.1 ? -1 : Math.min(rs.length - 1, Math.floor(x)), key = u >= 1 ? 99 : u < 0.1 ? -1 : Math.floor(x * 2);
            if (key === last)
                return;
            last = key;
            rs.forEach((r, i) => { on(r.r, "done", u >= 1 || i < cur || (i === cur && x - cur > 0.5)); on(r.r, "cur", i === cur); });
            lv(cur >= 0 && x - cur <= 0.5 ? rs[cur].d : sd);
        } };
}
// ---------- stage 3: 2021-24 software engineer ----------
function migrate() {
    const T = (t) => lift(2, "curriculum data", t);
    const win = createWin({ title: T("curriculum data"), tag: illus("curriculum data", "Illustrative"), cls: "pa-w pa-mg" });
    const top = h("div", "pa-strip"), dot = h("i", "pa-dot pa-hot"), trk = h("span", "pa-trk");
    many(14, "pa-tk", trk);
    top.append(dot, h("span", "pa-cap on", T("zero downtime")), trk);
    const head = h("div", "pa-mhd");
    head.append(skel(34), h("i"), h("span", "pa-cap on", T("migrated")));
    const rows = h("div", "pa-mrows"), rs = [92, 70, 84, 62, 78, 88, 66].map((w) => { const r = h("div", "pa-mrow"); r.append(skel(w, "w-bar w-bar-s pa-src"), h("i", "pa-arw"), skel(w, "w-bar pa-dst")); rows.append(r); return r; });
    win.body.append(top, head, rows);
    let last = -9;
    return { id: "migrate", stage: 2, win, dur: 4.6, set(u) {
            const x = seg(u, 0.1, 0.92) * rs.length, k = u >= 1 ? rs.length : Math.floor(x), key = u >= 1 ? 99 : u < 0.1 ? -1 : Math.floor(x * 2);
            if (key === last)
                return;
            last = key;
            rs.forEach((r, i) => { on(r, "done", i < k || (i === k && x - k > 0.5)); on(r, "cur", i === k && u < 1 && u >= 0.1); });
        } };
}
function revamp() {
    const T = (t) => lift(2, "platform revamps", t), lv = liveOf();
    const win = createWin({ title: T("platform revamps"), tag: illus("platform revamps", "Illustrative"), cls: "pa-w pa-rv" });
    const L = h("div", "pa-half"), scr = h("div", "pa-scr"), lines = [70, 92, 56, 80].map((w) => { const l = skel(w, "w-bar w-bar-s pa-ln"); scr.append(l); return l; });
    scr.prepend(skel(34));
    scr.append(skel(24, "w-bar pa-sb"));
    const vd = h("div", "pa-vd"), dots = many(12, "pa-dot", vd);
    L.append(h("span", "pa-cap on", T("translation infrastructure for 10+ languages")), scr, vd);
    const R = h("div", "pa-half"), ps = h("div", "pa-pipe"), steps = [48, 62, 40, 56].map((w) => { const s = h("div", "pa-step"), d = h("i", "pa-dot"); s.append(d, skel(w)); ps.append(s); return { s, d }; });
    const al = h("div", "pa-alert"), ad = h("i", "pa-dot");
    al.append(ad, h("div", "pa-alt"));
    al.lastElementChild.append(skel(70), skel(44));
    const sl = h("span", "pa-cap", T("Slack alerts"));
    al.append(sl);
    R.append(h("span", "pa-cap on", T("GitHub Actions")), ps, al);
    win.body.append(L, R);
    const W = [[70, 92, 56, 80], [84, 60, 88, 46], [52, 90, 74, 64], [90, 72, 48, 86], [62, 80, 94, 54], [76, 50, 82, 90], [58, 88, 66, 74], [94, 64, 78, 42], [68, 84, 52, 92], [80, 56, 90, 70], [50, 78, 60, 88], [86, 66, 72, 58]];
    let last = "";
    return { id: "revamp", stage: 2, win, dur: 5.2, set(u) {
            const v = u >= 0.5 ? 11 : Math.min(11, Math.floor(seg(u, 0.04, 0.5) * 12)), s = u < 0.5 ? -1 : Math.min(4, Math.floor(seg(u, 0.5, 0.86) * 5)), key = `${v}|${s}|${+(u > 0.9)}`;
            if (key === last)
                return;
            last = key;
            lines.forEach((l, i) => { l.style.transform = `scaleX(${(W[v][i] / 100).toFixed(2)})`; });
            dots.forEach((d, i) => on(d, "on", i <= v && u > 0.04));
            steps.forEach((st, i) => { on(st.s, "done", s > i || (u >= 1)); on(st.s, "cur", s === i); });
            on(al, "on", u > 0.9);
            lv(u > 0.9 ? ad : s >= 0 ? steps[Math.min(3, s)].d : u > 0.04 ? dots[v] : null);
        } };
}
// ---------- stage 4: 2024-26 senior ----------
function assistant() {
    const T = (t) => lift(3, "Curriculum Design Assistant", t);
    const win = createWin({ title: T("Curriculum Design Assistant"), tag: illus("Curriculum Design Assistant", "Illustrative"), cls: "pa-w pa-cd" });
    const ask = h("div", "pa-ask"), ty = typed(illus("Curriculum Design Assistant", "Unit idea"), true);
    ask.append(ty.el);
    const wk = ["Week 1", "Week 2", "Week 3", "Week 4"].map((w) => { illus("Curriculum Design Assistant", w); const c = h("div", "pa-week"); c.append(h("span", "pa-cap on", w), ...[0, 1, 2].map(() => h("i", "pa-wcard"))); return c; });
    const cols = h("div", "pa-weeks");
    cols.append(...wk);
    const foot = h("div", "pa-strip"), rdy = h("span", "pa-chip", illus("Curriculum Design Assistant", "Plan ready")), tk = h("i", "pa-ck on");
    rdy.prepend(tk);
    foot.append(h("span", "pa-cap on", T("multi-week plans in minutes")), rdy);
    win.body.append(ask, cols, foot);
    let last = "";
    return { id: "assistant", stage: 3, win, dur: 4.2, set(u) {
            ty.set(seg(u, 0.02, 0.2));
            const n = wk.map((_, i) => Math.floor(seg(u, 0.22 + i * 0.1, 0.5 + i * 0.1) * 3 + 1e-6)), key = n.join("") + +(u > 0.88);
            if (key === last)
                return;
            last = key;
            wk.forEach((c, i) => Array.from(c.children).slice(1).forEach((e, j) => on(e, "on", j < n[i])));
            on(rdy, "on", u > 0.88);
        } };
}
function workflow() {
    const T = (t) => lift(3, "Temporal workflow orchestration", t), lv = liveOf();
    const win = createWin({ title: T("Temporal workflow orchestration"), tag: illus("Temporal workflow orchestration", "Illustrative"), cls: "pa-w pa-wf" });
    const P = [[12, 16], [37, 16], [62, 16], [88, 16], [88, 46], [62, 46], [37, 46], [12, 46]];
    const g = graph(62, P.map(([x, y, label]) => ({ x, y, label })), P.slice(1).map((_, i) => [i, i + 1]), 2.4);
    const pk = P.slice(1).map((_, i) => g.packet(i, i + 1));
    win.body.append(g.el);
    const slots = [1, 1, 2, 1, 1, 1, 1], tot = slots.reduce((a, b) => a + b, 0);
    let last = "";
    return { id: "workflow", stage: 3, win, dur: 5.2, set(u) {
            g.set(seg(u, 0, 0.2));
            const x = seg(u, 0.2, 0.95) * tot;
            let a = 0, cur = -1, k = 0;
            slots.forEach((w, i) => { if (x >= a && x < a + w) {
                cur = i;
                k = (x - a) / w;
            } a += w; });
            const run = (i) => (i < cur || u >= 1 ? 1 : i === cur ? (i === 2 ? (k < 0.4 ? (k / 0.4) * 0.7 : k < 0.6 ? 0.7 * (1 - (k - 0.4) / 0.2) : (k - 0.6) / 0.4) : k) : 0);
            pk.forEach((p, i) => p.go(i === cur ? run(i) : 0));
            const key = `${cur}|${+(u >= 1)}|${u > 0.15}`;
            if (key === last)
                return;
            last = key;
            g.nodes.forEach((n, i) => on(n, "act", u > 0.15 && (u >= 1 || i <= cur + 1)));
            lv(u >= 1 ? g.nodes[7] : cur >= 0 ? g.nodes[cur] : null);
        } };
}
// ---------- stage 5: 2026-present lead ----------
function hub() {
    const T = (t) => lift(4, "one AI assistant", t), lv = liveOf();
    const win = createWin({ title: T("one AI assistant"), tag: illus("one AI assistant", "Illustrative"), cls: "pa-w pa-hb" });
    const nodes = [...[14, 38, 62, 86].map((x) => ({ x, y: 20 })), { x: 50, y: 49, label: T("one AI assistant"), cls: "pa-hubn" }, ...Array.from({ length: 12 }, (_, i) => ({ x: 10 + 16 * (i % 6), y: i < 6 ? 78 : 92 }))];
    const edges = [[0, 4], [1, 4], [2, 4], [3, 4], ...Array.from({ length: 12 }, (_, i) => [4, 5 + i])];
    const g = graph(100, nodes, edges, 2.2), toHub = [0, 1, 2, 3].map((i) => g.packet(i, 4)), MOD = [0, 4, 7, 11], toMod = MOD.map((m) => g.packet(4, 5 + m));
    const hd = h("i", "pa-dot");
    g.nodes[4].prepend(hd);
    lv(hd);
    g.el.append(h("span", "pa-cap on pa-c1", T("4 products")), h("span", "pa-cap on pa-c2", T("12 modules")));
    win.body.append(g.el);
    let last = "";
    return { id: "hub", stage: 4, win, dur: 5.2, set(u) {
            edges.forEach((_, i) => g.drawEdge(i, i < 4 ? seg(u, 0.14 + i * 0.02, 0.3 + i * 0.02) : seg(u, 0.32 + (i - 4) * 0.012, 0.5 + (i - 4) * 0.012)));
            toHub.forEach((p, i) => p.go(seg(u, 0.5 + i * 0.04, 0.6 + i * 0.04)));
            toMod.forEach((p, i) => p.go(seg(u, 0.68 + i * 0.05, 0.78 + i * 0.05)));
            const key = nodes.map((_, i) => +(u > (i < 4 ? 0.03 + i * 0.03 : i === 4 ? 0.1 : 0.2 + (i - 5) * 0.02))).join("") + MOD.map((_, i) => +(u > 0.78 + i * 0.05)).join("");
            if (key === last)
                return;
            last = key;
            g.nodes.forEach((n, i) => on(n, "on", u > (i < 4 ? 0.03 + i * 0.03 : i === 4 ? 0.1 : 0.2 + (i - 5) * 0.02)));
            MOD.forEach((m, i) => on(g.nodes[5 + m], "act", u > 0.78 + i * 0.05));
        } };
}
export const buildDemos = () => { AUDIT.length = 0; return [table(), login(), schedule(), issues(), migrate(), revamp(), assistant(), workflow(), hub()]; };
