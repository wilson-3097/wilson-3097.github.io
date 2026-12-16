// work, "The Builds" (v5): inside the PC everything is software. The camera flies a straight corridor through a dark data stream;
// each build is a crisp HTML window running a small demo, placed from a 3D anchor (win.ts) so windows really approach, arrive at scale 1 and pass by.
// Scroll p drives the camera only. Each demo plays on its own clock when its stop arrives. Text comes only from shared/content.ts and ../../copy.ts.
import { factsFor, sentenceFor } from "../../copy.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { OPTIONS, PANELS, PROJECTS } from "../../../shared/content.js";
import { clamp01, createSlab, h, mergeSlabs, placeWin, smooth, unplaceWin } from "../../win.js";
import { buildDemos } from "./demos.js";
// stops: intro, then Clickwright, Harness, KaamKosh, assistant, Toddle. HOLD = half-width of the window where nothing moves.
export const stops = [0.04, 0.18, 0.32, 0.46, 0.6, 0.74];
export const span = 7;
export const rest = stops[1];
const HOLD = 0.03, FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180), R = 4, SP = 5, D1 = 1.1;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const ZS = stops.map((_, i) => -SP * i), DOORZ = ZS[5] - 7, ZEND = DOORZ + D1;
/** Camera along the corridor: z, plus `arc` (0 at every stop, up to 1 mid-way) that swings the camera sideways and yaws it so slab edges show in transit. */
const cam = (p) => {
    const leg = (i, a, b, z0, z1, amp) => { const k = clamp01((p - a) / (b - a)); return { z: lerp(z0, z1, ease(k)), arc: amp * Math.sin(Math.PI * k) }; };
    for (let i = 0; i < 5; i++) {
        if (p <= stops[i] + HOLD)
            return { z: ZS[i], arc: 0 };
        if (p <= stops[i + 1] - HOLD)
            return leg(i, stops[i] + HOLD, stops[i + 1] - HOLD, ZS[i], ZS[i + 1], 1);
    }
    return p <= stops[5] + HOLD ? { z: ZS[5], arc: 0 } : leg(5, stops[5] + HOLD, 1, ZS[5], ZEND, 1.6);
};
const FLOOR = -2.6, CEIL = 3.4;
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, reduced = ctx.reducedMotion;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.blackN);
    scene.fog = new THREE.Fog(P.blackN, 8, 30);
    // ---------- 3D: a lit corridor: mirror floor, grid and distant ribs fading into fog, the data stream weaving past hanging slabs and into the door ----------
    scene.fog = new THREE.Fog(P.blackN, 7, 34);
    scene.add(new THREE.HemisphereLight(0xdfe5e8, 0x111217, 0.35));
    const key = new THREE.DirectionalLight(0xdfe5e8, 0.9);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const floor = kit.mirrorFloor(ctx.tier, { w: 34, d: 70, y: FLOOR, strength: 0.6 });
    floor.position.z = (6 + DOORZ - 4) / 2;
    scene.add(floor);
    const path = Array.from({ length: 14 }, (_, k) => {
        const t = k / 13, e = smooth(0.8, 1, t);
        return [lerp(1.7 * Math.sin(k * 0.62), 0, e), lerp(-1.0 + 0.7 * Math.sin(k * 0.47 + 1), 0, e), lerp(4, DOORZ + 0.3, t)];
    });
    const grain = kit.grain({ count: 90000, unit: 3, viewDist: 6, period: 18, path });
    scene.add(grain.object);
    const lv = [], seg2 = (a, b) => { lv.push(...a, ...b); };
    const ZA = 8, ZB = DOORZ - 6;
    for (let x = -16; x <= 16; x += 2)
        seg2([x, FLOOR + 0.004, ZA], [x, FLOOR + 0.004, ZB]);
    for (let z = ZA; z >= ZB; z -= 2)
        seg2([-16, FLOOR + 0.004, z], [16, FLOOR + 0.004, z]);
    for (let z = ZA - 1; z >= ZB; z -= 5) {
        const c = [[-9, FLOOR, z], [-9, 4.4, z], [9, 4.4, z], [9, FLOOR, z]];
        for (let k = 0; k < 4; k++)
            seg2(c[k], c[(k + 1) % 4]);
    } // distant ribs
    for (const [x, y] of [[-9, FLOOR], [-9, 4.4], [9, 4.4], [9, FLOOR], [0, CEIL]])
        seg2([x, y, ZA], [x, y, ZB]); // long rails (the CEIL one carries the slabs)
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lv, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2e333b }));
    lines.layers.set(1);
    scene.add(lines);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    door.position.set(0, 0, DOORZ);
    door.renderOrder = 5;
    scene.add(door);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x6a727a }), beams = new THREE.Mesh(new THREE.BufferGeometry(), beamMat);
    beams.position.z = DOORZ;
    beams.layers.set(1);
    scene.add(beams);
    const slabs = [];
    // ---------- overlay: heading, six text blocks (one column), five windows ----------
    const overlay = document.createElement("div");
    const col = h("div", "wk5-col"), layer = h("div", "wk5-layer");
    const work = OPTIONS[1].places.find((p) => p.id === "work"), sys2 = OPTIONS[2].places.find((p) => p.id === "system");
    const block = (kicker, title, sentence, chips, link) => {
        const b = h("article", "wk5-t");
        b.append(h("p", "w-k", kicker), h("h3", "w-h", title), h("p", "w-p", sentence));
        if (chips.length) {
            const ul = h("ul", "w-facts");
            chips.forEach((c) => ul.append(h("li", "", c)));
            b.append(ul);
        }
        if (link) {
            const a = h("a", "", link.label);
            a.href = link.href;
            a.rel = "noopener";
            b.append(a);
        }
        return b;
    };
    const intro = h("article", "wk5-t");
    intro.append(h("h2", "w-h", work.h ?? ""), h("p", "w-p", String(work.extra?.chip ?? "")));
    const pj = (id) => PROJECTS.find((x) => x.id === id), pn = (id) => PANELS.find((x) => x.id === id);
    const cw = pn("clickwright"), hr = pn("harness"), kk = pn("kaamkosh"), as = pj("assistant"), td = pj("toddle");
    const blocks = [
        intro,
        block(cw.kicker, cw.title, sentenceFor(cw.id, cw.sentence), [String(sys2.extra?.chip ?? ""), ...cw.chips], cw.link),
        block(hr.kicker, hr.title, sentenceFor(hr.id, hr.sentence), hr.chips, hr.link),
        block(kk.kicker, kk.title, sentenceFor(kk.id, kk.sentence), [...factsFor(kk.id), ...kk.chips]),
        block(as.kicker, as.title, as.description.split(". ")[1], [...as.features]),
        block(td.kicker, td.title, OPTIONS[1].places.find((p) => p.id === "system").text ?? "", [...td.features].slice(1)),
    ];
    col.append(...blocks);
    const demos = buildDemos();
    demos.forEach((d, i) => { d.win.el.style.zIndex = String(9 - i); layer.append(d.win.el); }); // nearer windows on top
    overlay.append(col, layer);
    // ---------- demo clocks ----------
    const st = demos.map(() => ({ near: false, run: false, ct: 0, u: 0 }));
    const apply = (i, u, ct) => { demos[i].set(u, ct); demos[i].win.el.classList.toggle("fin", u >= 1); st[i].u = u; };
    const start = (i) => { const s = st[i]; s.ct = 0; s.run = true; apply(i, 0, 0); };
    demos.forEach((d, i) => { apply(i, 0, 0); d.win.replay.addEventListener("click", () => { if (reduced)
        apply(i, 1, 0);
    else
        start(i); }); });
    // ---------- layout (cached; recomputed on resize) ----------
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.05, 80);
    const anchors = demos.map(() => new THREE.Vector3());
    const layout = () => {
        const vw = innerWidth, vh = innerHeight, stacked = vw <= 900 || vw / vh < 1.1, pxU = vh / (2 * R * TAN), m = Math.max(48, Math.min(48, 0.034 * vw));
        let cw_, ch, cx, cy;
        if (stacked) {
            cw_ = vw - 16;
            ch = Math.max(Math.min(vh * 0.5, cw_ * 1.1), Math.min(vh * 0.5, 400));
            cx = vw / 2;
            cy = vh - 8 - ch / 2;
        }
        else {
            cw_ = Math.min(Math.max(vw * 0.56, 560), 960, vw - 2 * m - 380);
            ch = Math.min(vh * 0.7, cw_ * 0.55, vh - 120);
            cx = vw - m - cw_ / 2;
            cy = vh / 2 + 24;
        }
        overlay.classList.toggle("wk5-stacked", stacked);
        overlay.style.setProperty("--wk5-wh", ch + "px");
        demos.forEach((d, i) => {
            d.win.el.style.width = cw_ + "px";
            d.win.el.style.height = ch + "px";
            anchors[i].set((cx - vw / 2) / pxU, -(cy - vh / 2) / pxU, ZS[i + 1] - R);
        });
        slabs.forEach((g) => { scene.remove(g); g.traverse((o) => o.geometry?.dispose?.()); });
        slabs.length = 0;
        const gs = demos.map((_, i) => {
            const a = anchors[i], g = createSlab(ctx, { w: cw_ / pxU, h: ch / pxU, radius: 14 / pxU, bar: 48 / pxU, hang: CEIL - a.y - ch / 2 / pxU, floorDrop: a.y - FLOOR });
            g.position.copy(a);
            return g;
        });
        const baked = mergeSlabs(ctx, gs);
        scene.add(baked);
        slabs.push(baked);
        const hH = D1 * TAN, hW = hH * (vw / vh), W = 2 * hW * 1.03, H = 2 * hH * 1.03, t = 0.05;
        door.scale.set(W, H, 1);
        const bg = [[0, H / 2 + t / 2, W + 2 * t, t], [0, -H / 2 - t / 2, W + 2 * t, t], [-W / 2 - t / 2, 0, t, H], [W / 2 + t / 2, 0, t, H]].map(([x, y, w, hh2]) => new THREE.BoxGeometry(w, hh2, 0.06).translate(x, y, 0).toNonIndexed());
        beams.geometry.dispose();
        beams.geometry = mergeGeometries(bg);
    };
    layout();
    addEventListener("resize", layout);
    const camAt = (p) => { const { z, arc } = cam(p); return { x: -1.2 * arc, y: 0.2 * arc, z, lx: 0.9 * arc, arc }; };
    const pose = (p) => {
        const c = camAt(p);
        return { pos: [c.x, c.y, c.z], look: [c.lx, 0, c.z - 10], fov: FOV, focus: Math.max(1, Math.min(R + 2, c.z - DOORZ)), aperture: 10 };
    };
    const dist = (p, i) => (i === 0 && p < stops[0] ? 0 : Math.abs(p - stops[i]));
    return {
        id: "work", scene, overlay, door, parallax: 0,
        pose,
        warmPoses: () => [0, 0.18, 0.46, 0.8, 1].map(pose),
        update(t, p, dt) {
            const still = reduced || dt === 0, m = reduced ? 0 : t;
            const c = camAt(p), q = 1 - smooth(0.04, 0.35, c.arc); // q: the flat window only shows when the camera is square-on; in transit the slab face carries it
            pc.fov = FOV;
            pc.aspect = innerWidth / Math.max(1, innerHeight);
            pc.position.set(c.x, c.y, c.z);
            pc.lookAt(c.lx, 0, c.z - 10);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            grain.setPhase(0);
            grain.update(m);
            grain.object.material.uniforms.uFade.value = 1 - smooth(0.9, 0.995, p);
            // text: fully readable inside each hold, fades only while travelling
            blocks.forEach((b, i) => {
                const o = 1 - smooth(HOLD, HOLD + 0.04, dist(p, i));
                b.style.opacity = o.toFixed(3);
                b.style.visibility = o < 0.01 ? "hidden" : "";
                b.setAttribute("aria-hidden", String(o < 0.5));
            });
            // windows: placed from their anchors; demos on their own clocks
            layer.style.opacity = smooth(0, 0.06, p).toFixed(3);
            layer.style.visibility = p > 0.9 ? "hidden" : "";
            demos.forEach((d, i) => {
                placeWin(d.win.el, anchors[i], pc, { rest: R, fade: q });
                const s = st[i];
                if (still) {
                    if (s.u !== 1)
                        apply(i, 1, 0);
                    return;
                }
                const near = Math.abs(p - stops[i + 1]) <= HOLD + 0.005;
                if (near && !s.near)
                    start(i);
                if (!near && p < stops[i + 1] - 0.07 && (s.run || s.u !== 0)) {
                    s.run = false;
                    apply(i, 0, 0);
                }
                s.near = near;
                if (s.run) {
                    s.ct += dt;
                    const u = clamp01(s.ct / d.dur);
                    apply(i, u, s.ct);
                    if (u >= 1)
                        s.run = false;
                }
            });
        },
        dispose() {
            removeEventListener("resize", layout);
            demos.forEach((d) => unplaceWin(d.win.el));
            slabs.forEach((g) => g.traverse((o) => o.geometry?.dispose?.()));
            beams.geometry.dispose();
            grain.dispose();
        },
    };
}
