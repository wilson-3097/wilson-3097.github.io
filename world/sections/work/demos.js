// The five demos of the work section: each is a software window running a tiny version of what the build does.
// Words come only from shared/content.ts (PANELS, PROJECTS, OPTIONS). Where a demo needs filler it uses skeleton bars. One red element per window.
import { OPTIONS, PANELS, PROJECTS } from "../../../shared/content.js";
import { bars, chart, createWin, graph, grid, h, rows, seg, smooth, typed } from "../../win.js";
const on = (e, c, v) => { e.classList.toggle(c, v); };
const proj = (id) => PROJECTS.find((p) => p.id === id);
const panel = (id) => PANELS.find((p) => p.id === id);
const sysLabels = OPTIONS[2].places.find((p) => p.id === "system").labels; // Product spec, Three agents, Human approval..., Live ClickHouse tables, Cited insights
const plates = OPTIONS[1].places.find((p) => p.id === "system").labels;
function clickwright() {
    const f = proj("clickwright").features, win = createWin({ title: `Clickwright / ${f[0]}`, cls: "w-cw" });
    const spec = bars([92, 78, 86, 60, 80, 44, 88, 70, 52, 76, 58, 84, 66, 48], true);
    const g = graph(100, [{ x: 28, y: 14 }, { x: 72, y: 50 }, { x: 28, y: 86 }], [[0, 1], [1, 2], [2, 0]], 7);
    const hops = [g.packet(0, 1), g.packet(1, 2), g.packet(2, 0)];
    const card = h("div", "cw-appr"), btn = h("span", "w-appr", "Approve"), cb = bars([88, 62, 76, 50, 82, 58, 70]);
    cb.set(1);
    card.append(cb.el, btn);
    const tbl = grid(24, 3);
    const chartP = chart([45, 72, 56, 92, 64]), cites = bars([90, 72, 82, 60]), marks = h("div", "w-marks");
    for (let i = 0; i < 4; i++)
        marks.append(h("i", "w-mark"));
    const ins = h("div", "cw-ins"), cl = h("div", "cw-cites");
    cl.append(marks, cites.el);
    ins.append(chartP.el, cl);
    const sts = [spec.el, g.el, card, tbl.el, ins].map((c, i) => { const s = h("div", "cw-st"); s.append(h("p", "cw-lb", sysLabels[[0, 1, 2, 4, 5][i]]), c); return s; });
    const cons = sts.slice(0, 4).map((st) => { const c = h("i", "cw-con"), b = h("b"); c.append(b); st.append(c); return b; });
    const flow = h("div", "cw-flow");
    flow.append(...sts);
    win.body.append(flow);
    return { id: "clickwright", win, dur: 5.5, set(u) {
            const at = [0, 0.2, 0.44, 0.6, 0.8];
            at.forEach((a, i) => on(sts[i], "on", u > a));
            cons.forEach((b, j) => { const k = seg(u, at[j + 1] - 0.08, at[j + 1]); b.style.transform = `translateX(${(k * 14).toFixed(1)}px)`; b.style.opacity = k > 0 && k < 1 ? "1" : "0"; }); // a pulse crosses each connector as the next stage wakes
            spec.set(seg(u, 0, 0.26));
            g.set(seg(u, 0.2, 0.34));
            const k = seg(u, 0.32, 0.5) * 3, hop = Math.min(2, Math.floor(k));
            hops.forEach((p, i) => p.go(i === hop && k > 0 && k < 3 ? k - hop : 0));
            g.nodes.forEach((n, i) => on(n, "act", u > 0.32 && u < 0.52 && i === (k >= 3 ? -1 : hop)));
            on(btn, "press", u > 0.58 && u < 0.66);
            on(card, "ok", u > 0.62);
            tbl.set(seg(u, 0.6, 0.8));
            chartP.set(seg(u, 0.8, 0.92));
            cites.set(seg(u, 0.88, 1));
        } };
}
function harness() {
    const p = proj("harness"), f = p.features, win = createWin({ title: "skills/review-loop", cls: "w-term" });
    const cmd = h("div", "hr-cmd"), ty = typed("skills/review-loop", true);
    cmd.append(h("span", "hr-ps", "$"), ty.el);
    const head = h("p", "hr-h", f[0]), list = rows([62, 48, 70, 55, 66, 44, 58, 72, 50, 60]);
    const note = h("p", "hr-note", f[1]), find = bars([90, 74, 82]), sum = h("p", "hr-sum");
    sum.append(h("span", "", f[5]), h("span", "", f[7]));
    find.el.classList.add("hr-fnd");
    win.body.append(cmd, head, list.el, note, find.el, sum);
    return { id: "harness", win, dur: 5, set(u) {
            ty.set(seg(u, 0, 0.14));
            on(head, "on", u > 0.16);
            list.set(seg(u, 0.18, 0.6));
            on(note, "on", u > 0.62);
            find.set(seg(u, 0.66, 0.86));
            on(find.el, "on", u > 0.64);
            on(sum, "on", u > 0.88);
        } };
}
const NW = 56;
function kaamkosh() {
    const pn = panel("kaamkosh"), win = createWin({ title: pn.title, cls: "w-kk" });
    const top = h("div", "kk-top"), lv = bars([30, 18]);
    lv.set(1);
    top.append(h("i", "w-rec"), lv.el);
    const wave = h("div", "kk-wave"), bs = Array.from({ length: NW }, () => { const b = h("i", "kk-b"); wave.append(b); return b; });
    const card = h("div", "kk-card"), hd = bars([46]), ln = bars([92, 80, 66]), chips = h("div", "kk-chips");
    for (const w of [24, 30, 18]) {
        const c = h("i", "w-bar w-bar-s");
        c.style.width = w + "%";
        chips.append(c);
    }
    card.append(hd.el, ln.el, chips);
    hd.set(1);
    win.body.append(top, wave, card);
    return { id: "kaamkosh", win, dur: 5, set(u, ct) {
            const amp = seg(u, 0, 0.08) * (1 - smooth(0.55, 0.72, u));
            bs.forEach((b, i) => { const rest = 0.1 + 0.07 * Math.abs(Math.sin(i * 1.7)), live = 0.18 + 0.82 * Math.abs(Math.sin(ct * 7.3 + i * 0.71) * Math.sin(ct * 2.9 + i * 1.37)), env = Math.sin((i / (NW - 1)) * Math.PI) ** 0.6; b.style.transform = `scaleY(${(rest + (live * env - rest) * amp).toFixed(3)})`; });
            on(card, "on", u > 0.6);
            ln.set(seg(u, 0.62, 0.95));
        } };
}
function assistant() {
    const pr = proj("assistant"), win = createWin({ title: pr.title, tag: "Illustrative", cls: "w-as" });
    const ps = PANELS.slice(0, 4);
    const g = graph(60, [{ x: 15, y: 9, label: ps[0].title }, { x: 15, y: 51, label: ps[1].title }, { x: 85, y: 9, label: ps[2].title }, { x: 85, y: 51, label: ps[3].title }, { x: 50, y: 30, label: "One AI assistant", cls: "w-node-hub" }], [[0, 4], [1, 4], [2, 4], [3, 4]], 2.4);
    const out = g.packet(0, 4), back = g.packet(4, 3);
    win.body.append(g.el);
    return { id: "assistant", win, dur: 5, set(u) {
            g.nodes.forEach((n, i) => on(n, "on", u > (i === 4 ? 0 : 0.03 + i * 0.03)));
            [0, 1, 2, 3].forEach((i) => g.drawEdge(i, seg(u, 0.1 + i * 0.03, 0.3 + i * 0.03)));
            out.go(seg(u, 0.36, 0.56));
            back.go(seg(u, 0.58, 0.8));
            on(g.nodes[0], "act", u > 0.34 && u < 0.58);
            on(g.nodes[4], "act", u > 0.56 && u < 0.8);
            on(g.nodes[3], "act", u > 0.78);
        } };
}
function toddle() {
    const pr = proj("toddle"), win = createWin({ title: pr.title, tag: "Illustrative", cls: "w-td" });
    const gr = grid(12, 4, true), wrap = h("div", "td-g"), sweep = h("i", "td-sweep"), pl = h("ul", "td-plates");
    wrap.append(gr.el, sweep);
    const ps = plates.map((t) => { const li = h("li", "", t); pl.append(li); return li; });
    const body = h("div", "td");
    body.append(wrap, pl);
    win.body.append(body);
    return { id: "toddle", win, dur: 5, set(u) {
            gr.set(seg(u, 0, 0.2));
            ps.forEach((li, i) => on(li, "on", u > i * 0.05));
            const k = seg(u, 0.25, 0.85);
            sweep.style.transform = `translateX(${k * 100}%)`;
            sweep.style.opacity = k > 0 && k < 1 ? "1" : "0";
            gr.cells.forEach((c, i) => on(c, "done", k > 0 && (i % 4 + 0.5) / 4 < k || k >= 1));
            on(ps[4], "act", k > 0 && k < 1);
        } };
}
export const buildDemos = () => [clickwright(), harness(), kaamkosh(), assistant(), toddle()];
