// The seven build objects, shared by `work` (assembled, under glass) and `system` (taken apart).
// Each factory returns the assembled object plus its separable layers, listed top to bottom (one per exploded-view callout).
// Layer groups sit at y0 (their bottom face); content spans local y 0..h. No part spans a gap between layers, so layers can float apart.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const COL = { hi: 0xdfe5e8, a: 0xb4bbbf, b: 0x8b9298, c: 0x5d6369, d: 0x30343b, k: 0x1b1d22 };
export const BUILD_IDS = ["cda", "insights", "publishing", "plans", "clickwright", "harness", "kaamkosh"];
const PI2 = Math.PI * 2;
// ---------- geometry helpers ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Matrix4(), _c = new THREE.Color();
export class Lay {
    s = [];
    r = [];
    c = [];
    frame = 0;
    put(g0, o = {}) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        _e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
        _q.setFromEuler(_e);
        _m.compose(_v.set(o.x ?? 0, o.y ?? 0, o.z ?? 0), _q, _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
        if (this.frame) {
            _f.makeRotationY(this.frame);
            _m.premultiply(_f);
        }
        g.applyMatrix4(_m);
        _c.set(o.col ?? COL.b);
        if (_c.r > 0.2)
            _c.multiplyScalar(1.2);
        const n = g.attributes.position.count, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            a[i * 3] = _c.r;
            a[i * 3 + 1] = _c.g;
            a[i * 3 + 2] = _c.b;
        }
        g.setAttribute("color", new THREE.BufferAttribute(a, 3));
        (o.k === "r" ? this.r : o.k === "c" ? this.c : this.s).push(g);
        return g;
    }
    box(w, h, d, o = {}) { if ((o.r ?? 1) < 0.0015) {
        this.put(new THREE.BoxGeometry(w, h, d), o);
        return;
    } this.put(new RoundedBoxGeometry(w, h, d, (o.r ?? 1) < 0.006 || Math.min(w, h, d) < 0.03 ? 1 : 2, o.r ?? Math.min(0.02, Math.min(w, h, d) * 0.3)), o); }
    puck(r, h, o = {}) {
        const ch = Math.min(o.ch ?? 0.008, r * 0.4, h * 0.4), P = THREE.Vector2;
        this.put(new THREE.LatheGeometry([new P(0, -h / 2), new P(r - ch, -h / 2), new P(r, -h / 2 + ch), new P(r, h / 2 - ch), new P(r - ch, h / 2), new P(0, h / 2)], o.r ? 10 : r > 0.2 ? 36 : 24), o);
    }
    ring(ri, ro, h, o = {}) {
        const ch = Math.min(o.ch ?? 0.006, (ro - ri) * 0.4, h * 0.4), P = THREE.Vector2;
        this.put(new THREE.LatheGeometry([new P(ri + ch, -h / 2), new P(ro - ch, -h / 2), new P(ro, -h / 2 + ch), new P(ro, h / 2 - ch), new P(ro - ch, h / 2), new P(ri + ch, h / 2), new P(ri, h / 2 - ch), new P(ri, -h / 2 + ch), new P(ri + ch, -h / 2)], 36), o);
    }
    sph(r, o = {}) { this.put(new THREE.SphereGeometry(r, r < 0.03 ? 12 : 18, r < 0.03 ? 8 : 12), o); }
    rod(r, len, o = {}) { this.put(new THREE.CylinderGeometry(r, r, len, 8), o); }
    /** rod between two points */
    link(a, b, r, o = {}) {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
        const g = new THREE.CylinderGeometry(r, r, len, 8);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
        g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
        this.put(g, { ...o, x: (o.x ?? 0) + (a[0] + b[0]) / 2, y: (o.y ?? 0) + (a[1] + b[1]) / 2, z: (o.z ?? 0) + (a[2] + b[2]) / 2 });
    }
    /** glowing bead: red body plus a thin hot core */
    bead(r, x, y, z) { this.sph(r, { k: "r", x, y, z }); this.sph(r * 0.42, { k: "c", x, y, z }); }
    screw(x, y, z) { this.puck(0.011, 0.008, { x, y: y + 0.004, z, col: COL.d, ch: 0.002, r: 1 }); this.box(0.014, 0.002, 0.003, { x, y: y + 0.0085, z, col: COL.k, r: 0.0005 }); }
    screws4(w, d, y, inset = 0.035) { for (const sx of [-1, 1])
        for (const sz of [-1, 1])
            this.screw(sx * (w / 2 - inset), y, sz * (d / 2 - inset)); }
    hair(len, x, y, z, ry = 0, wid = 0.0035) { this.box(len, 0.002, wid, { x, y, z, ry, col: COL.d, r: 0.0005 }); }
    vents(n, w, x, y, z, step = 0.018) { for (let i = 0; i < n; i++)
        this.box(w, 0.006, 0.006, { x, y: y + i * step, z, col: COL.k, r: 0.001 }); }
    slab(w, h, d, o = {}) { this.box(w, h, d, { y: h / 2, ...o }); }
    /** the copper trace: a red path with pads, plus a hot core */
    trace(topY) {
        this.box(0.56, 0.004, 0.014, { k: "r", x: 0, y: topY + 0.002, z: 0, r: 0.001 });
        this.box(0.5, 0.0025, 0.006, { k: "c", x: 0, y: topY + 0.0045, z: 0, r: 0.0005 });
        for (const sx of [-1, 1]) {
            this.puck(0.028, 0.006, { k: "r", x: sx * 0.3, y: topY + 0.003, z: 0, ch: 0.001 });
            this.puck(0.012, 0.004, { k: "c", x: sx * 0.3, y: topY + 0.006, z: 0, ch: 0.001 });
        }
        this.box(0.07, 0.004, 0.01, { k: "r", x: -0.31, y: topY + 0.002, z: 0.045, ry: 0.5, r: 0.001 });
        this.box(0.07, 0.004, 0.01, { k: "r", x: 0.31, y: topY + 0.002, z: -0.045, ry: -0.5, r: 0.001 });
    }
    /** layer base in a given shape: slab, disc, hex, tray (lipped), frame (open), rail (long, narrow). Top face at h. */
    base(kind, w, d, h, o = {}) {
        const ch = Math.min(0.01, h * 0.3);
        if (kind === "slab") {
            this.slab(w, h, d, o);
            this.screws4(w, d, h, 0.035);
        }
        else if (kind === "rail") {
            this.slab(w, h, d * 0.4, o);
            this.box(w * 0.9, 0.006, 0.006, { ...o, y: h + 0.003, z: d * 0.14, col: COL.d, r: 0.001 });
            for (const sx of [-1, 1])
                this.puck(0.03, h * 1.5, { x: sx * w * 0.42, y: h * 0.75, ch: 0.006, ...o });
        }
        else if (kind === "disc") {
            this.puck(w / 2, h, { y: h / 2, ch: 0.012, ...o });
            this.ring(w / 2 - 0.05, w / 2 - 0.044, 0.004, { y: h + 0.002, ch: 0.001, col: COL.d });
            for (let i = 0; i < 6; i++) {
                const a = i * PI2 / 6 + 0.3;
                this.screw(Math.cos(a) * (w / 2 - 0.03), h, Math.sin(a) * (w / 2 - 0.03));
            }
        }
        else if (kind === "hex") {
            this.put(new THREE.CylinderGeometry(w / 2, w / 2, h, 6), { y: h / 2, ry: Math.PI / 6, col: COL.b, ...o });
            this.put(new THREE.CylinderGeometry(w / 2 - 0.02, w / 2 - 0.02, 0.006, 6), { y: h + 0.003, ry: Math.PI / 6, col: COL.a, ...o });
            for (let i = 0; i < 6; i++) {
                const a = i * PI2 / 6;
                this.screw(Math.cos(a) * (w / 2 - 0.045), h + 0.006, Math.sin(a) * (w / 2 - 0.045));
            }
        }
        else if (kind === "tray") {
            this.slab(w, h * 0.6, d, o);
            const t = 0.025;
            for (const s of [-1, 1]) {
                this.box(w, h, t, { ...o, y: h / 2, z: s * (d / 2 - t / 2), r: 0.006 });
                this.box(t, h, d - 2 * t, { ...o, y: h / 2, x: s * (w / 2 - t / 2), r: 0.006 });
            }
        }
        else {
            const t = 0.05;
            for (const s of [-1, 1]) {
                this.box(w, h, t, { ...o, y: h / 2, z: s * (d / 2 - t / 2), r: 0.008 });
                this.box(t, h, d - 2 * t, { ...o, y: h / 2, x: s * (w / 2 - t / 2), r: 0.008 });
                this.box(0.07, h * 1.3, 0.07, { ...o, y: h * 0.65, x: s * (w / 2 - 0.035), z: s * (d / 2 - 0.035), r: 0.01, col: COL.a });
            }
        }
    }
    merged(list) { return list.length ? mergeGeometries(list, false) : null; }
}
const matCache = new WeakMap();
function getMats(ctx) {
    let m = matCache.get(ctx.kit);
    if (!m) {
        m = { steel: ctx.kit.metal({ vertexColors: true, color: 0xffffff, metalness: 0.9, roughness: 0.9, envMapIntensity: 1.6 }), red: ctx.kit.emissiveRed(2.4), core: ctx.kit.hotCore() };
        matCache.set(ctx.kit, m);
    }
    return m;
}
/** InstancedMesh of tall rounded bars on a ring or a row; `h(i,t)` is the height. Returns the mesh and its updater. */
export function bars(mats, n, w, d, place, h, y = 0, col = COL.a) {
    const geo = new RoundedBoxGeometry(w, 1, d, 1, Math.min(w, d) * 0.3), nn = geo.attributes.position.count, a = new Float32Array(nn * 3);
    _c.set(col);
    for (let i = 0; i < nn; i++) {
        a[i * 3] = _c.r;
        a[i * 3 + 1] = _c.g;
        a[i * 3 + 2] = _c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
    const mesh = new THREE.InstancedMesh(geo, mats.steel, n);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    const step = (t) => {
        for (let i = 0; i < n; i++) {
            const [x, z, ang] = place(i), hh = Math.max(0.004, h(i, t));
            _q.setFromEuler(_e.set(0, ang, 0));
            _m.compose(_v.set(x, y + hh / 2, z), _q, _s.set(1, hh, 1));
            mesh.setMatrixAt(i, _m);
        }
        mesh.instanceMatrix.needsUpdate = true;
    };
    step(0);
    return { mesh, step };
}
const GAP = 0.016;
function assemble(ctx, id, parts, traceY, own) {
    const mats = getMats(ctx), n = parts.length, object = new THREE.Group(), layers = [], anims = [];
    object.name = id;
    let y = 0;
    const ys = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
        ys[i] = y;
        y += parts[i].h + GAP;
    }
    for (let i = 0; i < n; i++) {
        const p = parts[i], L = new Lay(), g = new THREE.Group();
        g.position.y = ys[i];
        const redMat = mats.red.clone(), a = p.fill(L, g, { ...mats, red: redMat });
        if (a)
            anims.push(a);
        const sm = L.merged(L.s);
        if (sm) {
            const m = new THREE.Mesh(sm, mats.steel);
            m.castShadow = true;
            m.receiveShadow = true;
            g.add(m);
        }
        const rm = L.merged(L.r);
        if (rm)
            g.add(new THREE.Mesh(rm, redMat));
        const cm = L.merged(L.c), coreMat = mats.core.clone();
        if (cm)
            g.add(new THREE.Mesh(cm, coreMat));
        object.add(g);
        layers.push({ g, y0: ys[i], h: p.h, r: p.r, spin: p.spin, redMat, coreMat });
    }
    const build = {
        id, object, layers, height: y - GAP, traceY, live: 1,
        tick(t) {
            // the pulse travels top to bottom once per grain period (7 s); only the layer it is in lights up, the rest keep a thin seam
            const pos = ((t / 7) % 1) * n;
            layers.forEach((l, i) => { if (l.redMat) {
                const d = Math.max(0, 1 - Math.abs(i + 0.5 - pos) * 2.2);
                l.redMat.emissiveIntensity = 0.1 + build.live * 1.7 * d * d;
                l.coreMat.emissiveIntensity = 0.25 + build.live * 2.2 * d * d;
            } });
            anims.forEach((a) => a(t));
            own?.(t);
        },
    };
    return build;
}
// ---------- 1. Curriculum Design Assistant: a staircase chain of six machined blocks, a red pulse running down it ----------
export function cda(ctx) {
    const blk = (L, i, kind = "slab", w = 0.62, h = 0.1, d = 0.36) => {
        L.frame = (i - 2.5) * 0.4;
        L.base(kind, w, d, h);
        L.box(w * 0.7, 0.012, 0.008, { k: "r", y: h * 0.62, z: d / 2 + 0.002, r: 0.002 });
        L.vents(3, w * 0.22, -w * 0.3, h * 0.2, d / 2 + 0.001, 0.02);
        L.hair(w * 0.6, 0.02, h + 0.001, -d * 0.28);
    };
    const parts = [
        // Unit idea: an index card standing on a plinth, a bead above it
        { h: 0.15, r: 0.32, spin: 7, fill: (L) => { blk(L, 0, "slab", 0.5, 0.06, 0.34); L.box(0.4, 0.09, 0.012, { y: 0.1, z: -0.1, col: COL.a }); for (let i = 0; i < 3; i++)
                L.hair(0.3 - i * 0.07, 0, 0.12 - i * 0.02, -0.092, 0, 0.004); L.bead(0.03, -0.18, 0.13, 0.05); L.hair(0.2, 0.1, 0.061, 0.07); } },
        // Planner: a round hub with three arms handing work out
        { h: 0.14, r: 0.32, spin: -6, fill: (L) => { blk(L, 1, "disc", 0.6, 0.07); L.puck(0.065, 0.045, { y: 0.092 }); L.ring(0.1, 0.112, 0.012, { y: 0.082, ch: 0.002, col: COL.hi }); for (const a of [-0.9, 0, 0.9]) {
                L.box(0.2, 0.014, 0.022, { x: Math.sin(a) * 0.15, y: 0.09, z: Math.cos(a) * 0.15, ry: a });
                L.puck(0.022, 0.02, { x: Math.sin(a) * 0.26, y: 0.088, z: Math.cos(a) * 0.26, ch: 0.004, col: COL.a });
            } } },
        // Drafting agents: a long rail carrying three agents on stalks, a satellite circling
        { h: 0.14, r: 0.34, spin: 8, fill: (L, g, M) => {
                blk(L, 2, "rail", 0.7, 0.05, 0.4);
                for (const x of [-0.2, 0, 0.2]) {
                    L.rod(0.008, 0.06, { x, y: 0.08 });
                    L.sph(0.034, { x, y: 0.125, col: COL.a });
                    L.ring(0.04, 0.046, 0.005, { x, y: 0.125, rx: Math.PI / 2, ch: 0.001, col: COL.hi });
                }
                const sat = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 12, 10), M.red, 3);
                sat.frustumCulled = false;
                g.add(sat);
                return (t) => { for (let i = 0; i < 3; i++) {
                    const a = t * 0.9 + i * (PI2 / 3);
                    _m.makeTranslation(Math.cos(a) * 0.43, 0.07 + Math.sin(a * 2) * 0.05, Math.sin(a) * 0.3);
                    sat.setMatrixAt(i, _m);
                } sat.instanceMatrix.needsUpdate = true; };
            } },
        // Week 1 to Week 4: a lipped tray holding four steps
        { h: 0.14, r: 0.32, spin: -7, fill: (L) => { blk(L, 3, "tray", 0.7, 0.07, 0.4); for (let i = 0; i < 4; i++) {
                const hh = 0.02 + i * 0.012;
                L.box(0.1, hh, 0.22, { x: -0.22 + i * 0.147, y: 0.03 + hh / 2, col: COL.a });
                L.hair(0.07, -0.22 + i * 0.147, 0.031 + hh, 0.0, 0, 0.004);
            } } },
        // Check: a hex bezel with a lens ring and a tick
        { h: 0.14, r: 0.32, spin: 6, fill: (L) => { blk(L, 4, "hex", 0.6, 0.07); L.ring(0.1, 0.13, 0.03, { y: 0.1, ch: 0.006 }); L.ring(0.133, 0.14, 0.012, { y: 0.1, ch: 0.002, col: COL.hi }); L.box(0.05, 0.012, 0.014, { y: 0.108, x: -0.03, z: 0.01, ry: -0.8, col: COL.hi }); L.box(0.1, 0.012, 0.014, { y: 0.108, x: 0.02, z: -0.01, ry: 0.7, col: COL.hi }); } },
        { h: 0.075, r: 0.4, spin: 0, fill: (L) => { L.frame = 0.4; L.slab(0.82, 0.075, 0.52, { r: 0.022 }); L.screws4(0.82, 0.52, 0.075, 0.04); L.trace(0.075); L.hair(0.7, 0, 0.0755, 0.19); L.hair(0.7, 0, 0.0755, -0.19); L.vents(4, 0.12, 0.3, 0.015, 0.261, 0.012); } },
    ];
    return assemble(ctx, "cda", parts, 0.075);
}
// ---------- 2. Curriculum Insights: a chart sculpture, bars that rise and re-sort under a floating line ----------
export function insights(ctx) {
    const parts = [
        { h: 0.07, r: 0.42, spin: 6, fill: (L) => { L.slab(0.84, 0.03, 0.84, { r: 0.012 }); L.screws4(0.84, 0.84, 0.03, 0.04); const r = ctx.kit.rng(11); for (let i = 0; i < 7; i++)
                for (let j = 0; j < 7; j++) {
                    const hot = r() > 0.9;
                    L.puck(0.016, 0.026, { x: (i - 3) * 0.095, y: 0.04, z: (j - 3) * 0.095, ch: 0.003, k: hot ? "r" : "s", col: COL.a, r: 1 });
                } } },
        { h: 0.3, r: 0.42, spin: -7, fill: (L, g, M) => {
                L.base("tray", 0.84, 0.5, 0.05);
                L.hair(0.7, 0, 0.031, 0.17);
                const order = [3, 0, 5, 2, 6, 1, 4], b = bars(M, 7, 0.07, 0.1, (i) => [(i - 3) * 0.105, 0, 0], (i, t) => 0.06 + 0.18 * (0.5 + 0.5 * Math.sin(t * 0.6 + order[i] * 0.9)), 0.03, COL.a);
                g.add(b.mesh);
                return b.step;
            } },
        { h: 0.24, r: 0.42, spin: 7, fill: (L) => {
                L.base("frame", 0.84, 0.4, 0.03);
                const pts = [];
                for (let i = 0; i < 9; i++)
                    pts.push([-0.36 + i * 0.09, 0.09 + 0.1 * Math.sin(i * 0.7) + i * 0.011, 0]);
                for (let i = 0; i < 8; i++)
                    L.link(pts[i], pts[i + 1], 0.008, { col: COL.hi });
                for (let i = 0; i < 9; i++) {
                    L.sph(0.014, { x: pts[i][0], y: pts[i][1], col: COL.hi });
                    if (i % 2 === 0)
                        L.link([pts[i][0], 0.03, 0], [pts[i][0], pts[i][1], 0], 0.003, { col: COL.c });
                }
                L.bead(0.022, pts[8][0], pts[8][1], 0);
            } },
        { h: 0.2, r: 0.4, spin: -6, fill: (L) => { L.base("disc", 0.78, 0.78, 0.03); L.rod(0.006, 0.12, { y: 0.085 }); L.ring(0.08, 0.1, 0.014, { rx: Math.PI / 2, y: 0.12, ch: 0.003 }); L.ring(0.1, 0.108, 0.006, { rx: Math.PI / 2, y: 0.12, ch: 0.001, col: COL.hi }); L.bead(0.03, 0, 0.12, 0); L.hair(0.3, 0, 0.026, 0.12); } },
        { h: 0.1, r: 0.46, spin: 0, fill: (L) => {
                L.slab(0.94, 0.1, 0.64, { r: 0.025 });
                L.screws4(0.94, 0.64, 0.1, 0.04);
                for (let i = 0; i < 3; i++)
                    L.box(0.24, 0.006, 0.16, { x: -0.3 + i * 0.3, y: 0.102, z: -0.14, col: COL.k, r: 0.002 });
                L.vents(5, 0.2, 0.28, 0.02, 0.321, 0.014);
                L.trace(0.1);
            } },
    ];
    return assemble(ctx, "insights", parts, 0.1);
}
// ---------- 3. Curriculum Publishing: a stack of plates that fans out and collates around one axis ----------
export function publishing(ctx) {
    const plate = (L, th, w = 0.66) => { L.slab(w, th, 0.86, { x: 0, r: 0.016 }); L.screws4(w, 0.86, th, 0.04); L.box(0.012, 0.004, 0.7, { x: -w / 2 + 0.07, y: th + 0.001, col: COL.d, r: 0.001 }); };
    const lines = (L, y, n, accent = -1) => { for (let i = 0; i < n; i++) {
        const w = 0.34 - (i % 3) * 0.06;
        if (i === accent)
            L.box(w, 0.003, 0.014, { k: "r", x: -0.08 + (0.34 - w) / 2 * 0, y: y + 0.0015, z: -0.3 + i * 0.075, r: 0.001 });
        else
            L.hair(w, -0.08, y + 0.001, -0.3 + i * 0.075, 0, 0.012);
    } };
    const parts = [
        { h: 0.06, r: 0.43, spin: 8, fill: (L) => { plate(L, 0.045); lines(L, 0.045, 8); L.box(0.016, 0.02, 0.2, { x: 0.22, y: 0.07, z: 0.18, ry: 0.35, col: COL.a }); } },
        { h: 0.06, r: 0.43, spin: -7, fill: (L) => { plate(L, 0.045, 0.7); lines(L, 0.045, 8); L.ring(0.06, 0.075, 0.014, { x: 0.2, y: 0.052, z: 0.12, ch: 0.003 }); L.box(0.07, 0.014, 0.012, { x: 0.256, y: 0.052, z: 0.165, ry: 0.78, col: COL.a }); } },
        { h: 0.06, r: 0.43, spin: 8, fill: (L) => { plate(L, 0.045); lines(L, 0.045, 8, 3); L.puck(0.07, 0.012, { x: 0.18, y: 0.051, z: 0.16, ch: 0.002 }); L.box(0.03, 0.004, 0.012, { k: "r", x: 0.165, y: 0.059, z: 0.17, ry: 0.78, r: 0.001 }); L.box(0.06, 0.004, 0.012, { k: "r", x: 0.2, y: 0.059, z: 0.15, ry: -0.78, r: 0.001 }); } },
        { h: 0.1, r: 0.46, spin: 0, fill: (L) => { L.slab(0.74, 0.09, 0.94, { r: 0.022 }); L.screws4(0.74, 0.94, 0.09, 0.04); L.ring(0.08, 0.12, 0.012, { x: 0.18, y: 0.096, z: -0.28, ch: 0.002 }); L.vents(4, 0.2, -0.18, 0.02, 0.471, 0.016); L.trace(0.09); } },
    ];
    let layersRef = [];
    const b = assemble(ctx, "publishing", parts, 0.09, (t) => { const fan = 0.5 + 0.5 * Math.sin(t * 0.5), arr = layersRef; for (let i = 0; i < 3; i++)
        arr[i].g.rotation.y = fan * (3 - i) * 0.16 * (i % 2 ? 1 : 1); });
    layersRef = b.layers;
    return b;
}
// ---------- 4. Student Plans: a branching tree of rods, one tier per layer ----------
export function plans(ctx) {
    const trunk = (L, h, r = 0.02) => L.rod(r, h, { y: h / 2, col: COL.a });
    const node = (L, x, y, z, red = false) => { if (red)
        L.bead(0.03, x, y, z);
    else
        L.sph(0.026, { x, y, z, col: COL.hi }); };
    const parts = [
        { h: 0.17, r: 0.3, spin: 8, fill: (L) => { trunk(L, 0.1); L.puck(0.05, 0.02, { y: 0.1, col: COL.b }); L.ring(0.09, 0.105, 0.01, { y: 0.1, ch: 0.002, col: COL.hi }); L.bead(0.035, 0, 0.145, 0); L.link([0, 0.1, 0], [0.12, 0.12, 0.05], 0.007, { col: COL.c }); node(L, 0.12, 0.12, 0.05); } },
        { h: 0.2, r: 0.3, spin: -7, fill: (L) => { trunk(L, 0.14); for (const [ri, ro] of [[0.04, 0.06], [0.1, 0.12], [0.16, 0.18]])
                L.ring(ri, ro, 0.012, { y: 0.15, ch: 0.002, col: ro > 0.15 ? COL.b : COL.a }); L.puck(0.025, 0.014, { y: 0.157, k: "r", ch: 0.002 }); } },
        { h: 0.26, r: 0.38, spin: 7, fill: (L) => { trunk(L, 0.12); for (const a of [-1, 0, 1]) {
                const x = a * 0.26, z = a === 0 ? -0.1 : 0.04;
                L.link([0, 0.12, 0], [x * 0.55, 0.18, z * 0.5], 0.013, { col: COL.a });
                L.link([x * 0.55, 0.18, z * 0.5], [x, 0.235, z], 0.009, { col: COL.a });
                node(L, x, 0.24, z, a === 0);
            } L.puck(0.035, 0.03, { y: 0.12, col: COL.b }); } },
        { h: 0.24, r: 0.4, spin: -6, fill: (L) => { trunk(L, 0.1); for (const a of [-2, -1, 1, 2]) {
                const x = a * 0.17;
                L.link([0, 0.1, 0], [x * 0.6, 0.14, 0.02 * a], 0.01, { col: COL.a });
                L.link([x * 0.6, 0.14, 0.02 * a], [x, 0.17, 0.03 * a], 0.007, { col: COL.a });
                L.box(0.06, 0.05, 0.06, { x, y: 0.205, z: 0.03 * a, col: COL.b });
                L.box(0.035, 0.003, 0.01, { k: "r", x: x - 0.004, y: 0.232, z: 0.03 * a, ry: 0.78, r: 0.001 });
                L.box(0.016, 0.003, 0.01, { k: "r", x: x - 0.02, y: 0.232, z: 0.03 * a + 0.01, ry: -0.78, r: 0.001 });
            } } },
        { h: 0.14, r: 0.44, spin: 0, fill: (L) => { L.puck(0.44, 0.07, { y: 0.035, ch: 0.014 }); L.puck(0.4, 0.008, { y: 0.074, col: COL.c, ch: 0.002 }); L.screws4(0.7, 0.7, 0.07, 0.04); L.rod(0.045, 0.07, { y: 0.1, col: COL.b }); for (const a of [0, 1, 2, 3, 4])
                L.box(0.12, 0.012, 0.03, { x: Math.cos(a * 1.257 + 0.3) * 0.09, y: 0.074, z: Math.sin(a * 1.257 + 0.3) * 0.09, ry: -(a * 1.257 + 0.3), col: COL.a }); L.trace(0.07); } },
    ];
    return assemble(ctx, "plans", parts, 0.07);
}
// ---------- 5. Clickwright: three agent spheres feed lines of light into a cylinder of stacked discs ----------
export function clickwright(ctx) {
    const parts = [
        { h: 0.06, r: 0.3, spin: 7, fill: (L) => { L.slab(0.5, 0.025, 0.36, { r: 0.01 }); L.screws4(0.5, 0.36, 0.025, 0.03); for (let i = 0; i < 4; i++)
                L.hair(0.34 - (i % 2) * 0.08, -0.04, 0.0265, -0.1 + i * 0.065, 0, 0.012); L.box(0.12, 0.012, 0.012, { k: "r", x: 0.1, y: 0.032, z: -0.1, r: 0.002 }); L.rod(0.004, 0.02, { x: -0.2, y: 0.035, col: COL.hi }); } },
        { h: 0.14, r: 0.34, spin: -8, fill: (L) => { L.puck(0.34, 0.03, { y: 0.015, ch: 0.008 }); for (let i = 0; i < 3; i++) {
                const a = i * (PI2 / 3) + 0.5, x = Math.cos(a) * 0.22, z = Math.sin(a) * 0.22;
                L.rod(0.008, 0.05, { x, y: 0.055, z, col: COL.c });
                L.sph(0.052, { x, y: 0.12, z, col: COL.hi });
                L.ring(0.056, 0.064, 0.006, { x, y: 0.12, z, rx: Math.PI / 2, ch: 0.001, k: "r" });
                L.box(0.2, 0.004, 0.01, { k: "r", x: x * 0.5, y: 0.032, z: z * 0.5, ry: -a, r: 0.001 });
            } L.puck(0.03, 0.01, { y: 0.034, k: "c", ch: 0.001 }); } },
        { h: 0.2, r: 0.34, spin: 7, fill: (L) => { L.slab(0.5, 0.03, 0.34, { r: 0.012 }); for (const s of [-1, 1])
                L.box(0.045, 0.17, 0.05, { x: s * 0.2, y: 0.1, col: COL.b }); L.box(0.45, 0.04, 0.05, { y: 0.185, col: COL.b }); L.box(0.3, 0.014, 0.014, { k: "r", y: 0.1, z: 0.0, r: 0.003 }); L.box(0.2, 0.004, 0.004, { k: "c", y: 0.1 }); L.screws4(0.5, 0.34, 0.03, 0.03); } },
        { h: 0.2, r: 0.26, spin: -8, fill: (L) => { for (let i = 0; i < 7; i++) {
                L.puck(0.26, 0.018, { y: 0.01 + i * 0.028, ch: 0.004, col: i % 2 ? COL.b : COL.a });
            } L.puck(0.018, 0.21, { y: 0.1, k: "r", r: 1, ch: 0.003 }); } },
        { h: 0.26, r: 0.32, spin: 6, fill: (L) => { for (let i = 0; i < 5; i++)
                L.puck(0.32, 0.04, { y: 0.025 + i * 0.05, ch: 0.01, col: i % 2 ? COL.c : COL.b }); L.ring(0.325, 0.33, 0.02, { y: 0.15, ch: 0.002, k: "r" }); for (let i = 0; i < 5; i++)
                L.box(0.12, 0.006, 0.004, { x: 0.0, y: 0.025 + i * 0.05, z: 0.32, col: COL.k, r: 0.001 }); } },
        { h: 0.12, r: 0.32, spin: -6, fill: (L) => { L.puck(0.3, 0.025, { y: 0.0125, ch: 0.006 }); for (const [x, z, a] of [[-0.12, 0.02, 0.3], [0.02, -0.06, -0.15], [0.15, 0.04, 0.2]]) {
                L.box(0.11, 0.1, 0.014, { x, y: 0.075, z, ry: a });
                L.hair(0.07, x, 0.09, z + 0.0075, a, 0.004);
            } L.bead(0.02, 0.0, 0.03, 0.2); } },
        { h: 0.06, r: 0.44, spin: 0, fill: (L) => { L.puck(0.44, 0.06, { y: 0.03, ch: 0.012 }); L.ring(0.36, 0.365, 0.004, { y: 0.061, ch: 0.001, col: COL.d }); L.ring(0.2, 0.205, 0.004, { y: 0.061, ch: 0.001, col: COL.d }); L.screws4(0.7, 0.7, 0.06, 0.04); L.trace(0.06); } },
    ];
    return assemble(ctx, "clickwright", parts, 0.06);
}
// ---------- 6. Claude Agentic Harness: ten slim pillars in a ring around a core, a light running the loop ----------
export function harness(ctx) {
    const ringLayer = (L, h, pillar = true) => {
        L.ring(0.26, 0.43, 0.032, { y: 0.016, ch: 0.008 });
        L.puck(0.075, h - 0.01, { y: (h - 0.01) / 2 + 0.005, ch: 0.006 });
        L.ring(0.076, 0.08, 0.012, { y: h * 0.55, ch: 0.002, k: "r" });
        for (let i = 0; i < 10; i++) {
            const a = i * (PI2 / 10), x = Math.cos(a) * 0.35, z = Math.sin(a) * 0.35;
            if (pillar)
                L.box(0.034, h - 0.032, 0.034, { x, y: 0.032 + (h - 0.032) / 2, z, ry: -a, col: COL.a, r: 0.006 });
            L.screw(Math.cos(a) * 0.4, 0.032, Math.sin(a) * 0.4);
        }
    };
    let runner = null;
    const parts = [
        // One command: a console block with a prompt bar
        { h: 0.15, r: 0.43, spin: 6, fill: (L, g, M) => {
                ringLayer(L, 0.15);
                L.puck(0.43, 0.02, { y: 0.15 - 0.01, ch: 0.006, col: COL.b });
                L.box(0.2, 0.06, 0.12, { y: 0.06, col: COL.a });
                L.box(0.14, 0.004, 0.07, { y: 0.092, z: 0.0, col: COL.k, r: 0.001 });
                L.box(0.012, 0.004, 0.024, { k: "r", x: -0.05, y: 0.095, r: 0.001 });
                runner = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), M.red);
                g.add(runner);
                return (t) => { const a = -t * 1.4; runner.position.set(Math.cos(a) * 0.35, 0.09, Math.sin(a) * 0.35); };
            } },
        // Scan and size: a scanning dish on a post
        { h: 0.14, r: 0.43, spin: -7, fill: (L) => { ringLayer(L, 0.14); for (let i = 0; i < 10; i++) {
                const a = i * (PI2 / 10);
                L.box(0.012, 0.02, 0.06, { x: Math.cos(a) * 0.46, y: 0.06, z: Math.sin(a) * 0.46, ry: -a, col: COL.b, r: 0.003 });
            } L.rod(0.01, 0.07, { y: 0.06, col: COL.b }); L.put(new THREE.SphereGeometry(0.1, 20, 8, 0, PI2, 0, 0.9), { y: 0.075, rx: Math.PI, col: COL.hi }); } },
        // Review: three lens rings stacked, riskiest first
        { h: 0.14, r: 0.43, spin: 6, fill: (L) => { ringLayer(L, 0.14); for (let i = 0; i < 10; i++) {
                const a = i * (PI2 / 10);
                L.ring(0.022, 0.03, 0.01, { x: Math.cos(a) * 0.35, y: 0.1, z: Math.sin(a) * 0.35, ch: 0.002, col: COL.hi });
            } for (const [r, x] of [[0.07, -0.13], [0.055, 0.0], [0.04, 0.11]])
                L.ring(r - 0.012, r, 0.012, { x, y: 0.06, rx: Math.PI / 2, ch: 0.002, col: COL.hi }); } },
        // Verify, then judge: a balance beam
        { h: 0.14, r: 0.43, spin: -6, fill: (L) => { ringLayer(L, 0.14); L.box(0.5, 0.012, 0.02, { y: 0.095, rz: 0.0, col: COL.hi }); L.puck(0.022, 0.05, { y: 0.075, ch: 0.004, col: COL.b }); for (const s of [-1, 1]) {
                L.puck(0.05, 0.008, { x: s * 0.2, y: 0.05, ch: 0.002, col: COL.a });
                for (const z of [-0.03, 0.03])
                    L.hair(0.05, s * 0.2, 0.072, z, 0, 0.003);
            } } },
        // Fix and re-check: a loop of three passes
        { h: 0.14, r: 0.43, spin: 7, fill: (L) => { ringLayer(L, 0.14); for (let i = 0; i < 3; i++)
                L.ring(0.082 + i * 0.001, 0.095, 0.01, { y: 0.045 + i * 0.03, ch: 0.002, col: COL.hi }); L.box(0.03, 0.012, 0.012, { x: 0.09, y: 0.12, ry: 0.5, col: COL.hi }); } },
        // Token governor: a gauge dial with a needle
        { h: 0.14, r: 0.43, spin: -8, fill: (L) => { ringLayer(L, 0.14); L.puck(0.12, 0.012, { x: 0, y: 0.12, z: 0.3, rx: Math.PI / 2 - 0.0, ch: 0.003, col: COL.k }); for (let i = 0; i < 9; i++) {
                const a = -2.3 + i * 0.35;
                L.box(0.004, 0.012, 0.004, { x: Math.sin(a) * 0.1, y: 0.12 + Math.cos(a) * 0.1, z: 0.309, col: COL.hi, r: 0.001 });
            } L.box(0.004, 0.09, 0.004, { k: "r", x: 0.0, y: 0.12, z: 0.311, rz: -0.6, r: 0.001 }); L.ring(0.12, 0.135, 0.014, { x: 0, y: 0.12, z: 0.3, rx: Math.PI / 2, ch: 0.003, col: COL.a }); } },
        // Lessons per repo: a stack of three books at the base
        { h: 0.12, r: 0.46, spin: 0, fill: (L) => { L.puck(0.46, 0.07, { y: 0.035, ch: 0.014 }); L.ring(0.3, 0.305, 0.004, { y: 0.071, ch: 0.001, col: COL.d }); for (let i = 0; i < 3; i++)
                L.box(0.17 - i * 0.015, 0.016, 0.11, { z: -0.2, y: 0.082 + i * 0.017, ry: i * 0.3, col: i % 2 ? COL.b : COL.a }); L.screws4(0.75, 0.75, 0.07, 0.04); L.trace(0.07); } },
    ];
    return assemble(ctx, "harness", parts, 0.07);
}
// ---------- 7. KaamKosh: a ring that ripples like a sound wave ----------
export function kaamkosh(ctx) {
    const ripple = (L, g, M, n, rad, amp, ph, col = COL.a) => {
        L.ring(rad - 0.07, rad + 0.07, 0.03, { y: 0.015, ch: 0.007 });
        const b = bars(M, n, 0.022, 0.05, (i) => { const a = (i / n) * PI2; return [Math.cos(a) * rad, Math.sin(a) * rad, -a]; }, (i, t) => 0.03 + amp * (0.5 + 0.5 * Math.sin(t * 1.3 + i * ph) * Math.sin(t * 0.5 + i * 0.11)), 0.03, col);
        g.add(b.mesh);
        return b.step;
    };
    const parts = [
        { h: 0.2, r: 0.42, spin: 7, fill: (L, g, M) => { L.bead(0.022, 0, 0.04, 0); L.ring(0.1, 0.112, 0.01, { y: 0.015, ch: 0.002, col: COL.hi }); return ripple(L, g, M, 64, 0.35, 0.16, 0.4, COL.a); } },
        { h: 0.17, r: 0.32, spin: -7, fill: (L, g, M) => { L.puck(0.06, 0.03, { y: 0.015, ch: 0.004 }); return ripple(L, g, M, 44, 0.26, 0.13, 0.7, COL.hi); } },
        { h: 0.12, r: 0.42, spin: 6, fill: (L, g, M) => {
                L.ring(0.3, 0.44, 0.04, { y: 0.02, ch: 0.008, col: COL.c });
                for (let i = 0; i < 36; i++) {
                    const a = (i / 36) * PI2;
                    L.box(0.03, 0.05, 0.022, { x: Math.cos(a) * 0.435, y: 0.045, z: Math.sin(a) * 0.435, ry: -a, col: COL.b, r: 0.004 });
                }
                const g2 = new Lay();
                g2.ring(0.1, 0.19, 0.04, { y: 0.02, ch: 0.007 });
                for (let i = 0; i < 18; i++) {
                    const a = (i / 18) * PI2;
                    g2.box(0.03, 0.05, 0.022, { x: Math.cos(a) * 0.195, y: 0.045, z: Math.sin(a) * 0.195, ry: -a, col: COL.a, r: 0.004 });
                }
                g2.bead(0.02, 0, 0.05, 0);
                const mm = g2.merged(g2.s), inner = new THREE.Group();
                inner.add(new THREE.Mesh(mm, matCache.get(ctx.kit).steel));
                const rr = g2.merged(g2.r), cc = g2.merged(g2.c);
                if (rr)
                    inner.add(new THREE.Mesh(rr, M.red));
                if (cc)
                    inner.add(new THREE.Mesh(cc, matCache.get(ctx.kit).core));
                g.add(inner);
                return (t) => { inner.rotation.y = -t * 0.35; };
            } },
        { h: 0.12, r: 0.4, spin: -6, fill: (L, g, M) => {
                L.ring(0.28, 0.4, 0.03, { y: 0.015, ch: 0.007 });
                for (let i = 0; i < 12; i++) {
                    const a = (i / 12) * PI2;
                    L.box(0.05, 0.06, 0.02, { x: Math.cos(a) * 0.34, y: 0.06, z: Math.sin(a) * 0.34, ry: -a, col: COL.b });
                    L.box(0.012, 0.012, 0.012, { k: "r", x: Math.cos(a) * 0.34, y: 0.1, z: Math.sin(a) * 0.34, r: 0.002 });
                }
                const sc = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.06), M.red);
                g.add(sc);
                return (t) => { const a = t * 0.9; sc.position.set(Math.cos(a) * 0.34, 0.065, Math.sin(a) * 0.34); sc.rotation.y = -a; };
            } },
        { h: 0.1, r: 0.4, spin: 6, fill: (L) => { L.puck(0.4, 0.04, { y: 0.02, ch: 0.01 }); for (let i = 1; i <= 7; i++)
                L.ring(i * 0.046 - 0.004, i * 0.046, 0.006, { y: 0.043, ch: 0.001, col: COL.d }); L.sph(0.07, { y: 0.04, sy: 0.5, col: COL.hi }); L.bead(0.016, 0.3, 0.05, 0.2); } },
        { h: 0.08, r: 0.44, spin: 0, fill: (L) => { for (let i = 0; i < 3; i++)
                L.puck(0.4 + 0.02 * (i === 1 ? 0 : 1), 0.028, { y: 0.014 + i * 0.026, ch: 0.006, col: i === 1 ? COL.c : COL.b }); L.puck(0.44, 0.03, { y: 0.015, ch: 0.008, col: COL.b }); L.screws4(0.7, 0.7, 0.08, 0.04); L.trace(0.08); } },
    ];
    return assemble(ctx, "kaamkosh", parts, 0.08);
}
export const FACTORIES = { cda, insights, publishing, plans, clickwright, harness, kaamkosh };
