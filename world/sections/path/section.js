// "The Trace" (v6): a red road runs across a dark circuit board; the camera rides it and rests at six stops. At each career stage the roadside shows the SOFTWARE built then,
// as software windows (win.ts) on physical slabs, each running a small demo (demos.ts). Stage text comes only from shared/content.ts (TIMELINE).
// Each stop's camera looks square-on at its slabs (no pitch, slabs perpendicular to the view axis), so the flat DOM window sits exactly on the slab face at scale 1.
import { TIMELINE } from "../../../shared/content.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { clamp01, createSlab, h, mergeSlabs, placeWin, smooth, unplaceWin } from "../../win.js";
import { buildDemos } from "./demos.js";
// ---- the road: a table of points every DS of arc length, five gentle bends between the stops
const L = 150, DS = 0.5, S0 = -10, NS = Math.round((L + 50 - S0) / DS);
const TURNS = [[24, -0.1], [48, -0.12], [72, -0.1], [96, -0.12], [120, -0.1]];
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const sm = (a, b, x) => ease(clamp01((x - a) / (b - a)));
const head = (s) => TURNS.reduce((a, [c, d]) => a + d * sm(c - 6, c + 6, s), 0);
const RX = new Float32Array(NS + 1), RZ = new Float32Array(NS + 1);
for (let i = 1; i <= NS; i++) {
    const hh = head(S0 + (i - 0.5) * DS);
    RX[i] = RX[i - 1] + Math.sin(hh) * DS;
    RZ[i] = RZ[i - 1] - Math.cos(hh) * DS;
}
function frame(s) {
    const f = (clamp01((s - S0) / (NS * DS))) * NS, i = Math.min(NS - 1, Math.floor(f)), k = f - i, hh = head(s);
    const fx = Math.sin(hh), fz = -Math.cos(hh);
    return { x: lerp(RX[i], RX[i + 1], k), z: lerp(RZ[i], RZ[i + 1], k), fx, fz, rx: -fz, rz: fx };
}
const at = (s, lat = 0) => { const q = frame(s); return [q.x + q.rx * lat, q.z + q.rz * lat]; };
// ---- stops: five stages from TIMELINE, the sixth is the socket at the end of the road. SC = road position of each stop's camera; HOLD = half-width (in p) where nothing moves.
export const span = 8;
export const stops = [0.07, 0.23, 0.39, 0.55, 0.71, 0.9];
export const rest = stops[0];
const SC = [12, 36, 60, 84, 108, L - 11], HOLD = 0.03, FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180), R = 7, CX = 0.5; // CX: the camera rides this far right of the road centre, so the road fans in from the lower left
const sOf = (p) => {
    for (let i = 0; i < 5; i++) {
        if (p <= stops[i] + HOLD)
            return SC[i];
        if (p <= stops[i + 1] - HOLD)
            return lerp(SC[i], SC[i + 1], ease(clamp01((p - stops[i] - HOLD) / (stops[i + 1] - stops[i] - 2 * HOLD))));
    }
    return SC[5];
};
const dist = (p, i) => (i === 0 && p < stops[0] ? 0 : Math.abs(p - stops[i]));
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, tier = ctx.tier, reduced = ctx.reducedMotion;
    const V3 = THREE.Vector3;
    const scene = new THREE.Scene();
    const FOG = 0x0d0e12;
    scene.background = new THREE.Color(FOG);
    scene.fog = new THREE.Fog(FOG, 12, 62);
    const hot = (v) => new THREE.Color(v, v, v);
    // own neutral studio environment so machined metal picks up soft white-grey reflections (core would give it too little)
    try {
        const pm = new THREE.PMREMGenerator(ctx.renderer);
        scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.28;
        pm.dispose();
    }
    catch { /* core environment stays */ }
    // ---------------- lights: one key that follows the camera, and the red glow of the road
    const key = new THREE.DirectionalLight(P.greyN, 1.7);
    scene.add(key, key.target);
    const road1 = new THREE.PointLight(P.redN, 1.6, 3.2, 2), fillL = new THREE.PointLight(P.greyN, 9, 22, 2);
    scene.add(road1, fillL);
    const TILE = 16, GS = 2048;
    const paint = (mode) => (g, w, h) => {
        const r = kit.rng(5), col = { c: P.black, r: "#b4b4b4", b: "#1a1a1a" }[mode];
        const tr = { c: P.greys[3], r: "#3c3c3c", b: "#ffffff" }[mode], pad = { c: P.greys[2], r: "#2a2a2a", b: "#d8d8d8" }[mode], hole = { c: P.black, r: "#b4b4b4", b: "#000000" }[mode];
        g.fillStyle = col;
        g.fillRect(0, 0, w, h);
        // ground hatch patches
        g.lineCap = "butt";
        for (let n = 0; n < 7; n++) {
            const x = r() * w * 0.8, y = r() * h * 0.8, ww = 200 + r() * 360, hh = 160 + r() * 300;
            g.save();
            g.beginPath();
            g.rect(x, y, ww, hh);
            g.clip();
            g.strokeStyle = mode === "c" ? P.greys[3] : mode === "r" ? "#6a6a6a" : "#707070";
            g.globalAlpha = mode === "c" ? 0.55 : 0.8;
            g.lineWidth = 1.4;
            for (let k = -hh; k < ww; k += 8) {
                g.beginPath();
                g.moveTo(x + k, y + hh);
                g.lineTo(x + k + hh, y);
                g.stroke();
            }
            g.restore();
        }
        g.globalAlpha = 1;
        // bundles of parallel traces with 45 degree jogs (seamless: they leave and enter the tile at the same coordinate)
        const bundle = (vert) => {
            const n = 3 + Math.floor(r() * 6), pitch = 11, base = 60 + r() * (w - 420), d = (40 + r() * 100) * (r() < 0.5 ? 1 : -1);
            const x1 = 200 + r() * 500, x2 = x1 + 120 + r() * 500, t = 0.4142;
            for (let k = 0; k < n; k++) {
                const o = base + k * pitch, sg = Math.sign(d), a = x1 - sg * k * t * pitch, b = x2 + sg * k * t * pitch, ad = Math.abs(d);
                const pts = [[0, o], [a, o], [a + ad, o + d], [b, o + d], [b + ad, o], [w, o]];
                g.beginPath();
                pts.forEach(([u, v], i) => { const X = vert ? v : u, Y = vert ? u : v; if (i)
                    g.lineTo(X, Y);
                else
                    g.moveTo(X, Y); });
                g.strokeStyle = tr;
                g.lineWidth = 5;
                g.lineJoin = "miter";
                g.stroke();
                if (mode === "c") {
                    g.strokeStyle = P.greys[2];
                    g.globalAlpha = 0.4;
                    g.lineWidth = 1.2;
                    g.stroke();
                    g.globalAlpha = 1;
                }
            }
        };
        for (let i = 0; i < 9; i++)
            bundle(false);
        for (let i = 0; i < 9; i++)
            bundle(true);
        // pad arrays, round pads, vias
        for (let n = 0; n < 16; n++) {
            const x = r() * (w - 200), y = r() * (h - 200), nx = 3 + Math.floor(r() * 5), ny = 2 + Math.floor(r() * 4), round = r() < 0.4;
            g.fillStyle = pad;
            for (let i = 0; i < nx; i++)
                for (let j = 0; j < ny; j++) {
                    if (round) {
                        g.beginPath();
                        g.arc(x + i * 24, y + j * 24, 8, 0, 7);
                        g.fill();
                    }
                    else
                        g.fillRect(x + i * 24 - 8, y + j * 24 - 6, 16, 12);
                }
            if (mode === "c") {
                g.strokeStyle = P.greys[3];
                g.lineWidth = 2;
                g.strokeRect(x - 20, y - 20, nx * 24 + 8, ny * 24 + 8);
            }
        }
        for (let n = 0; n < 260; n++) {
            const x = r() * w, y = r() * h;
            g.fillStyle = pad;
            g.beginPath();
            g.arc(x, y, 9, 0, 7);
            g.fill();
            g.fillStyle = hole;
            g.beginPath();
            g.arc(x, y, 3.6, 0, 7);
            g.fill();
        }
        // fine speckle
        for (let n = 0; n < 6000; n++) {
            const v = Math.floor(r() * 90);
            g.fillStyle = mode === "c" ? `rgba(${v + 40},${v + 44},${v + 50},0.06)` : `rgba(${v},${v},${v},0.1)`;
            g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
        }
    };
    const gc = kit.canvasTexture(GS, GS, paint("c"), { repeat: [1, 1], srgb: true }), gr = kit.canvasTexture(GS / 2, GS / 2, paint("r")), gb = kit.canvasTexture(GS / 2, GS / 2, paint("b"));
    for (const t of [gc, gr, gb]) {
        t.repeat.set(24, 24);
        t.anisotropy = 8;
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(TILE * 24, TILE * 24), new THREE.MeshStandardMaterial({ map: gc, roughnessMap: gr, bumpMap: gb, bumpScale: 2.2, metalness: 0.55, roughness: 1, color: 0xffffff, envMap: scene.environment, envMapIntensity: 0.3 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(RX[NS >> 1], 0, RZ[NS >> 1]);
    scene.add(ground);
    // ---------------- sweep helper: extrude a profile along the road
    const sweep = (s0, s1, step, prof, vScale = 0.2, lat = 0) => {
        const n = Math.floor((s1 - s0) / step) + 1, m = prof.length, pos = [], uv = [], idx = [];
        for (let i = 0; i < n; i++) {
            const s = s0 + i * step, q = frame(s);
            prof.forEach(([a, y], j) => { pos.push(q.x + q.rx * (a + lat), y, q.z + q.rz * (a + lat)); uv.push(j / (m - 1), s * vScale); });
        }
        for (let i = 0; i < n - 1; i++)
            for (let j = 0; j < m - 1; j++) {
                const a = i * m + j, b = a + 1, c = a + m, d = c + 1;
                idx.push(a, b, c, b, d, c);
            }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
    };
    const flat = (w, y) => [[-w / 2, y], [w / 2, y]];
    const layer = (geo, mat, order, off) => { mat.polygonOffset = true; mat.polygonOffsetFactor = -off; mat.polygonOffsetUnits = -off; const m = new THREE.Mesh(geo, mat); m.renderOrder = order; scene.add(m); return m; };
    // road textures: across-profile gradient (u) and travelling pulses (v)
    // road textures: across-profile gradient (u) and travelling pulses (v)
    const tRoad = kit.canvasTexture(128, 8, (g, w) => { const gr2 = g.createLinearGradient(0, 0, w, 0); gr2.addColorStop(0, "#000000"); gr2.addColorStop(0.22, "#5a0a10"); gr2.addColorStop(0.36, P.red); gr2.addColorStop(0.45, "#ffc9cb"); gr2.addColorStop(0.5, "#ffffff"); gr2.addColorStop(0.55, "#ffc9cb"); gr2.addColorStop(0.64, P.red); gr2.addColorStop(0.78, "#5a0a10"); gr2.addColorStop(1, "#000000"); g.fillStyle = gr2; g.fillRect(0, 0, w, 8); }, { srgb: true });
    const tPulse = kit.canvasTexture(64, 512, (g, w, h) => {
        g.fillStyle = "#000";
        g.fillRect(0, 0, w, h);
        for (const [y, len] of [[20, 150], [250, 90], [380, 120]]) {
            const gg = g.createLinearGradient(0, y, 0, y + len);
            gg.addColorStop(0, "rgba(229,35,44,0)");
            gg.addColorStop(0.8, "rgba(229,35,44,0.8)");
            gg.addColorStop(1, "rgba(255,230,230,1)");
            g.fillStyle = gg;
            g.fillRect(w * 0.34, y, w * 0.32, len);
        }
    }, { srgb: true });
    const tHalo = kit.canvasTexture(128, 8, (g, w) => { const gg = g.createLinearGradient(0, 0, w, 0); gg.addColorStop(0, "rgba(229,35,44,0)"); gg.addColorStop(0.5, "rgba(229,35,44,0.55)"); gg.addColorStop(1, "rgba(229,35,44,0)"); g.fillStyle = gg; g.fillRect(0, 0, w, 8); });
    const RL0 = -8, RL1 = L - 1.7;
    layer(sweep(RL0, RL1, 1, flat(1.0, 0.006)), kit.plastic({ color: 0x0a0b0e }), 1, 1);
    layer(sweep(RL0, RL1, 1, flat(1.3, 0.012)), new THREE.MeshBasicMaterial({ map: tHalo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, color: hot(0.16) }), 2, 2);
    layer(sweep(RL0, RL1, 1, flat(0.4, 0.018)), new THREE.MeshBasicMaterial({ map: tRoad, color: hot(1.45), fog: true }), 3, 3);
    layer(sweep(RL0, RL1, 0.5, flat(0.4, 0.024), 1 / 6), new THREE.MeshBasicMaterial({ map: tPulse, color: hot(2.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }), 4, 4);
    const rp = [[-0.045, 0], [-0.045, 0.03], [-0.025, 0.055], [0.025, 0.055], [0.045, 0.03], [0.045, 0]];
    scene.add(new THREE.Mesh(mergeGeometries([-1, 1].map((sd) => sweep(RL0, RL1, 1, rp, 0.5, sd * 0.29))), kit.metal({ color: P.greys[2] })));
    // year markers: the TIMELINE year (or its `when`) painted on the road ahead of each stage's camera (one atlas texture, one draw call)
    {
        const lab = TIMELINE.map((t) => { const y = t.when.match(/\d{4}/g) ?? []; return t.year ?? (y.length > 1 ? `${y[0]}\u2013${y[y.length - 1].slice(2)}` : `${y[0]}\u2013`); }), tex = kit.canvasTexture(512, 640, (g) => {
            g.fillStyle = "#dfe5e8";
            g.textAlign = "center";
            g.textBaseline = "middle";
            lab.forEach((t, i) => { g.font = '700 96px "Bricolage Grotesque", system-ui, sans-serif'; const k = Math.min(1, 470 / g.measureText(t).width); g.font = `700 ${Math.floor(96 * k)}px "Bricolage Grotesque", system-ui, sans-serif`; g.fillText(t, 256, i * 128 + 68); });
        }, { srgb: true });
        const pos = [], uv = [], idx = [];
        lab.forEach((_, i) => {
            const q = frame(SC[i] + 10), hw = 1.9, hl = 0.475, sh = -1.5, v0 = 1 - (i + 1) / 5, v1 = 1 - i / 5, o = i * 4;
            for (const [a, b, u, v] of [[-1, -1, 0, v0], [1, -1, 1, v0], [1, 1, 1, v1], [-1, 1, 0, v1]]) {
                pos.push(q.x + q.rx * (sh + hw * a) + q.fx * hl * b, 0.03, q.z + q.rz * (sh + hw * a) + q.fz * hl * b);
                uv.push(u, v);
            }
            idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
        });
        const mg = new THREE.BufferGeometry();
        mg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        mg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        mg.setIndex(idx);
        layer(mg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, fog: true }), 6, 6);
    }
    // ---------------- the socket at the end of the road (the door): prepared ground with a small block of light waiting
    const PI = Math.PI, env = scene.environment, bru = kit.metal().roughnessMap;
    const part = (list, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(1, 1, 1));
        const g = geo.clone().applyMatrix4(m);
        list.push(g.index ? g.toNonIndexed() : g);
    };
    const bx = (w, hh, d) => new THREE.BoxGeometry(w, hh, d).translate(0, hh / 2, 0);
    const rb = (w, hh, d, c = 0.03) => new RoundedBoxGeometry(w, hh, d, 1, Math.min(c, Math.min(w, hh, d) * 0.45)).translate(0, hh / 2, 0);
    const lathe = (pr, seg = 28) => new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    const cyl = (rt, rb2, hh, seg = 20) => new THREE.CylinderGeometry(rt, rb2, hh, seg);
    const screw = (D, x, y, z, r = 0.032, a = 0.6) => { part(D.n, lathe([[0, 0], [r, 0], [r, 0.012], [r * 0.8, 0.02], [0, 0.022]], 8), x, y, z); part(D.d, bx(r * 1.5, 0.004, r * 0.28), x, y + 0.021, z, 0, a); };
    const steel = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.greys[1]).multiplyScalar(0.8), metalness: 0.45, roughness: 1.7, roughnessMap: bru, envMap: env, envMapIntensity: 0.3 }), steelN = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.greys[2]).multiplyScalar(0.85), metalness: 0.45, roughness: 1.8, roughnessMap: bru, envMap: env, envMapIntensity: 0.3 });
    const anod = new THREE.MeshStandardMaterial({ color: new THREE.Color(P.greys[3]).multiplyScalar(0.5), metalness: 0.2, roughness: 2.2, roughnessMap: bru, envMap: env, envMapIntensity: 0.2 });
    const glassM = kit.glass({ opacity: 0.12 });
    // 6: the empty socket at the end of the road (road enters from -z): prepared ground with a small block of light waiting
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), kit.glass({ opacity: 0.06, side: THREE.DoubleSide }));
    let cursor = null, cursorPool = null, cursorLight = null;
    {
        const m = [], n = [], d = [], r = [], top = 0.5;
        const D6 = { n, d, g: new THREE.Group(), mat: kit.emissiveRed(0.8) };
        for (const sx of [-1, 1])
            part(m, rb(0.55, top, 3.45, 0.05), sx * 1.45, 0, 0);
        part(m, rb(2.4, top, 0.55, 0.05), 0, 0, 1.45);
        part(m, rb(0.9, top, 0.55, 0.05), -0.85, 0, -1.45);
        part(m, rb(0.9, top, 0.55, 0.05), 0.85, 0, -1.45);
        part(n, rb(0.6, 0.18, 0.55, 0.03), 0, 0, -1.45);
        part(d, rb(3.5, 0.1, 3.5, 0.03), 0, -0.02, 0);
        part(r, bx(0.3, 0.008, 0.008), 0, 0.2, -1.12); // thin lit seam at the sill
        for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
                const D2 = D6;
                screw(D2, sx * 1.45, top, sz * 1.55, 0.06, 1);
            }
        part(m, cyl(0.04, 0.04, 2.7, 12), 1.47, top + 0.07, 0.0, PI / 2);
        part(m, cyl(0.04, 0.04, 0.5, 12), 1.47, top + 0.07, 1.35);
        part(m, cyl(0.07, 0.07, 0.35, 12), 1.2, top + 0.07, 1.36, 0, 0, PI / 2);
        // prepared ground outside: foundation outline, corner marks, survey stakes with small steel flags, traces laid up to the plot
        for (const sg of [-1, 1]) {
            part(d, bx(5.0, 0.03, 0.05), 0, 0.0, sg * 2.5);
            part(d, bx(0.05, 0.03, 5.0), sg * 2.5, 0.0, 0);
        }
        for (const [px, pz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) {
            part(n, rb(0.5, 0.03, 0.08, 0.01), px - Math.sign(px) * 0.2, 0, pz);
            part(n, rb(0.08, 0.03, 0.5, 0.01), px, 0, pz - Math.sign(pz) * 0.2);
            part(m, cyl(0.022, 0.022, 0.55, 6), px, 0.0, pz);
            part(n, rb(0.2, 0.1, 0.012, 0.004), px + Math.sign(px) * -0.1, 0.4, pz);
        }
        for (let k = 0; k < 24; k++) {
            part(d, bx(0.05, 0.03, 0.02), -1.15 + k * 0.1, 0.25, 1.17);
            part(d, bx(0.02, 0.03, 0.05), 1.17, 0.25, -1.15 + k * 0.1);
        }
        for (const sg of [-1, 1]) {
            part(n, rb(1.2, 0.02, 0.05, 0.008), sg * 3.1, 0.0, 0.6);
            part(n, rb(1.2, 0.02, 0.05, 0.008), sg * 3.1, 0.0, -0.6);
        }
        const group = D6.g;
        const mk = (list, mat) => { if (!list.length)
            return; const me = new THREE.Mesh(mergeGeometries(list), mat); group.add(me); };
        mk(m, steel);
        mk(n, steelN);
        mk(d, anod);
        mk(r, D6.mat);
        const ft = kit.canvasTexture(512, 512, (g, w2, h2) => { g.fillStyle = P.black; g.fillRect(0, 0, w2, h2); g.fillStyle = P.greys[3]; for (let i = 0; i < 24; i++)
            for (let j = 0; j < 24; j++)
                g.fillRect(i * 21 + 8, j * 21 + 8, 12, 12); g.strokeStyle = P.greys[2]; g.lineWidth = 2; g.strokeRect(4, 4, w2 - 8, h2 - 8); g.globalAlpha = 0.5; g.lineWidth = 1; for (let k = 0; k < w2; k += 64) {
            g.beginPath();
            g.moveTo(k, 0);
            g.lineTo(k, h2);
            g.stroke();
        } }, { srgb: true });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ map: ft, color: 0xffffff, roughness: 0.45, metalness: 0.6 }));
        floor.rotation.x = -PI / 2;
        floor.position.y = 0.12;
        group.add(floor);
        door.rotation.x = -PI / 2;
        door.position.y = 0.13;
        door.renderOrder = 5;
        group.add(door);
        // the cursor: a small block of light behind a thin glass lens in a steel bezel, with a soft pool on the floor
        const cb = [], cg = [];
        part(cb, rb(0.34, 0.03, 0.62, 0.01), 0, 0.13, 0);
        for (const sx of [-1, 1])
            part(cb, rb(0.03, 0.17, 0.6, 0.008), sx * 0.155, 0.13, 0);
        for (const sz of [-1, 1])
            part(cb, rb(0.34, 0.17, 0.03, 0.008), 0, 0.13, sz * 0.295);
        part(cg, rb(0.3, 0.015, 0.56, 0.006), 0, 0.31, 0);
        const cbm = new THREE.Mesh(mergeGeometries(cb), steel), cgm = new THREE.Mesh(mergeGeometries(cg), glassM);
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.46), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, 1.6) })), skin = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.13, 0.54), kit.emissiveRed(2.2));
        core.position.y = skin.position.y = 0.22;
        core.scale.setScalar(1);
        cursor = new THREE.Group();
        cursor.position.set(-0.45, 0, 0.15);
        cursor.add(cbm, cgm, skin, core);
        group.add(cursor);
        const poolTex = kit.canvasTexture(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(229,35,44,0.8)"); gr.addColorStop(0.4, "rgba(229,35,44,0.25)"); gr.addColorStop(1, "rgba(229,35,44,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { srgb: true });
        cursorPool = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: hot(0.7) }));
        cursorPool.rotation.x = -PI / 2;
        cursorPool.position.set(-0.45, 0.135, 0.15);
        cursorPool.renderOrder = 6;
        group.add(cursorPool);
        cursorLight = new THREE.PointLight(P.redN, 0, 2.5, 2);
        cursorLight.position.set(-0.45, 0.5, 0.15);
        group.add(cursorLight);
        const q = frame(L);
        group.position.set(q.x, 0, q.z);
        group.rotation.y = Math.atan2(q.fx, q.fz); // local +z = road heading
        scene.add(group);
        kit.contactShadow(scene, q.x, q.z, 5, 5, { opacity: 0.85 });
    }
    // ---------------- the current: grain flowing forward along the road ahead of the camera, into the door
    const streamPts = (s) => Array.from({ length: 12 }, (_, i) => { const [x, z] = at(Math.min(L - 2, s + 1.5 + i * 1.7)); return [x, 0.3 + 0.08 * Math.sin(i * 1.3), z]; });
    const stream = kit.grain({ count: 70000, unit: 5, viewDist: 6, period: 5, path: streamPts(0) });
    scene.add(stream.object);
    const TF = [0.25, 0.5, 1][tier], thin = (g, base, k) => g.object.geometry.setDrawRange(0, Math.floor(base * TF * k));
    // ---------------- overlay: heading, one text card per stage (TIMELINE, verbatim), the windows, the progress track
    const overlay = document.createElement("div");
    const css = document.createElement("style");
    css.textContent = `.pa-h{position:absolute;left:clamp(20px,3.4vw,48px);top:clamp(20px,4.5vh,44px);margin:0;font-size:clamp(24px,2.6vw,38px)}
.pa-col{position:absolute;left:clamp(20px,3.4vw,48px);top:112px;bottom:72px;width:min(400px,30vw);display:grid;align-content:center;pointer-events:none}
.pa-txt{position:relative;isolation:isolate;opacity:0;will-change:opacity}.pa-col .pa-txt{grid-area:1/1;align-self:center}
.pa-txt:before{content:"";position:absolute;inset:-40px -48px;background:radial-gradient(closest-side,rgba(17,18,23,.85) 55%,rgba(17,18,23,0));z-index:-1}
.pa-txt .w-h{font-size:clamp(26px,2.6vw,38px);margin:0 0 10px}.pa-txt .w-k{margin:0 0 8px}.pa-pl{margin:0 0 14px;font-size:13px;opacity:.8}
.pa-txt ul{list-style:none;margin:0;padding:0}.pa-txt li{font-size:clamp(13px,1vw,15px);line-height:1.45;margin:0 0 8px;padding-left:12px;border-left:1px solid rgba(223,229,232,.28);max-width:52ch}
.pa-sub{margin:0 0 12px;padding-top:10px;border-top:1px solid rgba(223,229,232,.18)}.pa-sub h4{font:700 15px/1.2 var(--w-display);margin:0 0 3px}.pa-sub .w-k{margin:0 0 6px;font-size:11px}.pa-sub .w-k span+span:before{content:" \\00b7 "}.pa-sub li{font-size:12.5px;margin:0 0 5px}
.pa-fin{position:absolute;left:clamp(20px,3.4vw,48px);bottom:clamp(64px,11vh,110px)}.pa-fin .w-h{font-size:clamp(40px,5vw,78px)}
.pa-layer{position:absolute;inset:0;pointer-events:none}
.pa-track{position:absolute;left:50%;bottom:clamp(22px,4vh,40px);width:min(520px,56vw);height:14px;transform:translateX(-50%)}
.pa-track:before{content:"";position:absolute;left:0;right:0;top:6px;height:1px;background:rgba(223,229,232,.28)}
.pa-fill{position:absolute;left:0;top:6px;height:1px;background:var(--grey);width:0}.pa-tick{position:absolute;top:1px;width:1px;height:11px;background:rgba(223,229,232,.5);transition:background .25s}.pa-tick.on{background:var(--grey)}
.pa-w .w-win-body{padding:14px;gap:12px}
.pa-cap{display:inline-flex;align-items:center;gap:8px;font:500 11.5px/1.35 var(--w-mono);color:var(--grey);opacity:.5;transition:opacity 160ms ease-out}.pa-cap.on{opacity:.92}
.pa-dot{flex:none;display:inline-block;width:8px;height:8px;border-radius:50%;background:rgba(223,229,232,.55);transition:opacity 160ms ease-out}.pa-dot.pa-hot{background:var(--red)}
.pa-ck{display:inline-block;width:10px;height:5px;border-left:2px solid var(--grey);border-bottom:2px solid var(--grey);transform:rotate(-45deg);opacity:0;transition:opacity 140ms ease-out}.pa-ck.on{opacity:1}
.pa-strip{display:flex;align-items:center;gap:12px;min-height:22px}.pa-strip .w-bar{height:8px}
.pa-w .w-bar-f{transition:none}
.pa-felt{flex:1;min-height:0;position:relative;container-type:size}
.pa-table{position:absolute;inset:20% 15%;border-radius:999px;background:var(--wv-0);border:1px solid var(--wv-line);box-shadow:inset 0 1px 0 var(--wv-top)}
.pa-seat{position:absolute;display:flex;align-items:center;gap:8px;width:130px;height:38px;padding:0 12px;border-radius:999px;background:var(--wv-2);border:1px solid var(--wv-line);opacity:.35;transition:opacity 160ms ease-out}.pa-seat.on{opacity:1}
.pa-at-n,.pa-at-s{left:50%;transform:translateX(-50%)}.pa-at-n{top:2%}.pa-at-s{bottom:2%}.pa-at-e,.pa-at-w{top:50%;transform:translateY(-50%)}.pa-at-e{right:3%}.pa-at-w{left:3%}
.pa-pc{position:absolute;top:50%;left:50%;width:40px;height:56px;margin:-28px 0 0 -20px;border-radius:5px;background:var(--wv-3);border:1px solid var(--wv-line);box-shadow:inset 0 1px 0 var(--wv-top);opacity:0;transition:opacity 140ms ease-out}.pa-pc.on{opacity:1}
.pa-pc:nth-child(1){transform:translateX(-48px) rotate(-9deg)}.pa-pc:nth-child(3){transform:translateX(48px) rotate(9deg)}
.pa-mv{transform:translateY(calc(var(--m,1)*34cqh))}
.pa-hot:is(.pa-pc,.w-cell,.w-node)::after{content:"";position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:var(--red)}
.pa-caps{display:flex;gap:26px}
.pa-lg .w-win-body{flex-direction:row;gap:18px}
.pa-form{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:14px;border-radius:10px;background:var(--wv-0);border:1px solid var(--wv-line)}.pa-form.ok{border-color:rgba(223,229,232,.4)}
.pa-field{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:8px;background:var(--wv-2);border:1px solid var(--wv-line)}
.pa-btn{align-self:flex-start;display:inline-flex;align-items:center;min-height:34px;padding:0 16px;border-radius:5px;background:rgba(223,229,232,.88);color:var(--ink);font:600 13px/1 var(--w-sans);transition:transform 120ms ease-out}.pa-btn.press{transform:scale(.92)}
.pa-pane{flex:1.3;min-width:0;display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:10px;border:1px solid var(--wv-line);opacity:.35;transition:opacity 200ms ease-out}.pa-pane.on{opacity:1}
.pa-tiles{flex:1;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:10px}
.pa-tile{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:6px;background:rgba(223,229,232,.2);border:1px solid var(--wv-line);opacity:.25;transition:opacity 160ms ease-out}.pa-tile.on{opacity:1}
.pa-colhd,.pa-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.pa-slots{flex:1;min-height:0;grid-auto-rows:1fr}
.pa-iss{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}
.pa-irow{flex:1;display:flex;align-items:center;gap:14px;padding:0 14px;border-radius:8px;background:var(--wv-0);border:1px solid var(--wv-line);transition:opacity 160ms ease-out}.pa-irow .pa-main{flex:none}.pa-irow>.w-bar:last-child{margin-left:auto}
.pa-irow.cur{border-color:rgba(223,229,232,.4)}.pa-irow.done{opacity:.45}.pa-irow.done .pa-dot:not(.pa-hot){background:transparent;box-shadow:inset 0 0 0 1px rgba(223,229,232,.6)}
.pa-trk{flex:1;display:flex;gap:6px;align-items:center}.pa-tk{flex:1;height:6px;border-radius:2px;background:rgba(223,229,232,.2)}
.pa-mhd,.pa-mrow{display:grid;grid-template-columns:minmax(0,1fr) 40px minmax(0,1fr);align-items:center;padding:0 14px}
.pa-mrows{flex:1;min-height:0;display:flex;flex-direction:column;gap:6px}
.pa-mrow{flex:1;border-radius:6px;background:var(--wv-0);border:1px solid var(--wv-line);transition:opacity 160ms ease-out}
.pa-arw{height:1px;margin:0 8px;background:rgba(223,229,232,.3)}.pa-dst{opacity:0;background:rgba(223,229,232,.42);transition:opacity 160ms ease-out}
.pa-mrow.cur .pa-src{background:rgba(223,229,232,.55)}.pa-mrow.done .pa-dst{opacity:1}.pa-mrow.done .pa-src{opacity:.4}
.pa-rv .w-win-body{flex-direction:row;gap:16px}
.pa-half{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:10px;background:var(--wv-0);border:1px solid var(--wv-line)}
.pa-scr{flex:1;min-height:0;justify-content:space-between;display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:8px;background:var(--wv-2);border:1px solid var(--wv-line)}
.pa-ln{transform-origin:0 50%;transition:transform 120ms ease-out}.pa-sb{height:22px;border-radius:6px;background:rgba(223,229,232,.3);margin-top:auto}
.pa-vd{display:flex;gap:6px}.pa-vd .pa-dot{opacity:.3}.pa-vd .pa-dot.on{opacity:1}
.pa-pipe{display:flex;flex-direction:column;gap:10px}
.pa-step{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:8px;background:var(--wv-2);border:1px solid var(--wv-line);opacity:.4;transition:opacity 160ms ease-out}.pa-step.cur,.pa-step.done{opacity:1}
.pa-step.done .pa-dot:not(.pa-hot){background:transparent;box-shadow:inset 0 0 0 1px rgba(223,229,232,.6)}
.pa-alert{margin-top:auto;display:flex;align-items:center;gap:12px;padding:12px;border-radius:8px;background:var(--wv-2);border:1px solid var(--wv-line);opacity:0;transform:translateY(8px);transition:opacity 200ms ease-out,transform 200ms ease-out}.pa-alert.on{opacity:1;transform:none}.pa-alt{flex:1;display:flex;flex-direction:column;gap:8px}
.pa-ask{display:flex;align-items:center;min-height:44px;padding:0 14px;border-radius:8px;background:var(--wv-0);border:1px solid var(--wv-line);font:500 14px/1 var(--w-mono)}
.pa-weeks{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.pa-week{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:10px;background:var(--wv-0);border:1px solid var(--wv-line)}
.pa-wcard{display:block;flex:1;border-radius:6px;background:rgba(223,229,232,.2);border:1px solid var(--wv-line);opacity:.25;transition:opacity 140ms ease-out}.pa-wcard.on{opacity:1}
.pa-strip .pa-chip{margin-left:auto}.pa-chip{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;border:1px solid var(--wv-line);font:500 12px/1 var(--w-mono);opacity:0;transition:opacity 160ms ease-out}.pa-chip.on{opacity:1}
.pa-wf .w-graph,.pa-hb .w-graph{flex:1;height:100%;min-height:0;aspect-ratio:auto!important}.pa-wf .w-edge,.pa-hb .w-edge{stroke-width:.3}
.pa-wf .w-node{min-width:44px;min-height:38px;padding:5px 8px;font-size:12px}.pa-hb .w-node{min-width:34px;min-height:30px;padding:4px 8px}.pa-hb .pa-hubn{font-size:13px;padding:8px 14px;display:flex;gap:8px;align-items:center}
.pa-c1,.pa-c2{position:absolute;left:0}.pa-c1{top:0}.pa-c2{top:60%}
.w-win.fin .pa-dot.pa-hot{animation:w-pulse 1.8s ease-in-out infinite}.w-win.fin .pa-tk{animation:w-pulse 2.2s ease-in-out infinite}.w-win.fin .pa-tk:nth-child(3n){animation-delay:.5s}.w-win.fin .pa-tk:nth-child(3n+1){animation-delay:1.1s}
.pa-still .w-win,.pa-still .w-win *{animation:none!important;transition:none!important}
.pa-stacked .pa-h{font-size:22px;top:20px}
.pa-stacked .pa-col .pa-txt{align-self:start}.pa-stacked .pa-col{left:16px;right:16px;width:auto;top:112px;bottom:auto;align-content:start}
.pa-stacked .pa-txt:before{inset:-12px -16px}
.pa-stacked .pa-txt .w-h{font-size:22px;margin-bottom:6px}.pa-stacked .pa-txt .w-k{font-size:12px;margin-bottom:4px}.pa-stacked .pa-pl{font-size:12px;margin-bottom:8px}
.pa-stacked .pa-txt li{font-size:12px;line-height:1.35;margin-bottom:4px;max-width:none}.pa-stacked .pa-sub{margin-bottom:6px;padding-top:6px}.pa-stacked .pa-sub h4{font-size:13px}.pa-stacked .pa-sub li{font-size:11.5px;margin-bottom:3px}
.pa-stacked .pa-fin{left:16px;bottom:auto;top:112px}.pa-stacked .pa-fin .w-h{font-size:40px}
@media (max-height:700px){.pa-stacked .pa-txt li,.pa-stacked .pa-sub li{font-size:11px;line-height:1.3;margin-bottom:2px}.pa-stacked .pa-sub{margin-bottom:3px;padding-top:4px}.pa-stacked .pa-txt .w-k{margin-bottom:2px}.pa-stacked .pa-pl{margin-bottom:4px}.pa-stacked .pa-txt .w-h{font-size:20px;margin-bottom:3px}.pa-stacked .pa-col,.pa-stacked .pa-fin{top:100px}}
.pa-stacked .pa-w .w-win-body{padding:10px;gap:8px}.pa-stacked .pa-cap{font-size:10.5px}
.pa-stacked .pa-seat{width:76px;height:26px;padding:0 8px;gap:6px}.pa-stacked .pa-pc{width:24px;height:34px;margin:-17px 0 0 -12px}.pa-stacked .pa-pc:nth-child(1){transform:translateX(-28px) rotate(-9deg)}.pa-stacked .pa-pc:nth-child(3){transform:translateX(28px) rotate(9deg)}
.pa-stacked .pa-caps{gap:14px;flex-wrap:wrap}.pa-stacked .pa-form,.pa-stacked .pa-pane,.pa-stacked .pa-half,.pa-stacked .pa-week,.pa-stacked .pa-scr{padding:8px;gap:7px}.pa-stacked .pa-field{padding:8px;gap:6px}.pa-stacked .pa-tiles{gap:6px}.pa-stacked .pa-lg .w-win-body,.pa-stacked .pa-rv .w-win-body{gap:8px}
.pa-stacked .pa-irow,.pa-stacked .pa-mrow,.pa-stacked .pa-mhd{padding:0 8px;gap:8px}.pa-stacked .pa-iss,.pa-stacked .pa-mrows{gap:4px}.pa-stacked .pa-slots,.pa-stacked .pa-colhd{gap:5px}.pa-stacked .pa-weeks{gap:6px}.pa-stacked .pa-ask{min-height:34px}
.pa-stacked .pa-wf .w-node,.pa-stacked .pa-hb .w-node{min-width:24px;min-height:22px;padding:2px 4px;font-size:10px}.pa-stacked .pa-hb .pa-hubn{font-size:10.5px;padding:3px 6px}.pa-stacked .w-node .w-bar{width:12px}`;
    const heading = h("h2", "w-h pa-h", "Six years, one direction.");
    const col = h("div", "pa-col"), layer2 = h("div", "pa-layer");
    const mkList = (b) => { const ul = document.createElement("ul"); for (const t of b)
        ul.append(h("li", "", t)); return ul; };
    const cards = TIMELINE.map((st) => {
        const c = h("section", "pa-txt");
        c.append(h("p", "w-k", st.when), h("h3", "w-h", st.title));
        if (st.place)
            c.append(h("p", "pa-pl", st.place));
        if (st.bullets.length)
            c.append(mkList(st.bullets));
        (st.subs ?? []).forEach((sb) => { const d = h("div", "pa-sub"), meta = h("p", "w-k"); meta.append(h("span", "", sb.place), h("span", "", sb.when)); d.append(h("h4", "", sb.title), meta, mkList(sb.bullets)); c.append(d); });
        col.append(c);
        return c;
    });
    const fin = h("section", "pa-txt pa-fin"), fh = h("h3", "w-h", "Next: ");
    fh.append(h("em", "", "yours"));
    fin.append(fh);
    const track = h("div", "pa-track");
    track.setAttribute("aria-hidden", "true");
    const fill = h("div", "pa-fill");
    track.append(fill);
    const ticks = stops.map((_, i) => { const t = h("div", "pa-tick"); t.style.left = `${((i / 5) * 100).toFixed(2)}%`; track.append(t); return t; });
    const fades = [...cards, fin];
    const demos = buildDemos();
    demos.forEach((d, i) => { d.win.el.style.zIndex = String(20 - i); layer2.append(d.win.el); });
    overlay.append(css, heading, col, layer2, fin, track);
    overlay.classList.toggle("pa-still", reduced);
    // ---------------- demo clocks (each plays on its own clock when its stop arrives, then holds)
    const st = demos.map(() => ({ near: false, run: false, ct: 0, u: 0 }));
    const apply = (i, u, ct) => { demos[i].set(u, ct); demos[i].win.el.classList.toggle("fin", u >= 1); st[i].u = u; };
    const start = (i) => { const s = st[i]; s.ct = 0; s.run = true; apply(i, 0, 0); };
    demos.forEach((d, i) => { apply(i, 0, 0); d.win.replay.addEventListener("click", () => { if (reduced)
        apply(i, 1, 0);
    else
        start(i); }); });
    // ---------------- camera rig and layout (cached; recomputed on resize)
    let camY = 1.7, theta = 0; // theta: the camera looks this far to the right of the road heading, so the road runs between the text (left) and the windows (right)
    const rig = (s) => {
        const hh = head(s) + theta, [x, z] = at(s, CX);
        return { pos: [x, camY, z], dir: [Math.sin(hh), -Math.cos(hh)] };
    };
    const camAt = (p) => {
        const s = sOf(p), aspect = innerWidth / Math.max(1, innerHeight), narrow = clamp01((1.2 - aspect) / 0.8);
        const g = rig(s), sk = frame(L), q = frame(SC[5]), w = clamp01((s - SC[4]) / (SC[5] - SC[4])), e = w * w * (3 - 2 * w);
        // road ride (square-on at every stage stop) blended into the high view of the socket on the last leg
        let pos = [lerp(g.pos[0], q.x, e), lerp(g.pos[1], 4.4, e), lerp(g.pos[2], q.z, e)];
        let look = [lerp(g.pos[0] + g.dir[0] * 10, lerp(q.x + q.fx * 12, sk.x, 0.9), e), lerp(g.pos[1], 0.3, e), lerp(g.pos[2] + g.dir[1] * 10, lerp(q.z + q.fz * 12, sk.z, 0.9), e)];
        let focus = lerp(R, 10.5, e), fov = lerp(FOV, lerp(46, 56, narrow), e);
        if (p > 0.9) {
            const d = ease((p - 0.9) / 0.1), ex = sk.x - sk.fx * 0.14, ez = sk.z - sk.fz * 0.14;
            pos = [lerp(pos[0], ex, d), lerp(pos[1], 0.64, d * d * (3 - 2 * d) * d), lerp(pos[2], ez, d)];
            look = [lerp(look[0], sk.x, d), lerp(look[1], 0.13, d), lerp(look[2], sk.z, d)];
            focus = lerp(focus, 0.55, d);
            fov = lerp(fov, 36, d);
        }
        return { pos, look, fov, focus: p > 0.9 ? focus : Math.max(3, focus + 7 * (1 - e)), aperture: 3 };
    };
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.05, 90);
    const anchors = demos.map(() => new V3()), vis = demos.map(() => true), q = demos.map(() => 1), merged = [];
    const stageIdx = (st2) => demos.map((d, i) => (d.stage === st2 ? i : -1)).filter((i) => i >= 0);
    const layout = () => {
        const vw = innerWidth, vh = innerHeight, stacked = vw <= 720 || vw / vh < 1.1, pxU = vh / (2 * R * TAN), m = Math.max(20, Math.min(48, 0.034 * vw)), colW = Math.min(400, 0.3 * vw);
        overlay.classList.toggle("pa-stacked", stacked);
        const rect = [];
        for (let s2 = 0; s2 < 5; s2++) {
            const ids = stageIdx(s2);
            ids.forEach((i, j) => { vis[i] = !stacked || j === 0; demos[i].win.el.style.display = vis[i] ? "" : "none"; });
            if (stacked) { // text on top, one window below (the second is dropped)
                const w = vw - 32, th = cards[s2].offsetHeight || vh * 0.5, hh = Math.round(Math.max(vh < 700 ? 150 : 190, Math.min(0.46 * vh, vh - 48 - 12 - ((vh < 700 ? 100 : 112) + th + 16))));
                rect[ids[0]] = { cx: vw / 2, cy: vh - 48 - hh / 2, w, h: hh };
            }
            else { // text on the left, windows on the right, the road runs between
                const w = Math.round(Math.max(480, 0.45 * vw - m)), top = 132, bot = vh - 72, n = ids.length, hh = Math.round(n === 2 ? Math.min(360, (bot - top - 14) / 2) : Math.min(520, bot - top, w * 0.9)), y0 = top + (bot - top - (n * hh + (n - 1) * 14)) / 2;
                ids.forEach((i, j) => { rect[i] = { cx: vw - m - w / 2, cy: y0 + hh / 2 + j * (hh + 14), w, h: hh }; });
            }
        }
        const xv = stacked ? vw / 2 : (m + colW + (vw - m - rect[0].w)) / 2; // vanishing point between the text column and the slabs
        theta = Math.atan(((vw / 2 - xv) / (vw / 2)) * TAN * (vw / vh));
        camY = Math.max(1.7, ...demos.map((_, i) => (vis[i] ? 0.4 + (rect[i].cy - vh / 2) / pxU + rect[i].h / (2 * pxU) : 0))); // every slab bottom stays above the floor
        merged.forEach((g) => { scene.remove(g); g.traverse((o) => o.geometry?.dispose?.()); });
        merged.length = 0;
        const gs = [], posts = [];
        demos.forEach((d, i) => {
            if (!vis[i])
                return;
            const r = rect[i], g0 = rig(SC[d.stage]), a = anchors[i], ox = (r.cx - vw / 2) / pxU, oy = -(r.cy - vh / 2) / pxU;
            const vx = g0.dir[0], vz = g0.dir[1], rx = Math.cos(head(SC[d.stage]) + theta), rz = Math.sin(head(SC[d.stage]) + theta); // v = view axis, (rx, rz) = right of it
            a.set(g0.pos[0] + vx * R + rx * ox, camY + oy, g0.pos[2] + vz * R + rz * ox);
            d.win.el.style.width = `${r.w}px`;
            d.win.el.style.height = `${r.h}px`;
            const sw = r.w / pxU, sh = r.h / pxU, g = createSlab(ctx, { w: sw, h: sh, radius: 14 / pxU, bar: 48 / pxU, hang: 0.02, floorDrop: a.y });
            g.position.copy(a);
            g.rotation.y = Math.atan2(-vx, -vz);
            g.updateMatrixWorld(true);
            gs.push(g);
            const bh = a.y - sh / 2 - 0.02; // two posts from the floor up to the slab
            if (bh > 0.05)
                for (const sx of [-1, 1])
                    posts.push(new THREE.BoxGeometry(0.07, bh, 0.07).translate(sx * sw * 0.32, -sh / 2 - 0.02 - bh / 2, -0.07).applyMatrix4(g.matrixWorld).toNonIndexed());
        });
        const baked = mergeSlabs(ctx, gs);
        scene.add(baked);
        merged.push(baked);
        baked.children.forEach((c) => { if (c.material.blending === THREE.AdditiveBlending)
            c.material.opacity = 0.5;
        else if (c.material.alphaTest > 0)
            c.material.color.setScalar(5); }); // lit roadside signs
        if (posts.length) {
            const pm = new THREE.Mesh(mergeGeometries(posts), kit.metal({ color: 0x1b1e23, roughness: 0.72, metalness: 0.6 }));
            scene.add(pm);
            merged.push(pm);
        }
    };
    layout();
    addEventListener("resize", layout);
    let measured = false;
    return {
        id: "path", scene, overlay, door, parallax: 0,
        pose: camAt,
        warmPoses: () => [0, 0.23, 0.39, 0.6, 0.9, 1].map(camAt),
        update(t, p, dt) {
            if (!measured && overlay.isConnected && cards[0].offsetHeight) {
                measured = true;
                layout();
            } // text heights are known once the overlay is mounted (phone window sizes)
            const still = reduced || dt === 0, mt = reduced ? 0 : t, s = sOf(p), cam = camAt(p);
            pc.fov = cam.fov;
            pc.aspect = innerWidth / Math.max(1, innerHeight);
            pc.position.set(...cam.pos);
            pc.lookAt(...cam.look);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            // lights follow the camera
            const [ax, az] = at(s + 7);
            key.target.position.set(ax, 0, az);
            key.position.set(ax - 12, 9, az + 5);
            fillL.position.set(cam.pos[0] + (ax - cam.pos[0]) * 0.6, 5, cam.pos[2] + (az - cam.pos[2]) * 0.6);
            const [bx2, bz2] = at(s + 4);
            road1.position.set(bx2, 0.35, bz2);
            road1.intensity = 1.6 * (reduced ? 1 : 0.92 + 0.08 * Math.sin(mt * 3.1));
            tPulse.offset.y = -mt * 0.9;
            // socket: blinking cursor, shrinks as the camera arrives
            const blink = reduced || Math.floor(mt * 1.8) % 3 !== 2 ? 1 : 0, shrink = 1 - sm(0.92, 0.97, p);
            cursor.scale.set(1, Math.max(0.001, shrink), 1);
            cursor.visible = shrink > 0.01;
            const on = blink * shrink;
            cursor.children[2].visible = cursor.children[3].visible = blink > 0.5;
            cursorPool.material.opacity = on * (0.8 + 0.2 * Math.sin(mt * 6));
            cursorLight.intensity = on * 5;
            // the current follows the camera
            const gk = 1 - sm(0.9, 0.98, p);
            stream.setPath(streamPts(s));
            stream.setPhase(0);
            stream.update(mt);
            thin(stream, 70000, gk);
            track.style.opacity = String(gk);
            // text: fully readable inside each hold, fades only while travelling
            fades.forEach((c, i) => { const o = 1 - smooth(HOLD, HOLD + 0.04, dist(p, i)); c.style.opacity = o.toFixed(3); c.style.visibility = o < 0.01 ? "hidden" : ""; c.setAttribute("aria-hidden", String(o < 0.5)); });
            fill.style.width = `${(clamp01(p / 0.9) * 100).toFixed(2)}%`;
            ticks.forEach((tk, i) => tk.classList.toggle("on", dist(p, i) < HOLD + 0.01));
            heading.style.opacity = String(1 - sm(0.9, 0.96, p));
            // windows: placed on their slabs; the flat window shows only while the camera is exactly at the stop, in transit the baked slab face carries the motion
            layer2.style.visibility = p > 0.88 ? "hidden" : "";
            for (let k = 0; k < 5; k++)
                q[k] = 1 - smooth(0.02, 0.6, Math.abs(s - SC[k]));
            demos.forEach((d, i) => {
                if (!vis[i])
                    return;
                placeWin(d.win.el, anchors[i], pc, { rest: R + 1e-3, fade: q[d.stage] });
                const x = st[i];
                if (still) {
                    if (x.u !== 1)
                        apply(i, 1, 0);
                    return;
                }
                const near = dist(p, d.stage) <= HOLD + 0.005;
                if (near && !x.near)
                    start(i);
                if (!near && dist(p, d.stage) > HOLD + 0.06 && (x.run || x.u !== 0)) {
                    x.run = false;
                    apply(i, 0, 0);
                }
                x.near = near;
                if (x.run) {
                    x.ct += dt;
                    const u = clamp01(x.ct / d.dur);
                    apply(i, u, x.ct);
                    if (u >= 1)
                        x.run = false;
                }
            });
        },
        dispose() {
            removeEventListener("resize", layout);
            demos.forEach((d) => unplaceWin(d.win.el));
            merged.forEach((g) => g.traverse((o) => o.geometry?.dispose?.()));
            scene.environment?.dispose?.();
            stream.dispose();
        },
    };
}
