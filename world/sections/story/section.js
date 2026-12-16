// story, "The Feature" (v6): inside the PC everything is software. One big slab carries the Curriculum Design Assistant window.
// Stop 1 "Before: hours" (a single caret fills the plan slowly), stop 2 "After: minutes" (typed prompt, four weeks cascade in). Then the stream pours into the door. Scroll p drives the camera only; the demo plays on its own clock.
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { OPTIONS } from "../../../shared/content.js";
import { clamp01, createSlab, h, placeWin, smooth, unplaceWin } from "../../win.js";
import { buildStory, CSS } from "./demos.js";
export const stops = [0.08, 0.4];
export const span = 3;
export const rest = stops[1];
const HOLD = 0.035, FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180), R = 4, D1 = 1.1, DOORZ = -12, FLOOR = -1.9;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, reduced = ctx.reducedMotion;
    const place = OPTIONS[1].places.find((x) => x.id === "story"), sp = OPTIONS[4].places.find((x) => x.id === "story");
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.blackN);
    scene.fog = new THREE.Fog(P.blackN, 8, 32);
    scene.add(new THREE.HemisphereLight(0xdfe5e8, 0x111217, 0.35));
    const key = new THREE.DirectionalLight(0xdfe5e8, 0.9);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const floor = kit.mirrorFloor(ctx.tier, { w: 34, d: 70, y: FLOOR, strength: 0.6 });
    floor.position.z = (10 + DOORZ - 4) / 2;
    scene.add(floor);
    // stream: enters from the near left, passes the slab, then pours around the slab into the door
    const path = [[7, -1.7, 9], [4, -1.8, 5], [2.2, -1.5, 2], [1.0, -0.3, -0.6], [0.6, 0.3, -1.6], [-0.4, 0.3, -4.5], [0.2, 0.1, -8], [0, 0, DOORZ + 0.3]];
    const grain = kit.grain({ count: 150000, unit: 3, viewDist: 6, period: 18, path });
    {
        const mt = grain.object.material, was = mt.vertexShader;
        mt.vertexShader = was.replace("step(aR.y, 0.1)", "step(aR.y, 0.012)");
        if (mt.vertexShader === was)
            console.warn("story: kit grain shader changed");
        mt.needsUpdate = true;
    } // red barely there
    scene.add(grain.object);
    const lv = [], seg2 = (a, b) => { lv.push(...a, ...b); }, ZA = 10, ZB = DOORZ - 6;
    for (let x = -16; x <= 16; x += 2)
        seg2([x, FLOOR + 0.004, ZA], [x, FLOOR + 0.004, ZB]);
    for (let z = ZA; z >= ZB; z -= 2)
        seg2([-16, FLOOR + 0.004, z], [16, FLOOR + 0.004, z]);
    for (let z = ZA - 1; z >= ZB; z -= 5) {
        const c = [[-9, FLOOR, z], [-9, 4.4, z], [9, 4.4, z], [9, FLOOR, z]];
        for (let k = 0; k < 4; k++)
            seg2(c[k], c[(k + 1) % 4]);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lv, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2e333b }));
    lines.layers.set(1);
    scene.add(lines);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    door.position.set(0, 0, DOORZ);
    door.renderOrder = 5;
    scene.add(door);
    const beams = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x6a727a, transparent: true, opacity: 0 }));
    beams.position.z = DOORZ;
    beams.layers.set(1);
    scene.add(beams);
    let slab = null, faceTex = null;
    // ---------- overlay: two text blocks (one column) and the window ----------
    const overlay = document.createElement("div"), style = document.createElement("style");
    style.textContent = CSS;
    const col = h("div", "st-col"), layer = h("div", "st-layer"), sents = place.text.split(". ").map((s, i, a) => (i < a.length - 1 ? s + "." : s));
    const b1 = h("article", "st-t"), b2 = h("article", "st-t");
    b1.append(h("p", "w-k", place.labels[0]), h("h2", "w-h", place.h), h("p", "w-p", sents[0]));
    b2.append(h("p", "w-k", place.labels[1]), h("h3", "w-h", sp.labels[5]), h("p", "w-p", sents.slice(1).join(" ")));
    const blocks = [b1, b2];
    col.append(b1, b2);
    const demo = buildStory();
    demo.win.el.style.zIndex = "5";
    layer.append(demo.win.el);
    overlay.append(style, col, layer);
    // ---------- demo clock: "before" loops from the moment the stop is reached, "after" runs once (about 4 s) then holds with ambient life ----------
    let mode = "before", ct = 0, u = 0;
    const enter = (m) => { mode = m; ct = 0; u = 0; if (m === "before")
        demo.before(0);
    else
        demo.after(0); };
    enter("before");
    demo.win.replay.addEventListener("click", () => { if (reduced) {
        mode = "after";
        u = 1;
        demo.after(1);
    }
    else
        enter(mode); });
    // ---------- layout + camera ----------
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.05, 80), anchor = new THREE.Vector3();
    let K1 = { pos: [0, 0, R], look: [0, 0, R - 10] }, K2 = K1, KE = { pos: [0, 0, DOORZ + D1], look: [0, 0, DOORZ - 10] };
    const layout = () => {
        const vw = innerWidth, vh = innerHeight, asp = vw / vh, stacked = vw <= 720 || asp < 1.1, pxU = vh / (2 * R * TAN), m = Math.max(48, 0.034 * vw), OFF = stacked ? 0 : 0.18;
        let cw, ch, cx, cy;
        if (stacked) {
            cw = vw - 32;
            ch = Math.min(vh * 0.52, cw * 1.08);
            cx = vw / 2;
            cy = vh - 16 - ch / 2;
        }
        else {
            cw = Math.min(Math.max(vw * 0.56, 560), 960, vw - 2 * m - 380 - OFF * pxU);
            ch = Math.min(vh * 0.7, cw * 0.58, vh - 120);
            cx = vw - m - cw / 2;
            cy = vh / 2 + 24;
        }
        overlay.classList.toggle("st-stacked", stacked);
        overlay.style.setProperty("--st-wh", ch + "px");
        demo.win.el.style.width = cw + "px";
        demo.win.el.style.height = ch + "px";
        anchor.set((cx - vw / 2) / pxU - OFF, -(cy - vh / 2) / pxU, 0);
        if (slab) {
            scene.remove(slab);
            slab.traverse((o) => o.geometry?.dispose?.());
            faceTex?.dispose();
        }
        slab = createSlab(ctx, { w: cw / pxU, h: ch / pxU, radius: 14 / pxU, bar: 48 / pxU, hang: 1.2, floorDrop: anchor.y - FLOOR });
        slab.position.copy(anchor);
        scene.add(slab);
        // baked face: the finished plan (title bar, prompt, four columns of cards), brighter than the generic skeleton so the slab reads as a lit screen
        faceTex = kit.canvasTexture(640, Math.round((640 * ch) / cw), (g, w, hh) => {
            const bar = (48 / cw) * w, rr = (x, y, ww, hg, c, q = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, ww, hg, q); g.fill(); };
            g.save();
            g.beginPath();
            g.roundRect(0, 0, w, hh, (14 / cw) * w);
            g.clip();
            g.fillStyle = "#1a1d24";
            g.fillRect(0, 0, w, hh);
            g.fillStyle = "#2a2f3a";
            g.fillRect(0, 0, w, bar);
            rr(16, bar / 2 - 5, w * 0.3, 10, "rgba(223,229,232,0.7)");
            rr(w - 16 - w * 0.12, bar / 2 - 8, w * 0.12, 16, "rgba(223,229,232,0.22)", 8);
            rr(14, bar + 12, w - 28, (hh - bar) * 0.14, "rgba(223,229,232,0.08)", 6);
            rr(26, bar + 12 + (hh - bar) * 0.07 - 4, (w - 28) * 0.62, 8, "rgba(223,229,232,0.5)");
            const gap = 10, cwid = (w - 28 - gap * 3) / 4, top = bar + 12 + (hh - bar) * 0.14 + 16, ch2 = (hh - top - 14 - 3 * 8) / 4;
            for (let c = 0; c < 4; c++) {
                const x = 14 + c * (cwid + gap);
                rr(x, top - 12, cwid * 0.4, 6, "rgba(223,229,232,0.6)");
                for (let i = 0; i < 4; i++) {
                    const y = top + 4 + i * (ch2 + 8) - 2;
                    rr(x, y, cwid, ch2 - 6, "rgba(223,229,232,0.17)", 5);
                    rr(x + 10, y + (ch2 - 6) * 0.33, cwid * 0.5, 7, "rgba(223,229,232,0.62)");
                    rr(x + 10, y + (ch2 - 6) * 0.62, cwid * 0.72, 7, "rgba(223,229,232,0.4)");
                }
            }
            g.restore();
        }, { srgb: true });
        const fm = slab.getObjectByName("face").material;
        fm.map = faceTex;
        fm.needsUpdate = true;
        slab.getObjectByName("pool").material.opacity = 0.95;
        K1 = { pos: [-OFF, 0, R], look: [-OFF, 0, R - 10] };
        K2 = { pos: [0, 0, R], look: [0, 0, R - 10] };
        const hH = D1 * TAN, hW = hH * asp, W = 2 * hW * 1.03, H = 2 * hH * 1.03, t = 0.05;
        door.scale.set(W, H, 1);
        const bg = [[0, H / 2 + t / 2, W + 2 * t, t], [0, -H / 2 - t / 2, W + 2 * t, t], [-W / 2 - t / 2, 0, t, H], [W / 2 + t / 2, 0, t, H]].map(([x, y, w, hh]) => new THREE.BoxGeometry(w, hh, 0.06).translate(x, y, 0).toNonIndexed());
        beams.geometry.dispose();
        beams.geometry = mergeGeometries(bg);
    };
    layout();
    addEventListener("resize", layout);
    const s1 = stops[0], s2 = stops[1];
    /** pos, look, arc (0 at every stop; > 0 while the camera yaws, so the flat window gives way to the slab face) */
    const cam = (p) => {
        const at = (k) => ({ pos: k.pos, look: k.look, arc: 0 });
        if (p <= s1 + HOLD)
            return at(K1);
        if (p <= s2 - HOLD) {
            const e = ease(clamp01((p - s1 - HOLD) / (s2 - s1 - 2 * HOLD)));
            return { pos: mix(K1.pos, K2.pos, e), look: mix(K1.look, K2.look, e), arc: 0 };
        }
        if (p <= s2 + HOLD)
            return at(K2);
        const k = clamp01((p - s2 - HOLD) / (1 - s2 - HOLD)), e = ease(k), a = Math.sin(Math.PI * k), pos = mix(K2.pos, KE.pos, e), look = mix(K2.look, KE.look, e);
        pos[0] += -3.4 * a;
        look[0] += 1.2 * a;
        return { pos, look, arc: smooth(0, 0.12, k) };
    };
    const pose = (p) => {
        const c = cam(p), d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
        return { pos: c.pos, look: c.look, fov: FOV, focus: p < s2 + HOLD ? Math.min(d, c.pos[2] + 1, R + 6) : Math.max(1, Math.min(R + 2, c.pos[2] - DOORZ)), aperture: 10 };
    };
    const dist = (p, i) => (i === 0 && p < stops[0] ? 0 : Math.abs(p - stops[i]));
    return {
        id: "story", scene, overlay, door, parallax: 0,
        pose,
        warmPoses: () => [0, stops[1], 0.6, 0.85, 1].map(pose),
        update(t, p, dt) {
            const still = reduced || dt === 0, m = reduced ? 0 : t, c = cam(p), q = 1 - smooth(0.04, 0.35, c.arc);
            pc.fov = FOV;
            pc.aspect = innerWidth / Math.max(1, innerHeight);
            pc.position.set(...c.pos);
            pc.lookAt(c.look[0], c.look[1], c.look[2]);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            grain.update(m);
            grain.object.material.uniforms.uFade.value = 1 - smooth(0.9, 0.995, p);
            beams.material.opacity = smooth(s2 + 0.08, s2 + 0.3, p);
            beams.visible = beams.material.opacity > 0.01;
            // text: fully readable inside each hold (never waits for the grains), fades only while travelling
            blocks.forEach((b, i) => {
                const o = 1 - smooth(HOLD, HOLD + 0.04, dist(p, i));
                b.style.opacity = o.toFixed(3);
                b.style.visibility = o < 0.01 ? "hidden" : "";
                b.setAttribute("aria-hidden", String(o < 0.5));
            });
            layer.style.opacity = smooth(0, 0.06, p).toFixed(3);
            layer.style.visibility = p > 0.9 ? "hidden" : "";
            placeWin(demo.win.el, anchor, pc, { rest: R, fade: q });
            const want = p >= s2 - HOLD - 0.005 ? "after" : "before";
            if (still) {
                if (reduced && want === "before")
                    demo.still();
                else if (want === "after")
                    demo.after(1);
                else
                    demo.before(0);
                mode = want;
                u = want === "after" ? 1 : 0;
                return;
            }
            if (want !== mode)
                enter(want);
            ct += dt;
            if (mode === "before")
                demo.before(ct);
            else if (u < 1) {
                u = clamp01(ct / demo.dur);
                demo.after(u);
            }
        },
        dispose() {
            removeEventListener("resize", layout);
            unplaceWin(demo.win.el);
            slab?.traverse((o) => o.geometry?.dispose?.());
            beams.geometry.dispose();
            grain.dispose();
        },
    };
}
