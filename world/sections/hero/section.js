// Hero: the approved desk scene (heroes/b) as a section. Scene, lights, particles and life come from ./desk.ts (shared with contact);
// this file owns the camera ride, pointer orbit, close-up shots, power-on sequence and the overlay.
import * as THREE from "three";
import { PROFILE } from "../../../shared/content.js";
import { buildDesk } from "./desk.js";
import { buildHeroOverlay } from "./overlay.js";
export const span = 3; // page height in viewport heights
export const rest = 0; // nav links land on the wide shot
export const stops = [0];
const V3 = THREE.Vector3;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
let introPlayed = false; // the power-on runs once per page load, not every time the hero is rebuilt
export function create(ctx) {
    const q = new URLSearchParams(location.search);
    const reduced = ctx.reducedMotion;
    const still = reduced || q.has("t") || q.has("p") || q.has("shot"); // composed still: no drift, no power-on
    const instant = still || introPlayed || ctx.intro === false;
    introPlayed = true;
    const frozenCycle = q.has("t") ? Number(q.get("t")) : null;
    const camera = ctx.camera;
    const desk = buildDesk(ctx, { day: false, instant, cavity: true, lines: [PROFILE.name], count: 160000 });
    const { scene, live, MON, SCREEN_C } = desk;
    // ---------- overlay (text exactly as heroes/b/index.html; built in overlay.ts, also used by the site's poster) ----------
    const overlay = buildHeroOverlay(), ui = overlay.querySelector(".hero-ui");
    overlay.querySelector(".hero-pill").addEventListener("click", () => scrollTo({ top: span * innerHeight, behavior: reduced ? "auto" : "smooth" }));
    overlay.querySelector(".hero-mark").addEventListener("click", (e) => {
        e.preventDefault();
        if (window.dispatchEvent(new CustomEvent("world:goto", { detail: { id: "hero", p: 0 }, cancelable: true })))
            scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
    // ---------- camera keyframes: ride the stream (scroll), look around (cursor), close shots (click) ----------
    const KP = [0, 0.5, 0.85, 1]; // straight in: wide shot, a drift toward the monitor, square to the screen, through it (the old path detoured past the tower)
    const KPOS = [[-1.238, 0.27, 1.701], [-0.72, 0.3, 1.05], [-0.3, 0.3, 0.55], [0, 0, 0]];
    const KTGT = [[0.05, 0.27, -0.1], [-0.16, 0.29, -0.15], [-0.3, 0.3, -0.2], [SCREEN_C.x, SCREEN_C.y, SCREEN_C.z]];
    const KFOC = KP.map(() => [SCREEN_C.x, SCREEN_C.y, SCREEN_C.z]); // focus stays on the screen the whole way in
    const SHOTS = {
        tower: { pos: new V3(0.33, 0.15, 0.5), tgt: new V3(0.66, 0.26, -0.12), foc: new V3(0.66, 0.26, -0.12) },
        keys: { pos: new V3(-0.25, 0.7, 0.62), tgt: new V3(-0.25, 0.0, 0.06), foc: new V3(-0.25, 0.0, 0.08) },
        mug: { pos: new V3(0.12, 0.13, 0.62), tgt: new V3(0.4, 0.06, 0.2), foc: new V3(0.4, 0.06, 0.2) },
        display: { pos: new V3(0.12, 0.12, 0.27), tgt: new V3(0.25, 0.1, 0.0), foc: new V3(0.25, 0.105, 0.0) },
        phones: { pos: new V3(-0.89, 0.2, 0.02), tgt: new V3(-0.79, 0.17, -0.41), foc: new V3(-0.83, 0.14, -0.37) },
        pc: { pos: new V3(-0.18, 0.33, 0.5), tgt: new V3(-0.3, 0.3, -0.21), foc: new V3(-0.3, 0.3, -0.21) }, // sized to the window in buildCurves
        top: { pos: new V3(0, 2.7, 0.16), tgt: new V3(0, 0, 0), foc: new V3(0, 0, 0) }, // sized to the window in buildCurves
    };
    if (q.has("cam")) {
        const c = q.get("cam").split(",").map(Number);
        SHOTS.cam = { pos: new V3(c[0], c[1], c[2]), tgt: new V3(c[3], c[4], c[5]), foc: new V3(c[3], c[4], c[5]) };
    }
    const SHOT_KEYS = { "1": "tower", "2": "keys", "3": "mug", "4": "display", "5": "top", "6": "phones", "7": "pc" };
    const HOVER_SHOT = { tower: "tower", keys: "keys", mug: "mug", display: "display", monitor: "pc", top: "top", hp: "phones" };
    const VIEW_NAME = { tower: "CPU", keys: "Keyboard", mug: "Mug", display: "Phone", monitor: "PC", top: "Top view", hp: "Headphones" };
    const hint = overlay.querySelector(".hero-hint");
    let hintDone = false;
    const calm = () => { hintDone = true; hint.classList.remove("show"); };
    const twins = overlay.querySelector(".hero-twins");
    for (const [label, shot] of [["Top view", "top"], ["PC", "pc"], ["CPU", "tower"], ["Keyboard", "keys"], ["Mug", "mug"], ["Phone", "display"], ["Headphones", "phones"]]) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.addEventListener("click", () => { calm(); goShot(shot); });
        twins.appendChild(b);
    }
    // 3D cursor: a 6 px dot that follows the native cursor (lerp 0.2), 40 px over a clickable object with a short label (lerp 0.15, clamped to the viewport)
    const cur = overlay.querySelector(".w-cur"), curl = overlay.querySelector(".w-curl");
    const cursorOn = matchMedia("(hover: hover) and (pointer: fine)").matches && !reduced;
    const cp = { x: -100, y: -100, tx: -100, ty: -100, lx: -100, ly: -100, seen: false, label: "", big: false };
    const topEl = overlay.querySelector(".hero-topv"), topV = new V3();
    let topTf = "";
    const kFoc = KFOC.map((p) => new V3(p[0], p[1], p[2]));
    const KPOS_P = [-1.08, 0.27, 1.48]; // the wide pose before the landscape pull-back
    let posCurve, tgtCurve, curveKey = "", portrait = false, fov = 33;
    function buildCurves() {
        const w = innerWidth, h = innerHeight, aspect = w / h;
        portrait = aspect < 1;
        fov = portrait ? 66 : 33;
        const tanH = Math.tan((fov * Math.PI) / 360);
        const dist = Math.min(MON.h / 2 / tanH, MON.w / 2 / (tanH * aspect)) * 0.86;
        const k = portrait ? 1.5 : 1;
        const pos = KPOS.map((p0, i) => {
            const p = portrait && i === 0 ? KPOS_P : p0; // portrait keeps the pre-r14 close wide shot (monitor and tower large; headphones and plant may fall outside)
            if (i === KPOS.length - 1)
                return new V3(SCREEN_C.x, SCREEN_C.y, SCREEN_C.z + dist);
            const t = KTGT[i], v = new V3(p[0] - t[0], p[1] - t[1], p[2] - t[2]).multiplyScalar(i === KPOS.length - 2 ? 1 + (k - 1) * 0.6 : k);
            return v.add(new V3(t[0], t[1], t[2]));
        });
        {
            const D = Math.max(1.32 / (tanH * aspect), 0.54 / tanH) * 1.03;
            SHOTS.top.pos.set(0, D, 0.16);
        }
        {
            const D = Math.max(0.29 / tanH, 0.27 / (tanH * aspect));
            SHOTS.tower.pos.set(0.66 - 0.5 * D, 0.26 - 0.05 * D, -0.12 + 0.85 * D);
        } // the whole case in frame with a little margin
        {
            const D = Math.max(0.44 / (tanH * aspect), 0.21 / tanH);
            SHOTS.pc.pos.set(SCREEN_C.x + 0.14 * D, SCREEN_C.y + 0.06 * D, SCREEN_C.z + D);
        } // the panel fills the frame, a slight angle off straight-on
        posCurve = new THREE.CatmullRomCurve3(pos, false, "centripetal");
        tgtCurve = new THREE.CatmullRomCurve3(KTGT.map((p) => new V3(p[0], p[1], p[2])), false, "centripetal");
    }
    // ---------- state ----------
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9, nx: 0, ny: 0 };
    const fine = matchMedia("(pointer: fine)").matches;
    let shotName = q.get("shot") && SHOTS[q.get("shot")] ? q.get("shot") : null;
    let shotShown = shotName, hover = null;
    const glide = { on: false, t0: 0, dur: 1100, from: null, sbFrom: 0, sbTo: 0 };
    const lastPose = { pos: new V3(), tgt: new V3(), foc: new V3() };
    let sbNow = shotName ? 1 : 0, yaw = 0, pitch = 0, lean = 0, prog = 0;
    let powerT = q.has("pt") ? Number(q.get("pt")) : instant ? 99 : 0, cycle = q.has("c0") ? Number(q.get("c0")) : instant ? 6 : 0;
    const pinPower = q.has("pt");
    let loadT = 0;
    function goShot(n) {
        const sr = window.__world?.secReady;
        if (n && sr && sr[0] === false) {
            document.body.style.cursor = "progress";
            window.clearTimeout(loadT);
            loadT = window.setTimeout(() => goShot(n), 150);
            return;
        } // the shots' programs are still compiling (cold start): wait instead of stalling the frame
        window.clearTimeout(loadT);
        if (n === shotName)
            return;
        glide.on = true;
        glide.t0 = performance.now();
        glide.sbFrom = sbNow;
        glide.sbTo = n ? 1 : 0;
        glide.from = { pos: lastPose.pos.clone(), tgt: lastPose.tgt.clone(), foc: lastPose.foc.clone() };
        if (n)
            shotShown = n;
        shotName = n;
        live.gliding = true;
        overlay.dataset.shot = n ?? "";
        if (reduced)
            glide.dur = 1;
    }
    const active = () => !!overlay.parentElement?.classList.contains("on"); // the engine marks the current section's wrap; hero update() also runs while contact shows it in the door
    const onMove = (e) => {
        if (!active()) {
            if (hover) {
                hover = null;
                document.body.style.cursor = "";
            }
            return;
        }
        cp.tx = e.clientX;
        cp.ty = e.clientY;
        if (!cp.seen) {
            cp.seen = true;
            cp.x = cp.lx = cp.tx;
            cp.y = cp.ly = cp.ty;
        }
        pointer.nx = (e.clientX / innerWidth) * 2 - 1;
        pointer.ny = (e.clientY / innerHeight) * 2 - 1;
        pointer.tx = pointer.nx;
        pointer.ty = pointer.ny;
        pointer.last = performance.now();
        if (!fine || prog > 0.05 || shotName) {
            hover = null;
            return;
        }
        const name = desk.pick(pointer.nx, -pointer.ny, camera);
        if (name !== hover && name === "hp")
            live.swing = 1;
        hover = name;
        document.body.style.cursor = name ? "pointer" : "";
    };
    const onClick = (e) => {
        if (!active())
            return;
        calm();
        if (e.target.closest("button, a, nav"))
            return;
        if (shotName) {
            goShot(null);
            return;
        }
        if (prog > 0.05)
            return;
        const name = desk.pick((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, camera); // own ray at the click point
        if (name && HOVER_SHOT[name])
            goShot(HOVER_SHOT[name]);
    };
    if (q.has("debug"))
        window.__heroPick = (x, y) => desk.pick((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, camera);
    const onKey = (e) => {
        if (!active())
            return;
        if (e.key === "Escape")
            goShot(null);
        else if (SHOT_KEYS[e.key] && prog < 0.05)
            goShot(SHOT_KEYS[e.key]);
    };
    const onScroll = () => { if (scrollY > 4) {
        goShot(null);
        calm();
    } };
    addEventListener("pointermove", onMove);
    addEventListener("click", onClick);
    addEventListener("keydown", onKey);
    addEventListener("scroll", onScroll);
    addEventListener("keydown", calm, { once: true });
    const leave = () => { cp.seen = false; };
    document.documentElement.addEventListener("pointerleave", leave);
    // ---------- camera ----------
    const UP = new V3(0, 1, 0), off = new V3(), axis = new V3(), pos = new V3(), tgt = new V3(), focusPt = new V3(), outPos = new V3();
    let sbOut = 0, outFoc = 1, uiA = "";
    function compose(p, commit) {
        const key = `${innerWidth}x${innerHeight}`;
        if (key !== curveKey) {
            curveKey = key;
            buildCurves();
        }
        const pe = 0.7 * p + 0.3 * (p * p * (3 - 2 * p)); // eased only a little at the two ends
        let i = 0;
        while (i < KP.length - 2 && pe >= KP[i + 1])
            i++;
        const lt = clamp01((pe - KP[i]) / (KP[i + 1] - KP[i])), u = (i + lt) / (KP.length - 1);
        pos.copy(posCurve.getPoint(u));
        tgt.copy(tgtCurve.getPoint(u));
        focusPt.lerpVectors(kFoc[i], kFoc[i + 1], lt);
        let sb = 0;
        const S = shotName ? SHOTS[shotName] : null;
        if (glide.on) {
            const e = inOut(clamp01((performance.now() - glide.t0) / glide.dur));
            pos.lerpVectors(glide.from.pos, S ? S.pos : pos, e);
            pos.y += Math.sin(Math.PI * e) * 0.16 * Math.min(1, pos.distanceTo(glide.from.pos)) * (shotShown === "top" ? 0.5 : 1); // b6: arc
            tgt.lerpVectors(glide.from.tgt, S ? S.tgt : tgt, e);
            focusPt.lerpVectors(glide.from.foc, S ? S.foc : focusPt, e); // the look-at point and the focus ride the same ease as the position (the line above had swallowed these two in its comment)
            sb = glide.sbFrom + (glide.sbTo - glide.sbFrom) * e;
            if (commit && e >= 1) {
                glide.on = false;
                live.gliding = false;
                if (!shotName)
                    shotShown = null;
            }
        }
        else if (S) {
            pos.copy(S.pos);
            tgt.copy(S.tgt);
            focusPt.copy(S.foc);
            sb = 1;
        }
        sbNow = sb;
        if (commit)
            live.ride = p > 0.02; // b9: the desk reflection and the shadow refresh are skipped while the camera rides in (they are not visible from inside the bezel)
        if (commit) {
            lastPose.pos.copy(pos);
            lastPose.tgt.copy(tgt);
            lastPose.foc.copy(focusPt);
        }
        pos.y = Math.max(pos.y, 0.04);
        pos.z = Math.min(pos.z, 2.2);
        off.copy(pos).sub(tgt).applyAxisAngle(UP, -yaw);
        axis.crossVectors(UP, off).normalize();
        off.applyAxisAngle(axis, pitch);
        outPos.copy(tgt).add(off);
        const macro = shotShown === "tower" ? 0.3 * sb : 0, topK = shotShown === "top" ? sb : 0;
        const w0 = Math.max(0, 1 - p / 0.1) * (1 - sb);
        sbOut = sb;
        outFoc = Math.max(0.15, outPos.distanceTo(focusPt));
        scene.fog.near = 2.0 + 6 * topK;
        scene.fog.far = 4.6 + 12 * topK;
        return {
            pos: [outPos.x, outPos.y, outPos.z], look: [tgt.x, tgt.y, tgt.z], fov, focus: outFoc,
            aperture: (22 + 26 * macro) * (1 - 0.85 * topK) * (shotShown === "pc" ? 1 - 0.7 * sb : 1), shift: [portrait ? 0 : -0.05 * w0, (portrait ? 0.03 : 0.13) * w0],
        };
    }
    const sec = {
        id: "hero", scene, overlay, door: desk.screen, parallax: 0, build: desk.build, // the hero orbits by itself (own ranges), so the core adds none
        pose(p) { return compose(p, false); },
        warmPoses() {
            const ps = [];
            if (!posCurve)
                buildCurves();
            for (const n of Object.keys(SHOTS)) {
                const S = SHOTS[n];
                ps.push({ pos: [S.pos.x, S.pos.y, S.pos.z], look: [S.tgt.x, S.tgt.y, S.tgt.z], fov, focus: 1, aperture: 22, shift: [0, 0] });
            }
            return ps;
        },
        update(t, p, dt, _pointer) {
            prog = p;
            const held = document.body.dataset.boot === "wait"; // the site holds the power-on until the preloader has gone
            if (!pinPower && !held && window.__world?.secReady?.[0] !== false)
                powerT = Math.min(99, powerT + dt); // cold start: the power-on waits until every state it passes through has compiled
            if (!reduced && powerT > 2.2)
                cycle = (cycle + dt) % 26;
            const c = frozenCycle ?? (reduced ? 18 : cycle);
            compose(p, true);
            // cursor orbit: up to 14 deg / 6 deg at the wide shot, shrinking to 2 deg / 1 deg with scroll
            const rad = Math.PI / 180, sm = clamp01(p / 0.25), shr = sm * sm * (3 - 2 * sm), k1 = 1 - 0.85 * Math.max(shr, sbNow), yawMax = 14 * k1, pitchMax = 6 * k1;
            const k = 1 - Math.pow(1 - 0.06, dt * 60);
            pointer.x += (pointer.tx - pointer.x) * k;
            pointer.y += (pointer.ty - pointer.y) * k;
            const live2 = !still, drift = pointer.last < 0 && live2 ? 1 : 0;
            lean += ((hover && hover !== "hp" ? Math.sign(pointer.nx || 1) * 3 : 0) - lean) * k;
            const tYaw = live2 ? (pointer.x * yawMax + lean + drift * 0.8 * Math.sin((t / 16) * Math.PI * 2)) * rad : 0;
            const tPitch = live2 ? (pointer.y * pitchMax + drift * 0.5 * Math.sin((t / 16) * Math.PI * 2 + 1.3)) * rad : 0;
            yaw += (tYaw - yaw) * k;
            pitch += (tPitch - pitch) * k;
            live.codeK = shotShown === "pc" ? smooth(0.5, 1, sbNow) : 0; // real code fades in as the glide arrives, out as it leaves
            // elevation (glass clarity, cavity lights, under-desk shadow) follows the hero's own camera: while contact shows the hero in its door the shared camera is still contact's, and reading it flipped the cavity on for a frame (a 2048 shadow render and a light-set change: 100-200 ms)
            desk.step({ t, dt, powerT, cycle: c, hover, camPos: active() ? camera.position : outPos, tier: ctx.kit.tier(), fade: 1 - smooth(0.86, 0.95, p), typing: true });
            if (!hintDone && powerT > 2.4)
                hint.classList.add("show");
            if (cursorOn) {
                const kc = 1 - Math.pow(1 - 0.2, dt * 60), kl = 1 - Math.pow(1 - 0.15, dt * 60);
                cp.x += (cp.tx - cp.x) * kc;
                cp.y += (cp.ty - cp.y) * kc;
                const big = !!hover && !!HOVER_SHOT[hover] && prog <= 0.05 && !shotName, text = big ? VIEW_NAME[hover] ?? "" : "";
                if (big !== cp.big) {
                    cp.big = big;
                    cur.classList.toggle("big", big);
                    curl.classList.toggle("on", big);
                }
                if (text && text !== cp.label) {
                    cp.label = text;
                    curl.textContent = text;
                }
                const lw = curl.offsetWidth || 60, lh = curl.offsetHeight || 24;
                cp.lx += (Math.min(innerWidth - lw - 8, Math.max(8, cp.tx + 28)) - cp.lx) * kl;
                cp.ly += (Math.min(innerHeight - lh - 8, Math.max(8, cp.ty - lh / 2)) - cp.ly) * kl;
                cur.style.transform = `translate3d(${cp.x.toFixed(1)}px,${cp.y.toFixed(1)}px,0)`;
                curl.style.transform = `translate3d(${cp.lx.toFixed(1)}px,${cp.ly.toFixed(1)}px,0)`;
                cur.classList.toggle("on", cp.seen);
            }
            { // "Top view" hint floats above the monitor's light bar, tracking the camera
                const show = p <= 0.05 && !shotName && !glide.on && powerT > 2.4;
                topV.set(MON.x, MON.y + MON.h / 2 + 0.05, MON.z).project(camera);
                const hx = Math.round(Math.min(innerWidth - 40, Math.max(40, (topV.x * 0.5 + 0.5) * innerWidth))), hy = Math.round(Math.min(innerHeight - 8, Math.max(46, (-topV.y * 0.5 + 0.5) * innerHeight)));
                const tf = `translate3d(${hx}px,${hy}px,0) translate(-50%,-100%)`;
                if (tf !== topTf) {
                    topTf = tf;
                    topEl.style.transform = tf;
                }
                topEl.style.visibility = show ? "visible" : "hidden";
                topEl.classList.toggle("on", hover === "top");
            }
            const a = Math.min(1 - clamp01((p - 0.04) / 0.06), 1 - sbNow);
            const as = String(a);
            if (as !== uiA) {
                uiA = as;
                ui.style.opacity = as;
                ui.style.visibility = a <= 0 ? "hidden" : "visible";
            } // b6: written only on change
        },
        dispose() {
            removeEventListener("pointermove", onMove);
            removeEventListener("click", onClick);
            removeEventListener("keydown", onKey);
            removeEventListener("scroll", onScroll);
            document.body.style.cursor = "";
            document.documentElement.removeEventListener("pointerleave", leave);
        },
    };
    return sec;
}
