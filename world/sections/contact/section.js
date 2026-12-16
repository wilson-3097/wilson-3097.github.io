// contact, "New message" (v5): the last room. The stream that started at the hero's PC tower arrives and pours into the top edge of one large slab, a mail composer
// window (composer.ts) where the message types itself. After it, the stream carries on toward the door: the back of the monitor glass, a tall lit rectangle with a
// framed bevel. One more scroll lifts the camera and rides it out to the glass; the engine shows the hero in the door and wraps the page to the top.
// Scroll p drives the camera only; the window plays on its own clock when the stop arrives. Text comes only from shared/content.ts.
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CONTACT, PROFILE } from "../../../shared/content.js";
import { clamp01, createSlab, h, placeWin, smooth, unplaceWin } from "../../win.js";
import { buildComposer, CSS } from "./composer.js";
export const span = 4;
export const stops = [0.32];
export const rest = stops[0];
const S = stops[0], HOLD = 0.05, FOV = 40, TAN = Math.tan((FOV / 2) * Math.PI / 180), R = 4, DOORZ = -14, FLOOR = -1.9, CEIL = 3.4, DEND = 6.2, HD = 11;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const ZEND = DOORZ + DEND;
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, reduced = ctx.reducedMotion;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.blackN);
    scene.fog = new THREE.Fog(P.blackN, 8, 40);
    scene.add(new THREE.HemisphereLight(0xdfe5e8, 0x111217, 0.35));
    const key = new THREE.DirectionalLight(0xdfe5e8, 0.9);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const floor = kit.mirrorFloor(ctx.tier, { w: 40, d: 70, y: FLOOR, strength: 0.6 });
    floor.position.z = (10 + DOORZ - 4) / 2;
    scene.add(floor);
    // quiet grid, ribs fading into fog, long rails (the CEIL one carries the slab)
    const lv = [], seg2 = (a, b) => { lv.push(...a, ...b); }, ZA = 10, ZB = DOORZ - 4;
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
    // ---------- the door: the back of the monitor glass. A tall lit pane (soft vertical light, drawn once), a halo behind it, a framed bevel. The engine paints the hero into it. ----------
    const glassTex = kit.canvasTexture(256, 512, (g, w, hh) => {
        const v = g.createLinearGradient(0, 0, 0, hh);
        v.addColorStop(0, "#222326");
        v.addColorStop(0.5, "#5c5d61");
        v.addColorStop(1, "#2c2d30");
        g.fillStyle = v;
        g.fillRect(0, 0, w, hh);
        // the screen's content seen from behind: mirrored skeleton rows (sidebar, gutter, code), very low contrast
        let a = 7;
        const rnd = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
        g.fillStyle = "#fff";
        g.globalAlpha = 0.05;
        g.fillRect(0, 0, w, 14);
        for (let i = 0; i < 26; i++) {
            const y = 36 + i * 17;
            g.globalAlpha = 0.028;
            g.fillRect(w - 14 - (30 + (i % 3) * 14), y, 30 + (i % 3) * 14, 5);
            let x = w - 80 - Math.floor(rnd() * 3) * 16;
            for (let k = 0; k < 3; k++) {
                const ww = 14 + rnd() * 60;
                g.globalAlpha = k ? 0.025 : 0.04;
                g.fillRect(x - ww, y, ww, 6);
                x -= ww + 8;
                if (x < 14)
                    break;
            }
        }
        g.globalAlpha = 1;
        const e = g.createRadialGradient(w / 2, hh / 2, w * 0.15, w / 2, hh / 2, hh * 0.62);
        e.addColorStop(0, "rgba(17,18,23,0)");
        e.addColorStop(1, "rgba(17,18,23,0.72)");
        g.fillStyle = e;
        g.fillRect(0, 0, w, hh);
    }, { srgb: true });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glassTex, fog: false, side: THREE.DoubleSide }));
    door.renderOrder = 3;
    scene.add(door);
    const haloTex = kit.canvasTexture(256, 256, (g, w, hh) => {
        const gr = g.createRadialGradient(w / 2, hh / 2, 4, w / 2, hh / 2, w / 2);
        gr.addColorStop(0, "rgba(223,229,232,0.30)");
        gr.addColorStop(0.5, "rgba(223,229,232,0.08)");
        gr.addColorStop(1, "rgba(223,229,232,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, hh);
    }, { srgb: true });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.9 }));
    halo.renderOrder = 1;
    halo.layers.set(1);
    scene.add(halo);
    const frame = new THREE.Mesh(new THREE.BufferGeometry(), kit.metal({ color: 0x2b2c2f, roughness: 0.5, metalness: 0.7 }));
    scene.add(frame);
    const rim = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xdfe5e8, transparent: true, opacity: 0.2, fog: false }));
    rim.layers.set(1);
    scene.add(rim);
    // ---------- the stream: one ribbon pours into the slab's top edge, a second leaves it toward the door (paths set in layout) ----------
    const seed = [[0, 0, 4], [0, 0, 0]];
    const gIn = kit.grain({ count: 80000, unit: 5, viewDist: 6, period: 14, path: seed }), gOut = kit.grain({ count: 40000, unit: 6, viewDist: 6, period: 14, path: seed });
    const patch = (g, name) => {
        const mt = g.object.material;
        let v = mt.vertexShader;
        for (const [a, b] of [["uniform float uT, uPhase,", "uniform vec3 uLand; uniform float uLR; uniform float uT, uPhase,"], ["step(aR.y, 0.1)", "step(aR.y, 0.04)"], ["vA = uFade * vis *", "vA = uFade * vis * clamp(length(pos - uLand) / uLR, 0.0, 1.0) * (1.3 - lr) *"]]) {
            if (!v.includes(a))
                console.warn("contact: kit grain shader changed, " + name + " patch skipped");
            v = v.replace(a, b);
        }
        mt.vertexShader = v;
        mt.uniforms.uLand = { value: new THREE.Vector3(0, -99, 0) };
        mt.uniforms.uLR = { value: 0.8 };
        mt.needsUpdate = true;
    };
    patch(gIn, "in");
    patch(gOut, "out");
    scene.add(gIn.object, gOut.object);
    let rods = null;
    // ---------- overlay: heading + signature column, the window ----------
    const overlay = document.createElement("div"), style = document.createElement("style");
    style.textContent = CSS;
    const col = h("div", "ct-col"), layer = h("div", "ct-layer"), live = h("span", "ct-live");
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    const sig = h("div", "ct-sig");
    sig.append(h("p", "ct-name", PROFILE.name), h("p", "ct-role", PROFILE.role), h("p", "ct-loc", CONTACT.location));
    const back = h("button", "ct-back", "Back to top");
    back.type = "button";
    col.append(h("h2", "ct-h", CONTACT.heading), sig);
    const cmp = buildComposer();
    cmp.win.el.style.zIndex = "5";
    layer.append(cmp.win.el);
    overlay.append(style, col, layer, live);
    if (reduced) { // no loop without motion: the way back to the desk is a button
        back.addEventListener("click", () => { if (window.dispatchEvent(new CustomEvent("world:goto", { detail: { id: "hero", p: 0 }, cancelable: true })))
            scrollTo({ top: 0, behavior: "auto" }); });
        col.append(back);
    }
    // copy: clipboard, or select the text when the API is missing; success is a colour change plus a drawn tick
    const btn = cmp.copyBtn, lab = btn.querySelector(".w-cl");
    let doneT = 0, lt = 0;
    const setLabel = (txt) => { lab.classList.add("swap"); clearTimeout(lt); lt = window.setTimeout(() => { lab.textContent = txt; lab.classList.remove("swap"); }, reduced ? 0 : 150); };
    const selectAddr = () => { const rg = document.createRange(); rg.selectNodeContents(cmp.addr); const sel = getSelection(); sel?.removeAllRanges(); sel?.addRange(rg); try {
        return document.execCommand("copy");
    }
    catch {
        return false;
    } };
    btn.addEventListener("click", async () => {
        let ok = false;
        try {
            await navigator.clipboard.writeText(CONTACT.labels.email);
            ok = true;
        }
        catch {
            ok = selectAddr();
        }
        clearTimeout(doneT);
        if (!ok) {
            live.textContent = "E-mail address selected";
            return;
        }
        setLabel("Copied");
        btn.classList.add("done");
        live.textContent = "E-mail address copied";
        doneT = window.setTimeout(() => { setLabel("Copy"); btn.classList.remove("done"); live.textContent = ""; }, 1800);
    });
    // ---------- layout (cached; recomputed on resize) ----------
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.05, 80), anchor = new THREE.Vector3();
    let stacked = false, slab = null, faceTex = null, K0 = { pos: [0, 0, R], look: [0, 0, R - 10] }, doorX = 2.2, zEnd = ZEND;
    const layout = () => {
        const vw = innerWidth, vh = innerHeight, asp = vw / vh, pxU = vh / (2 * R * TAN), m = Math.max(48, 0.034 * vw);
        stacked = vw <= 900 || asp < 1.1;
        let cw, ch, cx, cy;
        if (stacked) {
            cw = vw - 16;
            ch = Math.min(vh * 0.6, 500);
            cx = vw / 2;
            cy = vh - 8 - ch / 2;
        }
        else {
            cw = Math.min(Math.max(vw * 0.6, 600), 980, vw - 2 * m - 380);
            ch = Math.min(vh * 0.66, cw * 0.58, vh - 150);
            cx = vw - m - cw / 2;
            cy = vh / 2 + 40;
        }
        overlay.classList.toggle("ct-stacked", stacked);
        overlay.style.setProperty("--ct-wh", ch + "px");
        cmp.win.el.style.width = cw + "px";
        cmp.win.el.style.height = ch + "px";
        const ww = cw / pxU, wh = ch / pxU;
        anchor.set((cx - vw / 2) / pxU, -(cy - vh / 2) / pxU, 0);
        if (slab) {
            scene.remove(slab);
            slab.traverse((o) => o.geometry?.dispose?.());
            faceTex?.dispose();
        }
        slab = createSlab(ctx, { w: ww, h: wh, radius: 14 / pxU, bar: 48 / pxU, hang: 0.001, floorDrop: anchor.y - FLOOR });
        slab.position.copy(anchor);
        scene.add(slab);
        // the hanger rods: both on the far-left side, so the incoming stream (landing mid-edge from the right) never crosses one
        if (rods) {
            scene.remove(rods);
            rods.geometry.dispose();
        }
        const T0 = anchor.y + wh / 2, rl = CEIL - T0;
        rods = new THREE.Mesh(mergeGeometries([-0.37, -0.17].map((f) => new THREE.BoxGeometry(0.014, rl, 0.014).translate(anchor.x + f * ww, T0 + rl / 2, -0.06).toNonIndexed())), kit.metal({ color: 0x1b1e23, roughness: 0.72, metalness: 0.6 }));
        rods.layers.set(1);
        scene.add(rods);
        // baked face (transit and the portal entry frame): the finished message window
        faceTex = kit.canvasTexture(640, Math.round((640 * ch) / cw), (g, w, hh) => {
            const k = w / cw, bar = 48 * k, rr = (x, y, ww_, hg, c, q = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, ww_, hg, q); g.fill(); };
            g.save();
            g.beginPath();
            g.roundRect(0, 0, w, hh, 14 * k);
            g.clip();
            g.fillStyle = "#14161c";
            g.fillRect(0, 0, w, hh);
            g.fillStyle = "#1b1e25";
            g.fillRect(0, 0, w, bar);
            rr(16, bar / 2 - 5, w * 0.13, 10, "rgba(223,229,232,0.7)");
            const px = 28 * k, row1 = bar + 32 * k, ln = "rgba(223,229,232,0.12)";
            rr(px, row1 - 4, 40 * k, 8, "rgba(223,229,232,0.22)");
            g.strokeStyle = "rgba(223,229,232,0.2)";
            g.lineWidth = 1.5;
            g.beginPath();
            g.roundRect(px + 58 * k, row1 - 24 * k, 250 * k, 48 * k, 10 * k);
            g.stroke();
            rr(px + 74 * k, row1 - 4, 150 * k, 8, "rgba(223,229,232,0.7)");
            rr(px + 236 * k, row1 - 14 * k, 60 * k, 28 * k, "rgba(223,229,232,0.2)", 7);
            g.fillStyle = ln;
            g.fillRect(px - 8 * k, row1 + 32 * k, w - 2 * px + 16 * k, 1);
            rr(px, row1 + 64 * k, 56 * k, 8, "rgba(223,229,232,0.2)");
            rr(px + 76 * k, row1 + 64 * k, w * 0.3, 8, "rgba(223,229,232,0.13)");
            g.fillRect(px - 8 * k, row1 + 92 * k, w - 2 * px + 16 * k, 1);
            const ty = row1 + 128 * k, lh = 40 * k;
            [0.82, 0.72, 0.4].forEach((f, i) => rr(px, ty + i * lh, (w - 2 * px) * f, 15 * k, "rgba(223,229,232,0.62)", 5));
            rr(px + (w - 2 * px) * 0.4 + 6 * k, ty + 2 * lh - 2 * k, 3 * k, 19 * k, "#e5232c", 1);
            for (let i = 0; i < 3; i++)
                rr(px, ty + 3 * lh + 14 * k + i * 22 * k, (w - 2 * px) * [0.88, 0.7, 0.34][i], 7, "rgba(223,229,232,0.09)");
            const bt = hh - 80 * k;
            g.fillStyle = ln;
            g.fillRect(px - 8 * k, bt - 20 * k, w - 2 * px + 16 * k, 1);
            rr(px, bt, 128 * k, 56 * k, "#e5232c", 28 * k);
            [92, 88, 96].forEach((bw, i) => { g.strokeStyle = "rgba(223,229,232,0.22)"; g.beginPath(); g.roundRect(px + 146 * k + i * 100 * k, bt + 4 * k, bw * k, 48 * k, 24 * k); g.stroke(); });
            g.restore();
        }, { srgb: true });
        const fm = slab.getObjectByName("face").material;
        fm.map = faceTex;
        fm.needsUpdate = true;
        slab.getObjectByName("pool").material.opacity = 0.7;
        // the door: tall, sized so that at the end of the ride it covers the whole view (and no further than the frame's inner edge)
        doorX = stacked ? -0.3 : 2.2;
        const WD = (2 * DEND * TAN * asp) / 0.97, HDD = HD;
        door.scale.set(WD, HDD, 1);
        door.position.set(doorX, 0, DOORZ);
        halo.scale.set(WD * 2.6, HDD * 1.5, 1);
        halo.position.set(doorX, 0, DOORZ - 0.3);
        const t = 0.32, dp = 0.55, edge = 0.035;
        const bx = (w, hh, x, y, z, d) => new THREE.BoxGeometry(w, hh, d).translate(doorX + x, y, DOORZ + z).toNonIndexed();
        frame.geometry.dispose();
        rim.geometry.dispose();
        frame.geometry = mergeGeometries([bx(WD + 2 * t, t, 0, HDD / 2 + t / 2, dp / 2, dp), bx(WD + 2 * t, t, 0, -HDD / 2 - t / 2, dp / 2, dp), bx(t, HDD, -WD / 2 - t / 2, 0, dp / 2, dp), bx(t, HDD, WD / 2 + t / 2, 0, dp / 2, dp)]);
        rim.geometry = mergeGeometries([bx(WD, edge, 0, HDD / 2 - edge / 2, dp + 0.002, 0.004), bx(WD, edge, 0, -HDD / 2 + edge / 2, dp + 0.002, 0.004), bx(edge, HDD, -WD / 2 + edge / 2, 0, dp + 0.002, 0.004), bx(edge, HDD, WD / 2 - edge / 2, 0, dp + 0.002, 0.004)]);
        zEnd = DOORZ + DEND;
        // stream paths: in = from the far right, over the top, pouring into the slab's top edge; out = from just behind that edge, rising and carrying on into the door
        const ax = anchor.x, ay = anchor.y, T = ay + wh / 2, lx = ax + ww * 0.12;
        const arc = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [ax + 5.5 * Math.pow(1 - t, 1.4), T + 0.02 + 1.3 * Math.pow(1 - t, 1.8), lerp(-1.6, 0.04, t)]; }); // stays side-on to the camera: one readable arc, not a foreshortened knot
        gIn.setPath([...arc, [ax - 0.04, T - 0.3, -0.1], [ax - 0.08, T - 1.0, -0.5]]);
        gOut.setPath([[ax + 0.2, T - 1.4, -1.0], [ax + 0.2, T - 0.6, -0.5], [ax + 0.1, T + 0.05, -0.3], [ax - 0.4, T + 0.7, -1.6], [ax - 0.9, T + 1.1, -4], [doorX - 2.4, 1.3, -8], [doorX - 2.5, 0.9, -11.5], [doorX - 2.6, 0.6, DOORZ + 0.3], [doorX - 2.7, 0.5, DOORZ - 1.5], [doorX - 2.8, 0.4, DOORZ - 5]]);
        gIn.object.material.uniforms.uLand.value.set(ax, T, 0);
        gIn.object.material.uniforms.uLR.value = 1.0;
        gOut.object.material.uniforms.uLand.value.set(doorX - 2.6, 0.6, DOORZ);
        gOut.object.material.uniforms.uLR.value = 1.2;
        K0 = { pos: [anchor.x * 0.6 - 3.6, 0.8, 11], look: [anchor.x * 0.9, ay + 0.2, 0] };
    };
    layout();
    addEventListener("resize", layout);
    /** Camera. In-leg: arrive from the side and back; hold at the stop (square-on, so the DOM window is pixel-exact); ride out: lift, swing past the slab, accelerate toward the glass. `off` = 0 at the stop, > 0 in transit. */
    const cam = (p) => {
        const q = reduced ? Math.min(p, S + HOLD) : p;
        if (q <= S - HOLD) {
            const e = ease(clamp01(q / (S - HOLD)));
            return { pos: [lerp(K0.pos[0], 0, e), lerp(K0.pos[1], 0, e), lerp(K0.pos[2], R, e)], look: [lerp(K0.look[0], 0, e), lerp(K0.look[1], 0, e), lerp(K0.look[2], R - 10, e)], off: 1 - e };
        }
        if (q <= S + HOLD)
            return { pos: [0, 0, R], look: [0, 0, R - 10], off: 0 };
        const k = clamp01((q - S - HOLD) / (1 - S - HOLD)), e = Math.pow(k, 1.8), a = Math.sin(Math.PI * Math.min(1, k * 1.15));
        const x = lerp(0, doorX, smooth(0, 1, e)) - 1.4 * a, z = lerp(R, zEnd, e);
        return { pos: [x, 0.95 * a, z], look: [lerp(0, doorX, e) + 0.5 * a, 0, z - 10], off: a };
    };
    const pose = (p) => {
        const c = cam(p), d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
        return { pos: c.pos, look: c.look, fov: FOV, focus: p <= S + HOLD ? Math.min(d, c.pos[2] + 1, R + 6) : Math.max(1, Math.min(R + 2, c.pos[2] - DOORZ)), aperture: 10 };
    };
    // ---------- window clock ----------
    const win = cmp.win.el;
    let near = false, run = false, ct = 0, u = -1;
    const apply = (v) => { if (v === u)
        return; u = v; cmp.set(v); };
    apply(0);
    return {
        id: "contact", scene, overlay, door: reduced ? null : door, parallax: 0,
        pose,
        warmPoses: () => [0, 0.2, S, 0.6, 0.85, 1].map(pose),
        update(t, p, dt) {
            const still = reduced || dt === 0, m = reduced ? 0 : t, c = cam(p), q = 1 - smooth(0.04, 0.35, c.off);
            pc.fov = FOV;
            pc.aspect = innerWidth / Math.max(1, innerHeight);
            pc.position.set(...c.pos);
            pc.lookAt(c.look[0], c.look[1], c.look[2]);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            // window clock: starts when the stop arrives, runs once, rests finished; leaving far enough back resets it
            if (still)
                apply(1);
            else {
                const n = Math.abs(p - S) <= HOLD + 0.005;
                if (n && !near) {
                    run = true;
                    ct = 0;
                    apply(0);
                }
                if (!n && p < S - HOLD - 0.07 && (run || u !== 0)) {
                    run = false;
                    apply(0);
                }
                near = n;
                if (run) {
                    ct += dt;
                    const v = clamp01(ct / cmp.dur);
                    apply(v);
                    if (v >= 1)
                        run = false;
                }
            }
            const typed = still ? 1 : u;
            // the stream: flows on its own clock; the outgoing ribbon wakes as the message completes
            const fade = 1 - smooth(0.9, 0.995, p), ride = smooth(S + HOLD, 0.8, p), bright = lerp(0.42, 1.25, ride);
            gIn.update(m);
            gOut.update(m);
            const sc = stacked ? 0.6 : 1;
            gIn.object.material.uniforms.uFade.value = 1.5 * sc * fade * (1 - 0.6 * ride);
            gOut.object.material.uniforms.uFade.value = 1.5 * sc * fade * (0.3 + 0.7 * smooth(0.55, 1, typed)) * (1 + 1.4 * ride);
            gOut.object.material.uniforms.uUnit.value = 6 * (1 + 1.2 * ride); // the stream widens as the camera rides it
            door.material.color.setScalar(bright);
            rim.material.opacity = lerp(0.18, 0.55, ride);
            halo.material.opacity = lerp(0.35, 1, ride) * fade;
            // text: readable whenever the camera is near the stop; fades only in transit
            const o = 1 - smooth(HOLD, HOLD + 0.05, Math.abs(p - S));
            col.style.opacity = o.toFixed(3);
            col.style.visibility = o < 0.01 ? "hidden" : "";
            col.setAttribute("aria-hidden", String(o < 0.5));
            layer.style.visibility = p > 0.9 ? "hidden" : "";
            placeWin(win, anchor, pc, { rest: R, fade: q });
        },
        dispose() {
            removeEventListener("resize", layout);
            unplaceWin(win);
            clearTimeout(doneT);
            clearTimeout(lt);
            slab?.traverse((o) => o.geometry?.dispose?.());
            rods?.geometry.dispose();
            faceTex?.dispose();
            frame.geometry.dispose();
            rim.geometry.dispose();
            glassTex.dispose();
            haloTex.dispose();
            gIn.dispose();
            gOut.dispose();
        },
    };
}
