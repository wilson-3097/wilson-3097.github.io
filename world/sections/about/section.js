// about, "The Products" (v6): inside the PC everything is software. Four slabs hang in a shallow arc around the viewer like a wall of monitors; each is a crisp HTML window
// running a small demo of what the product does. The camera turns and pushes in to one slab at a time (square-on, DOM window at scale 1); the data stream threads behind the wall into the door.
// Scroll p drives the camera only. Each demo plays on its own clock when its stop arrives. Text comes only from shared/content.ts and ../../copy.ts.
import { sentenceFor } from "../../copy.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FACTS, OPTIONS, OWN_CARDS } from "../../../shared/content.js";
import { clamp01, createSlab, h, mergeSlabs, placeWin, smooth, unplaceWin } from "../../win.js";
import { CSS } from "./css.js";
import { buildDemos, drawFace } from "./demos.js";
// stops: intro, then the four products. HOLD = half-width of the window where nothing moves.
export const stops = [0.04, 0.2, 0.36, 0.52, 0.68];
export const span = 6;
export const rest = stops[1];
const HOLD = 0.03, FOV = 40, FI = 62, TAN = Math.tan((FOV / 2) * Math.PI / 180), TANI = Math.tan((FI / 2) * Math.PI / 180), R = 3;
const TH = [-0.4, -0.133, 0.133, 0.4], TD = 0.67; // slab angles around the arc centre; the door ends the wall
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, reduced = ctx.reducedMotion;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.blackN);
    scene.fog = new THREE.Fog(P.blackN, 7, 34);
    scene.add(new THREE.HemisphereLight(0xdfe5e8, 0x111217, 0.35));
    const key = new THREE.DirectionalLight(0xdfe5e8, 0.9);
    key.position.set(-4, 5, 6);
    scene.add(key);
    // ---------- overlay: heading + lede + facts, four product blocks (one column), four windows ----------
    const overlay = document.createElement("div"), style = document.createElement("style");
    style.textContent = CSS;
    overlay.append(style);
    overlay.classList.toggle("ab-rm", reduced);
    const col = h("div", "ab-col"), layer = h("div", "ab-layer");
    const place = OPTIONS[1].places.find((x) => x.id === "own");
    const intro = h("article", "ab-t"), fl = h("ul", "w-facts");
    FACTS.forEach((f) => fl.append(h("li", "", f)));
    intro.append(h("h2", "w-h", place.h ?? ""), h("p", "w-p", place.lede ?? ""), fl);
    const blocks = [intro, ...OWN_CARDS.map((c) => {
            const b = h("article", "ab-t"), ul = h("ul", "w-facts"), big = h("p", "ab-big"), m = /^(\d+%)\s+(.*)$/.exec(c.chips[0]);
            c.chips.forEach((x, i) => { if (!(m && c.id === "cda" && !i))
                ul.append(h("li", "", x)); }); // the lead stat of the first product becomes the figure, not a chip
            if (m && c.id === "cda")
                big.append(h("span", "ab-n", m[1]), h("span", "ab-nu", m[2]));
            else
                big.hidden = true;
            b.append(h("p", "w-k", c.kicker), h("h3", "w-h", c.title), big, h("p", "w-p", sentenceFor(c.id, c.sentence)), ul);
            return b;
        })];
    col.append(...blocks);
    const demos = buildDemos();
    demos.forEach((d, i) => { d.win.el.style.zIndex = String(9 - i); layer.append(d.win.el); });
    overlay.append(col, layer);
    // ---------- demo clocks ----------
    const st = demos.map(() => ({ near: false, run: false, ct: 0, u: 0 }));
    const apply = (i, u, ct) => { demos[i].set(u, ct); demos[i].win.el.classList.toggle("fin", u >= 1); st[i].u = u; };
    const start = (i) => { const s = st[i]; s.ct = 0; s.run = true; apply(i, 0, 0); };
    demos.forEach((d, i) => { apply(i, 0, 0); d.win.replay.addEventListener("click", () => { if (reduced)
        apply(i, 1, 0);
    else
        start(i); }); });
    // ---------- geometry (cached; recomputed on resize). Everything scales with the slab width w, so phone and desktop share one shape. ----------
    // Two staggered rows (even slabs high, odd low) so that, at every product stop, the neighbours sit above or below the text column, never behind it. The door ends the wall on the right.
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.05, 120);
    const anchors = demos.map(() => new THREE.Vector3()), labs = OWN_CARDS.map((c) => { const e = h("span", "ab-lab", c.title); e.setAttribute("aria-hidden", "true"); layer.append(e); return e; }), labT = labs.map(() => "");
    let S = [], Rc = 7, slabH = 1, doorZ = -7, atlas = null;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    door.renderOrder = 5;
    scene.add(door);
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85, metalness: 0.1 }), beams = new THREE.Mesh(new THREE.BufferGeometry(), beamMat);
    beams.layers.set(1);
    scene.add(beams);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x2e333b }));
    lines.layers.set(1);
    scene.add(lines);
    const floor = kit.mirrorFloor(ctx.tier, { w: 90, d: 90, y: -2, strength: 0.7 });
    scene.add(floor);
    const slabs = [];
    const g0 = (() => { const vw = innerWidth, vh = innerHeight, st0 = vw <= 900 || vw / vh < 1.1, cw0 = st0 ? vw - 16 : Math.min(Math.max(vw * 0.56, 560), 960, vw - 96 - 380); return { w: cw0 * 2 * R * TAN / vh }; })();
    const grain = kit.grain({ count: 160000, unit: 0.25 * g0.w, viewDist: 1.2, period: 16, path: [[0, 0, 0], [1, 0, 0]] });
    const gm = grain.object.material;
    gm.vertexShader = gm.vertexShader.replace("step(aR.y, 0.1)", "step(aR.y, 0.025)");
    gm.needsUpdate = true; // a few red grains, not one in ten
    scene.add(grain.object);
    const layout = () => {
        const vw = innerWidth, vh = innerHeight, A = vw / vh, stacked = vw <= 900 || A < 1.1, pxU = vh / (2 * R * TAN), m = 48;
        let cw_, ch, cx, cy;
        if (stacked) {
            cw_ = vw - 16;
            ch = Math.max(Math.min(vh * 0.5, cw_ * 1.1), Math.min(vh * 0.5, 400));
            cx = vw / 2;
            cy = vh - 8 - ch / 2;
        }
        else {
            cw_ = Math.min(Math.max(vw * 0.56, 560), 960, vw - 2 * m - 380);
            ch = Math.min(vh * 0.7, cw_ * 0.58, vh - 120);
            cx = vw - m - cw_ / 2;
            cy = vh / 2 + 24;
        }
        overlay.classList.toggle("ab-stacked", stacked);
        overlay.style.setProperty("--ab-wh", ch + "px");
        demos.forEach((d) => { d.win.el.style.width = cw_ + "px"; d.win.el.style.height = ch + "px"; });
        const w = cw_ / pxU, hh = ch / pxU, offX = (cx - vw / 2) / pxU, offY = -(cy - vh / 2) / pxU;
        Rc = 3.2 * w;
        doorZ = -Rc * Math.cos(TD);
        slabH = hh;
        const YU = (stacked ? 1.25 : 0.62) * hh, yv = [YU, -YU, YU, -YU], floorY = -(YU + 0.5 * hh + 0.6 * w); // phone: rows far apart, so the neighbour above never sits behind the text on top
        floor.position.set(0, floorY, -Rc * 0.3);
        // slabs on the arc, each yawed to face the centre; faces baked from each product's finished layout (one atlas, one texture)
        slabs.forEach((g) => { scene.remove(g); g.traverse((o) => o.geometry?.dispose?.()); });
        slabs.length = 0;
        atlas?.dispose?.();
        const fw = 640, fh = Math.round(fw * hh / w), k = fw / w;
        atlas = kit.canvasTexture(fw * 4, fh, (g) => { for (let i = 0; i < 4; i++)
            drawFace(g, i, fw, fh, 14 / pxU * k, 48 / pxU * k); }, { srgb: true });
        const faceMat = new THREE.MeshBasicMaterial({ map: atlas, transparent: true, alphaTest: 0.5 });
        const gs = demos.map((_, i) => {
            const g = createSlab(ctx, { w, h: hh, radius: 14 / pxU, bar: 48 / pxU, hang: yv[i] > 0 ? 0.5 * w : 0.15 * w, floorDrop: yv[i] - floorY });
            const fm = g.getObjectByName("face"), uv = fm.geometry.attributes.uv;
            for (let j = 0; j < uv.count; j++)
                uv.setX(j, (uv.getX(j) + i) / 4);
            fm.material.dispose();
            fm.material = faceMat;
            g.position.set(Rc * Math.sin(TH[i]), yv[i], -Rc * Math.cos(TH[i]));
            g.rotation.y = -TH[i];
            anchors[i].copy(g.position);
            return g;
        });
        const baked = mergeSlabs(ctx, gs);
        scene.add(baked);
        slabs.push(baked);
        // door: a framed port with depth at the right end of the wall; at pose(1) the camera is D1 in front of it and it fills the view
        const D1 = w / (2 * TAN * A * 1.03), hH = D1 * TAN, hW = hH * A, W = 2 * hW * 1.03, H = 2 * hH * 1.03, t = 0.05 * w / 2, DT = 0.8 * w;
        const yD = Math.max(YU, H / 2 - YU + 0.64 * hh), dp = [Rc * Math.sin(TD), yD, -Rc * Math.cos(TD)];
        door.position.set(dp[0], dp[1], dp[2]);
        door.rotation.y = -TD;
        door.scale.set(W, H, 1);
        beams.position.set(dp[0], dp[1], dp[2]);
        beams.rotation.y = -TD;
        const bg = [[0, H / 2 + t / 2, W + 2 * t, t], [0, -H / 2 - t / 2, W + 2 * t, t], [-W / 2 - t / 2, 0, t, H], [W / 2 + t / 2, 0, t, H]].map(([x, y, bw, bh]) => new THREE.BoxGeometry(bw, bh, DT).translate(x, y, -DT / 2).toNonIndexed());
        beams.geometry.dispose();
        beams.geometry = mergeGeometries(bg);
        // quiet polar grid on the floor
        const lv = [], fy = floorY + 0.004, push = (a, b) => { lv.push(...a, ...b); };
        for (const rr of [0.45, 0.7, 1, 1.3, 1.7, 2.2, 2.9])
            for (let q = 0; q < 72; q++) {
                const a0 = (q / 72) * Math.PI * 2, a1 = ((q + 1) / 72) * Math.PI * 2;
                push([rr * Rc * Math.sin(a0), fy, -rr * Rc * Math.cos(a0)], [rr * Rc * Math.sin(a1), fy, -rr * Rc * Math.cos(a1)]);
            }
        for (let q = 0; q < 32; q++) {
            const a = (q / 32) * Math.PI * 2, sn = Math.sin(a), c = -Math.cos(a);
            push([0.3 * Rc * sn, fy, 0.3 * Rc * c], [2.9 * Rc * sn, fy, 2.9 * Rc * c]);
        }
        lines.geometry.dispose();
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(lv, 3));
        lines.geometry = lg;
        // the data stream: one smooth ribbon, low along the wall (under the slabs, behind their plane), past the four slabs in order, then up into the door
        const yb = floorY + 0.12 * w;
        const path = Array.from({ length: 12 }, (_, q) => {
            const u = q / 11, e = smooth(0.9, 1, u), th = lerp(-1.2, TD, u), rad = lerp(0.85 * Rc, Rc + 0.45 * w, smooth(0, 0.3, u)) * (1 - e) + Rc * e, y = lerp(yb + 0.08 * w * Math.sin(u * 7), yD, e);
            return [rad * Math.sin(th), y, -rad * Math.cos(th)];
        });
        grain.setPath(path);
        // camera states: 0 intro, 1..4 one per slab (square-on), 5 end at the door
        const fr = stacked ? 0.94 : 0.66, tanH = TANI * A, wall = 1.9 * w, depth = wall / (fr * tanH), cz = -0.85 * Rc + depth, wx = 0.28 * w;
        S = [{ x: wx + (stacked ? 0 : -0.32 * tanH * depth), y: stacked ? 0.36 * TANI * depth : 0.04 * TANI * depth, z: cz, psi: 0, fov: FI, focus: depth, arc: 1 }];
        TH.forEach((th, i) => {
            const fx = Math.sin(th), fz = -Math.cos(th), rx = Math.cos(th), rz = Math.sin(th), d = R - 1e-4;
            S.push({ x: Rc * Math.sin(th) - fx * d - rx * offX, y: yv[i] - offY, z: -Rc * Math.cos(th) - fz * d - rz * offX, psi: th, fov: FOV, focus: R, arc: 0 });
        });
        S.push({ x: dp[0] - Math.sin(TD) * D1, y: yD, z: dp[2] + Math.cos(TD) * D1, psi: TD, fov: FOV, focus: Math.max(1, D1), arc: 0 });
        scene.fog.near = Math.max(7, depth * 0.8);
        scene.fog.far = Math.max(34, depth * 3.4);
        labs.forEach((l, i) => { const dd = Math.hypot(anchors[i].x - S[0].x, anchors[i].y - S[0].y, anchors[i].z - S[0].z); l.style.maxWidth = Math.round((w / dd) * vh / (2 * TANI) * 1.3) + "px"; l.style.fontSize = stacked ? "9.5px" : "12.5px"; });
    };
    layout();
    addEventListener("resize", layout);
    /** camera at local progress p: holds at each stop, eased legs between them, with a pull-back and a sideways swing in transit */
    const camAt = (p) => {
        const leg = (a, b, k, pull) => {
            const e = ease(clamp01(k)), s = Math.sin(Math.PI * clamp01(k)), psi = lerp(a.psi, b.psi, e), px = Math.sin(psi) * pull * s, pz = -Math.cos(psi) * pull * s;
            return { x: lerp(a.x, b.x, e) - px, y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e) - pz, psi, fov: lerp(a.fov, b.fov, e), focus: lerp(a.focus, b.focus, e) + pull * s, arc: Math.max(lerp(a.arc, b.arc, e), pull ? s : 0) };
        };
        for (let i = 0; i < 4; i++) {
            if (p <= stops[i] + HOLD)
                return S[i];
            if (p <= stops[i + 1] - HOLD)
                return leg(S[i], S[i + 1], (p - stops[i] - HOLD) / (stops[i + 1] - stops[i] - 2 * HOLD), i ? 0.9 * R : 0);
        }
        return p <= stops[4] + HOLD ? S[4] : leg(S[4], S[5], (p - stops[4] - HOLD) / (1 - stops[4] - HOLD), 0.6 * R);
    };
    const look = (c) => [c.x + Math.sin(c.psi) * 10, c.y, c.z - Math.cos(c.psi) * 10];
    const pose = (p) => { const c = camAt(p); return { pos: [c.x, c.y, c.z], look: look(c), fov: c.fov, focus: c.focus, aperture: 10 }; };
    const dist = (p, i) => (i === 0 && p < stops[0] ? 0 : Math.abs(p - stops[i]));
    return {
        id: "about", scene, overlay, door, parallax: 0,
        pose,
        warmPoses: () => [0, ...stops.slice(1), 0.85, 1].map(pose),
        update(t, p, dt) {
            const still = reduced || dt === 0, m = reduced ? 0 : t;
            const c = camAt(p), q = 1 - smooth(0.02, 0.2, c.arc); // the flat window only shows when the camera is square-on; in transit the slab face carries it
            pc.fov = c.fov;
            pc.aspect = innerWidth / Math.max(1, innerHeight);
            pc.position.set(c.x, c.y, c.z);
            const l = look(c);
            pc.lookAt(l[0], l[1], l[2]);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            const dk = smooth(0.62, 0.88, p);
            beamMat.color.setRGB(lerp(0.08, 0.2, dk), lerp(0.09, 0.21, dk), lerp(0.1, 0.23, dk)); // the port wakes only when the camera heads for it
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
            // windows: placed from their anchors, shown only on their own stop; demos on their own clocks
            layer.style.opacity = smooth(0, 0.06, p).toFixed(3);
            layer.style.visibility = p > 0.9 ? "hidden" : "";
            labs.forEach((l, i) => {
                const sy = i % 2 ? -1 : 1, a = anchors[i], me = pc.matrixWorldInverse.elements, P = pc.projectionMatrix.elements, y = a.y + sy * slabH / 2;
                const vx = me[0] * a.x + me[4] * y + me[8] * a.z + me[12], vy = me[1] * a.x + me[5] * y + me[9] * a.z + me[13], dz = -(me[2] * a.x + me[6] * y + me[10] * a.z + me[14]);
                const op = dz < 0.1 ? 0 : smooth(0.5, 0.9, c.arc) * smooth(0, 0.06, p);
                if (op < 0.01) {
                    if (l.style.visibility !== "hidden")
                        l.style.visibility = "hidden";
                    return;
                }
                const tr = `translate3d(${((P[0] * vx / dz * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-(P[5] * vy / dz) * 0.5 + 0.5) * innerHeight + sy * -6).toFixed(1)}px,0) translate(-50%,${sy > 0 ? "-100%" : "0"})`;
                if (tr !== labT[i]) {
                    labT[i] = tr;
                    l.style.transform = tr;
                }
                l.style.opacity = op.toFixed(3);
                l.style.visibility = "visible";
            });
            demos.forEach((d, i) => {
                placeWin(d.win.el, anchors[i], pc, { rest: R, fade: q * (1 - smooth(HOLD + 0.01, HOLD + 0.05, dist(p, i + 1))) });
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
            atlas?.dispose?.();
            beamMat.dispose();
            beams.geometry.dispose();
            lines.geometry.dispose();
            grain.dispose();
        },
    };
}
