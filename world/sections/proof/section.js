// proof, "The Record" (v6): inside the PC everything is software. Four stops. At each one the number sits in the DOM, large, with its two lines, beside a software window
// that runs one small piece of evidence (win.ts, same pattern as work). The data stream gathers into the same numeral behind/above the slab as a soft echo.
// The camera zig-zags gently between four staggered slabs and ends on a framed door. Text comes only from shared/content.ts.
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ACHIEVEMENTS, OPTIONS } from "../../../shared/content.js";
import { clamp01, createSlab, h, mergeSlabs, placeWin, smooth, unplaceWin } from "../../win.js";
import { buildDemos, CSS } from "./demos.js";
// stops: one per achievement. HOLD = half-width of the window where nothing moves.
export const stops = [0.1, 0.3, 0.5, 0.7];
export const span = 5;
export const rest = stops[0];
const HOLD = 0.04, FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180), R = 4, SP = 5.5, D1 = 1.1, DZ = 5;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const CX = [-0.4, 0.4, -0.4, 0.4]; // camera x at each stop: the zig-zag
const ZS = stops.map((_, i) => -SP * i), DOORZ = ZS[3] - 7, ZEND = DOORZ + D1;
const FLOOR = -2.6, CEIL = 3.4, CAP = 308; // CAP: digit height in textTargets' 440 px canvas font
const cam = (p) => {
    for (let i = 0; i < 3; i++) {
        if (p <= stops[i] + HOLD)
            return { x: CX[i], z: ZS[i], arc: 0 };
        if (p <= stops[i + 1] - HOLD) {
            const k = clamp01((p - stops[i] - HOLD) / (stops[i + 1] - stops[i] - 2 * HOLD)), e = ease(k);
            return { x: lerp(CX[i], CX[i + 1], e), z: lerp(ZS[i], ZS[i + 1], e), arc: Math.sin(Math.PI * k) };
        }
    }
    if (p <= stops[3] + HOLD)
        return { x: CX[3], z: ZS[3], arc: 0 };
    const k = clamp01((p - stops[3] - HOLD) / (1 - stops[3] - HOLD)), e = ease(k);
    return { x: lerp(CX[3], 0, e), z: lerp(ZS[3], ZEND, e), arc: 1.6 * Math.sin(Math.PI * k) };
};
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, reduced = ctx.reducedMotion;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.blackN);
    scene.fog = new THREE.Fog(P.blackN, 7, 34);
    // ---------- 3D: a lit corridor: mirror floor with glow pools, quiet grid and ribs fading into fog, four staggered slabs, a framed door ----------
    scene.add(new THREE.HemisphereLight(0xdfe5e8, 0x111217, 0.35));
    const key = new THREE.DirectionalLight(0xdfe5e8, 0.9);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const floor = kit.mirrorFloor(ctx.tier, { w: 34, d: 70, y: FLOOR, strength: 0.6 });
    floor.position.z = (6 + DOORZ - 4) / 2;
    scene.add(floor);
    const pathFor = (n) => Array.from({ length: 14 }, (_, k) => {
        const t = k / 13, e = smooth(0.8, 1, t);
        return [lerp(1.3 + 1.5 * Math.sin(k * 0.62 + n * 1.3), 0, e), lerp(-1.0 + 0.7 * Math.sin(k * 0.47 + 1 + n), 0, e), lerp(4, DOORZ + 0.3, t)];
    });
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
    }
    for (const [x, y] of [[-9, FLOOR], [-9, 4.4], [9, 4.4], [9, FLOOR], [0, CEIL]])
        seg2([x, y, ZA], [x, y, ZB]);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lv, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2e333b }));
    lines.layers.set(1);
    scene.add(lines);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    door.position.set(0, 0, DOORZ);
    door.renderOrder = 5;
    scene.add(door);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x6a727a, transparent: true, opacity: 0 }), beams = new THREE.Mesh(new THREE.BufferGeometry(), beamMat);
    beams.position.z = DOORZ;
    beams.layers.set(1);
    scene.add(beams);
    const slabs = [];
    // ---------- the numeral echo: one grain system per numeral (targets are baked), placed behind/above its slab in layout() ----------
    const canon = ACHIEVEMENTS.map((a) => kit.textTargets(a.numeral, { width: 2400 / CAP, points: 12000 })); // digit height = 1 unit, centred on the origin
    const N_GR = Math.floor(90000 / 4), grains = [], form = [0, 0, 0, 0], echoW = canon.map((c) => { let m = 0; for (let k = 0; k < c.length; k += 3)
        m = Math.max(m, Math.abs(c[k])); return 2 * m; }); // echoW: width per unit digit height
    let echoOn = true;
    // ---------- overlay: heading, four text blocks (one column), four windows ----------
    const overlay = document.createElement("div");
    const style = document.createElement("style");
    style.textContent = CSS;
    overlay.append(style);
    if (!reduced)
        overlay.classList.add("pf-anim");
    const col = h("div", "pf-col"), layer = h("div", "pf-layer"), head = h("div", "pf-head");
    head.append(h("h2", "w-h", OPTIONS[1].places.find((x) => x.id === "proof").h ?? ""));
    const blocks = ACHIEVEMENTS.map((a) => {
        const b = h("article", "pf-t");
        b.append(h("p", "pf-n", a.numeral), h("h3", "pf-l1", a.line1), h("p", "pf-l2", a.line2));
        col.append(b);
        return b;
    });
    const demos = buildDemos();
    demos.forEach((d, i) => { d.win.el.style.zIndex = String(9 - i); layer.append(d.win.el); });
    overlay.append(head, col, layer);
    // ---------- demo clocks ----------
    const st = demos.map(() => ({ near: false, run: false, ct: 0, u: 0, lt: 0 }));
    const apply = (i, u, ct) => { demos[i].set(u, ct); demos[i].win.el.classList.toggle("fin", u >= 1); st[i].u = u; st[i].lt = 0; };
    const start = (i) => { const s = st[i]; s.ct = 0; s.run = true; apply(i, 0, 0); };
    demos.forEach((d, i) => { apply(i, 0, 0); d.win.replay.addEventListener("click", () => { if (reduced)
        apply(i, 1, 0);
    else
        start(i); }); });
    // ---------- layout (cached; recomputed on resize) ----------
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.05, 80);
    const anchors = demos.map(() => new THREE.Vector3());
    const m2 = document.createElement("canvas").getContext("2d");
    const layout = () => {
        const vw = innerWidth, vh = innerHeight, stacked = vw <= 720 || vw / vh < 1.1, pxU = vh / (2 * R * TAN), pxD = vh / (2 * (R + DZ) * TAN), M = 48;
        let cw_, ch, cx, cy, colW;
        if (stacked) {
            cw_ = vw - 32;
            ch = Math.min(vh * 0.46, cw_ * 1.05);
            cx = vw / 2;
            cy = vh - 16 - ch / 2;
            colW = vw - 32;
        }
        else {
            cw_ = Math.min(Math.max(vw * 0.5, 520), 900);
            ch = Math.min(vh * 0.6, cw_ * 0.62, vh - 190);
            cx = vw - M - cw_ / 2;
            cy = vh * 0.54 + 10;
            colW = Math.max(240, cx - cw_ / 2 - 48 - 40);
        }
        // one numeral size for all four, so "Top 15" fits its column on one line
        m2.font = '700 100px "Bricolage Grotesque", system-ui, sans-serif';
        const ratio = Math.max(...ACHIEVEMENTS.map((a) => m2.measureText(a.numeral).width / 100));
        const ns = Math.floor(Math.min((colW / ratio) * 0.95, stacked ? vh * 0.125 : vh * 0.25));
        overlay.classList.toggle("pf-stacked", stacked);
        overlay.style.setProperty("--pf-wh", ch + "px");
        overlay.style.setProperty("--pf-cw", colW + "px");
        overlay.style.setProperty("--pf-ns", ns + "px");
        demos.forEach((d, i) => {
            d.win.el.style.width = cw_ + "px";
            d.win.el.style.height = ch + "px";
            anchors[i].set(CX[i] + (cx - vw / 2) / pxU, -(cy - vh / 2) / pxU, ZS[i] - R);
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
        // echoes: digit height Hc px at depth R + DZ behind the slab; desktop above the window's top edge (clear of the text column), phone behind the window (no free space above it)
        // the slab hangs from two rods at +-0.3 of its width: the sign is sized to sit between them, so nothing crosses it; too small or no free space above the window (phone): hidden
        const Hc = Math.min(vh * 0.13, (0.5 * cw_) / Math.max(...echoW)), ex = cx, ey = Math.max(Hc / 2 + 24, cy - ch / 2 - Hc * 0.6), s = Hc / pxD;
        echoOn = !stacked && Hc >= 60;
        grains.forEach((g) => { scene.remove(g.object); g.dispose(); });
        grains.length = 0;
        canon.forEach((c, i) => {
            const tg = new Float32Array(c.length);
            for (let k = 0; k < c.length; k += 3) {
                tg[k] = CX[i] + (ex - vw / 2) / pxD + c[k] * s;
                tg[k + 1] = -(ey - vh / 2) / pxD + c[k + 1] * s;
                tg[k + 2] = ZS[i] - R - DZ + c[k + 2];
            }
            const g = kit.grain({ count: N_GR, path: pathFor(i), targets: tg, unit: 2, halo: 0.05, viewDist: 8, period: 18 });
            const mt = g.object.material, was = mt.vertexShader;
            mt.vertexShader = was.replace("mix(0.3, 0.07, f)", "mix(0.3, 0.6, f)");
            if (mt.vertexShader === was)
                console.warn("proof: kit grain shader changed, echo brightness not applied");
            mt.needsUpdate = true; // formed grains: bright, not the dim stream level
            scene.add(g.object);
            grains.push(g);
            g.setPhase(form[i]);
        });
    };
    layout();
    addEventListener("resize", layout);
    const camAt = (p) => { const { x, z, arc } = cam(p); return { x: x - 0.8 * arc, y: 0.2 * arc, z, lx: x + 0.9 * arc, arc }; };
    const pose = (p) => {
        const c = camAt(p);
        return { pos: [c.x, c.y, c.z], look: [c.lx, 0, c.z - 10], fov: FOV, focus: Math.max(1, Math.min(R + 2, c.z - DOORZ)), aperture: 10 };
    };
    const dist = (p, i) => (i === 0 && p < stops[0] ? 0 : Math.abs(p - stops[i]));
    return {
        id: "proof", scene, overlay, door, parallax: 0,
        pose,
        warmPoses: () => [0, 0.2, 0.4, 0.8, 1].map(pose),
        update(t, p, dt) {
            const still = reduced || dt === 0, m = reduced ? 0 : t;
            const c = camAt(p), q = 1 - smooth(0.04, 0.35, c.arc); // the flat window only shows when the camera is square-on; in transit the slab face carries it
            pc.fov = FOV;
            pc.aspect = innerWidth / Math.max(1, innerHeight);
            pc.position.set(c.x, c.y, c.z);
            pc.lookAt(c.lx, 0, c.z - 10);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            // echoes: the stream gathers into the numeral of the stop we are on (about a second), and lets go when the camera leaves
            let act = 0;
            stops.forEach((x, i) => { if (Math.abs(p - x) < Math.abs(p - stops[act]))
                act = i; });
            grains.forEach((g, i) => {
                g.object.visible = (i === act && echoOn) || (c.arc > 0.05 && Math.abs(i - act) <= 1); // at a stop only the live sign; neighbours' ribbons only while travelling
                const near = dist(p, i) <= HOLD + 0.005, goal = near ? 1 : 0;
                form[i] = still ? goal : form[i] + (goal - form[i]) * (1 - Math.exp(-dt * (near ? 2.4 : 4)));
                g.setPhase(form[i]);
                g.update(m);
                g.object.material.uniforms.uFade.value = 1 - smooth(0.9, 0.995, p);
            });
            beamMat.opacity = smooth(0.74, 0.84, p);
            beams.visible = beamMat.opacity > 0.01; // the frame must not sit behind the last text column
            // text: fully readable inside each hold, fades only while travelling
            blocks.forEach((b, i) => {
                const o = 1 - smooth(HOLD, HOLD + 0.04, dist(p, i));
                b.style.opacity = o.toFixed(3);
                b.style.visibility = o < 0.01 ? "hidden" : "";
                b.setAttribute("aria-hidden", String(o < 0.5));
            });
            const ho = 1 - smooth(HOLD, HOLD + 0.04, dist(p, 0));
            head.style.opacity = ho.toFixed(3);
            head.style.visibility = ho < 0.01 ? "hidden" : "";
            // windows: placed from their anchors; demos on their own clocks
            const lo = smooth(0, 0.06, p);
            layer.style.opacity = lo.toFixed(3);
            layer.style.visibility = p > 0.9 ? "hidden" : "";
            col.style.opacity = lo.toFixed(3);
            head.style.opacity = (ho * lo).toFixed(3);
            demos.forEach((d, i) => {
                placeWin(d.win.el, anchors[i], pc, { rest: R, fade: q });
                const s = st[i];
                if (still) {
                    if (s.u !== 1)
                        apply(i, 1, 0);
                    return;
                }
                const near = dist(p, i) <= HOLD + 0.005;
                if (near && !s.near)
                    start(i);
                if (!near && p < stops[i] - 0.07 && (s.run || s.u !== 0)) {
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
                else if (near && s.u >= 1 && d.live) {
                    s.lt += dt;
                    d.live(s.lt);
                }
            });
        },
        dispose() {
            removeEventListener("resize", layout);
            demos.forEach((d) => unplaceWin(d.win.el));
            slabs.forEach((g) => g.traverse((o) => o.geometry?.dispose?.()));
            beams.geometry.dispose();
            grains.forEach((g) => g.dispose());
        },
    };
}
