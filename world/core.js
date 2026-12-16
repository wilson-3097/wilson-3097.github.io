// The engine: one renderer and post chain, scroll, camera, tiers, overlay host and the portal passage between sections.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { createKit } from "./kit.js";
export const NEAR = 0.02, FAR = 60; // camera planes (Pose has none)
export const PASSAGE_START = 0.8; // local progress at which the next section appears in the door
const DEFAULT_SPAN = 3; // viewport heights of page per section
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function disposeScene(scene) {
    const tex = (m) => { for (const k in m)
        if (m[k] && m[k].isTexture)
            m[k].dispose(); m.dispose?.(); };
    scene.traverse((o) => {
        o.userData?.kitDispose?.();
        o.geometry?.dispose?.();
        if (o.material)
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(tex);
    });
}
export function mount(defs, container, opts = {}) {
    const reduced = opts.reduced ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frozen = opts.time ?? null, pinned = opts.pin ?? null;
    const forcedTier = opts.tier ?? null;
    const stats = { frames: 0, ready: false };
    window.__world = stats;
    // ---------- DOM: canvas, overlay host, scroll spacer ----------
    const style = document.createElement("style");
    style.textContent = `.world-stage{position:fixed;inset:0;width:100%;height:100dvh;display:block}
.world-ov{position:fixed;inset:0;height:100dvh;pointer-events:none;overflow:hidden}
.world-ov>.world-sec{position:absolute;inset:0;display:none}.world-ov>.world-sec.on{display:block;animation:w-in .35s ease-out}@keyframes w-in{from{opacity:0}}
.world-ov a,.world-ov button,.world-ov input,.world-ov [data-hit]{pointer-events:auto}
html,body{overflow:hidden;overscroll-behavior:none}
html[data-wait] .site-dock,html[data-wait] .site-pill{opacity:.55;transition:opacity .2s}html[data-wait] body{cursor:progress}
.world-dbg{position:fixed;right:8px;top:8px;z-index:9;font:11px/1.4 ui-monospace,Menlo,monospace;color:#dfe5e8;background:rgba(17,18,23,.8);padding:6px 8px;border-radius:6px;white-space:pre;pointer-events:none}`;
    document.head.appendChild(style);
    const canvas = document.createElement("canvas");
    canvas.className = "world-stage";
    const host = document.createElement("div");
    host.className = "world-ov";
    const spacer = document.createElement("div");
    spacer.style.cssText = "width:1px;pointer-events:none";
    container.append(canvas, host);
    document.body.appendChild(spacer);
    const dbg = opts.debug ? Object.assign(document.createElement("div"), { className: "world-dbg" }) : null;
    if (dbg)
        document.body.appendChild(dbg);
    // ---------- renderer and post chain (hero setup) ----------
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    }
    catch (e) {
        style.remove();
        canvas.remove();
        host.remove();
        spacer.remove();
        dbg?.remove();
        throw e;
    } // no WebGL: the site shows the plain page
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.info.autoReset = false; // we reset once per frame so the readout covers every pass
    const PR_CAP = Number(new URLSearchParams(location.search).get("prcap")) || 1.5; // the WebGL layer does not need retina 2x: all text and UI are DOM
    let pr = Math.min(window.devicePixelRatio || 1, PR_CAP), scale = 1, pe = pr; // pe: effective ratio (pr x dynamic-resolution scale)
    const shared = { uPr: { value: pr } };
    const camera = new THREE.PerspectiveCamera(33, 1.6, NEAR, FAR);
    camera.layers.enable(1); // grain lives on layer 1 so planar reflections skip it
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const msaa = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    msaa.depthTexture = new THREE.DepthTexture(4, 4);
    const composer = new EffectComposer(renderer, msaa);
    const renderPass = new RenderPass(new THREE.Scene(), camera);
    composer.addPass(renderPass);
    const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.3, 0.5, 0.95) /* site default: high threshold, low strength */;
    composer.addPass(bloom);
    // portal target: the next section's first frame, HDR, shown on the door
    // two fixed targets (half size while it is a preview, full size for the last stretch): switching never reallocates mid-scroll
    const mkPortalRT = () => { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples: 4 }); t.depthTexture = new THREE.DepthTexture(4, 4); return t; };
    const portalHalf = mkPortalRT(), portalFull = mkPortalRT(), portalRT = portalHalf, portalRTs = [portalHalf, portalFull];
    const lens = new ShaderPass({
        uniforms: { toneMappingExposure: { value: 1 }, uTM: { value: 1 }, tDiffuse: { value: null }, tDepth: { value: null }, tDepthN: { value: portalHalf.depthTexture }, uK: { value: 0 }, uFocus: { value: 2 }, uFocusN: { value: 2 }, uApert: { value: 22 }, uMax: { value: 6 }, uNear: { value: NEAR }, uFar: { value: FAR }, uTime: { value: 0 }, uOn: { value: 1 }, uTaps: { value: 12 }, uRes: { value: new THREE.Vector2(1440, 900) } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        // hero lens pass; uK blends the circle of confusion toward the next section's (portal depth) so the swap is invisible
        fragmentShader: `uniform sampler2D tDiffuse, tDepth, tDepthN; uniform float uFocus, uFocusN, uK, uApert, uMax, uNear, uFar, uTime, uOn, uTaps, uTM; uniform vec2 uRes; varying vec2 vUv;
      #include <packing>
      #include <tonemapping_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 c = vUv - 0.5; float r2 = dot(c, c);
        float d = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, uNear, uFar);
        float coc = clamp(abs(1.0 / d - 1.0 / uFocus) * uApert, 0.0, uMax);   // clamp each, then blend, so the swap matches exactly
        if (uK > 0.0) { float dn = -perspectiveDepthToViewZ(texture2D(tDepthN, vUv).x, uNear, uFar); coc = mix(coc, clamp(abs(1.0 / dn - 1.0 / uFocusN) * uApert, 0.0, uMax), uK); }
        coc *= uOn;
        vec3 col = texture2D(tDiffuse, vUv).rgb;
        if (coc > 0.6) { vec3 acc = col; for (int i = 0; i < 12; i++) { if (float(i) >= uTaps) break; float a = float(i) * 2.39996; float rr = sqrt((float(i) + 0.5) / uTaps); acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * rr * coc / uRes).rgb; } col = acc / (uTaps + 1.0); }
        // fringing: hairline, outer 15% of the frame only, and not on bright grains (luminance of the centre and both offset samples)
        float edge = smoothstep(0.52, 0.66, length(c) * 1.0);
        if (edge > 0.0) {
          vec3 sr = texture2D(tDiffuse, vUv + c * 0.002 * edge).rgb, sb = texture2D(tDiffuse, vUv - c * 0.002 * edge).rgb;
          float lm = max(dot(col, vec3(0.333)), max(dot(sr, vec3(0.333)), dot(sb, vec3(0.333))));
          float w = edge * (1.0 - smoothstep(0.35, 0.8, lm));
          col.r = mix(col.r, sr.r, w); col.b = mix(col.b, sb.b, w);
        }
        col *= 1.0 - 0.4 * smoothstep(0.08, 0.5, r2);
        col += (hash(vUv * uRes + uTime * 13.0) - 0.5) * 0.014;
        // tone mapping + sRGB folded in here (what OutputPass did) so the frame is not read and written a full extra time; uTM = 0 leaves it to OutputPass
        if (uTM > 0.5) col = linearToOutputTexel(vec4(ACESFilmicToneMapping(col), 1.0)).rgb;
        gl_FragColor = vec4(col, 1.0);
      }`,
    });
    lens.material.toneMapped = false; // this pass tone-maps itself (uTM); the renderer must not add its own chunk when the pass is the last, screen-bound one
    composer.addPass(lens);
    const outPass = new OutputPass();
    outPass.enabled = false;
    composer.addPass(outPass); // kept for A/B (uTM = 0, enabled = true)
    // portal material: samples the portal target at the fragment's screen position, so the door shows exactly the next first frame
    const portalMat = new THREE.ShaderMaterial({
        uniforms: { tMap: { value: portalRT.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uMix: { value: 0 } },
        vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform sampler2D tMap; uniform vec2 uRes; uniform float uMix;
      void main(){ gl_FragColor = vec4(texture2D(tMap, gl_FragCoord.xy / uRes).rgb, uMix);
        #include <tonemapping_fragment>
        #ifndef PORTAL_ENCODED
        #include <colorspace_fragment>
        #endif
      }`,
        transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    // ---------- sections ----------
    const spans = defs.map((d) => d.span ?? DEFAULT_SPAN);
    const starts = [];
    spans.reduce((a, s, i) => (starts[i] = a, a + s), 0);
    const totalVH = spans.reduce((a, b) => a + b, 0);
    // stops: global progress (viewport heights) where content rests; the scroll moves one stop per gesture
    const G = [], secOf = [];
    defs.forEach((d, i) => { for (const x of d.stops?.length ? d.stops : [d.rest ?? 0.4]) {
        G.push(starts[i] + clamp01(x) * spans[i]);
        secOf.push(i);
    } });
    const NG = G.length, END_G = totalVH + 0.05; // END_G: the virtual stop beyond the last one (its door filled), reaching it wraps to the hero
    const slots = defs.map(() => null);
    let tier = forcedTier ?? 2;
    const lazy = !!opts.lazy && pinned === null && frozen === null;
    const secReady = defs.map(() => !lazy); // a section is ready when it is built, its programs are linked and it has been pre-drawn once (hero: all shots too)
    let wantSec = -1, holdDir = 0, holdAt = 0, pendingJump = -1, pendingAt = 0, waitOn = false;
    stats.secReady = secReady;
    Object.assign(stats, { gpuMs: (n = 10, scene) => {
            const sc = scene ?? slots[activeIdx]?.sec.scene, gl = renderer.getContext(), px = new Uint8Array(4), ts = [];
            for (let i = 0; i < n + 2; i++) {
                const t1 = performance.now();
                renderPass.scene = sc;
                composer.render();
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
                if (i > 1)
                    ts.push(performance.now() - t1);
            }
            ts.sort((a, b) => a - b);
            return ts[ts.length >> 1];
        }, composer, dbgDrop: () => dropQuality(), bloom, lens, outPass, renderer, sceneOf: (i) => slots[i]?.sec.scene }); // debug hooks (call counts per object)
    let activeIdx = -1;
    const LAST = defs.length - 1, WRAP_AT = 0.9985; // WRAP_AT: the damped scroll never lands exactly on the end
    const loops = () => !reduced && LAST > 0 && !!slots[LAST]?.sec.door; // reduced motion: no wrap, the section shows its own "Back to top"
    function ensure(i) {
        if (i < 0 || i >= defs.length)
            return null;
        if (slots[i])
            return slots[i];
        const def = defs[i], c0 = performance.now(), kit = createKit(shared, def.id, tier);
        kit.resize(innerWidth, innerHeight, pr);
        const sec = def.create({ THREE, renderer, tier, kit, reducedMotion: reduced, camera, intro: opts.intro });
        const sc = sec.scene;
        if (!sc.environment) {
            sc.environment = env;
            sc.environmentIntensity = 0.26;
        }
        if (!lazy)
            sec.build?.(1e9); // harness and pinned shots: everything is built before the first draw (the site builds the rest in idle frames, see warmLazy)
        const wrap = document.createElement("div");
        wrap.className = "world-sec";
        wrap.setAttribute("aria-hidden", "true");
        wrap.dataset.section = def.id;
        wrap.appendChild(sec.overlay);
        host.appendChild(wrap);
        (stats.tCreate ??= {})[def.id] = Math.round(performance.now() - c0);
        return (slots[i] = { def, sec, kit, wrap, portal: null });
    }
    function release(i) {
        const s = slots[i];
        if (!s)
            return;
        slots[i] = null;
        s.portal?.removeFromParent();
        s.sec.dispose();
        disposeScene(s.sec.scene);
        s.kit.dispose();
        s.wrap.remove();
    }
    function setActive(i) {
        activeIdx = i;
        ensure(i);
        if (!lazy) {
            ensure(i + 1);
            ensure(i - 1);
        } // normally all sections already exist (built and warmed during the preloader), so a swap builds nothing
        slots.forEach((s, j) => { if (!s)
            return; const on = j === i; const was = s.wrap.classList.contains("on"); s.wrap.classList.toggle("on", on); s.wrap.setAttribute("aria-hidden", String(!on)); if (on && !was)
            reveal(s.wrap, s.def.id); });
    }
    // ---------- shared text reveal: headings rise line by line out of a mask, body fades in after; once per section ----------
    const revealed = new Set(opts.revealed ?? []), HEAD = ".w-h,.hero-h", BODY = ".w-p,.w-k,.w-facts,.hero-kicker,.hero-row";
    const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
    function splitWords(el) {
        const inner = [];
        const walk = (n) => {
            for (const c of Array.from(n.childNodes)) {
                if (c.nodeType === 3) {
                    const parts = (c.textContent ?? "").split(/(\s+)/), frag = document.createDocumentFragment();
                    for (const w of parts) {
                        if (!w)
                            continue;
                        if (/^\s+$/.test(w)) {
                            frag.append(w);
                            continue;
                        }
                        const o = document.createElement("span"), i = document.createElement("span");
                        o.className = "w-wc";
                        i.className = "w-wi";
                        i.textContent = w;
                        o.appendChild(i);
                        frag.append(o);
                        inner.push(i);
                    }
                    c.replaceWith(frag);
                }
                else if (c.nodeType === 1)
                    walk(c);
            }
        };
        walk(el);
        return inner;
    }
    function nudgeFromCorner(wrap) {
        const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--w-safe-top")) || 96;
        wrap.querySelectorAll(".w-h,.w-k").forEach((el) => {
            el.style.translate = "";
            const r = el.getBoundingClientRect();
            if (r.height > 0 && r.top < top - 2 && r.left < 150 && r.bottom > 0 && getComputedStyle(el).visibility !== "hidden")
                el.style.translate = `0 ${Math.round(top - r.top)}px`;
        });
    }
    addEventListener("resize", () => { const w = host.querySelector(".world-sec.on"); if (w)
        nudgeFromCorner(w); });
    async function reveal(wrap, id) {
        if (pinned !== null || frozen !== null || revealed.has(id)) {
            nudgeFromCorner(wrap);
            return;
        }
        revealed.add(id);
        wrap.classList.add("rv-wait");
        try {
            await document.fonts.ready;
        }
        catch { /* system font */ }
        while (document.body.dataset.boot === "wait")
            await new Promise((r) => setTimeout(r, 50)); // the preloader wipe goes first
        await new Promise((r) => requestAnimationFrame(r));
        wrap.classList.remove("rv-wait");
        if (!wrap.classList.contains("on")) {
            revealed.delete(id);
            return;
        }
        const heads = Array.from(wrap.querySelectorAll(HEAD)), bodies = Array.from(wrap.querySelectorAll(BODY));
        let lines = 1;
        if (reduced) {
            [...heads, ...bodies].forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "linear" }));
            nudgeFromCorner(wrap);
            return;
        }
        for (const h of heads) {
            if (h.dataset.split)
                continue;
            h.dataset.split = "1";
            const words = splitWords(h), tops = [];
            for (const w of words) {
                const t = Math.round(w.parentElement.getBoundingClientRect().top / 6);
                let k = tops.indexOf(t);
                if (k < 0) {
                    tops.push(t);
                    tops.sort((a, b) => a - b);
                    k = tops.indexOf(t);
                }
                w._l = t;
            }
            for (const w of words) {
                const k = tops.indexOf(w._l);
                lines = Math.max(lines, k + 1);
                w.animate([{ transform: "translateY(105%)" }, { transform: "none" }], { duration: 800, delay: k * 100, easing: EXPO, fill: "backwards" });
            }
        }
        bodies.forEach((b) => b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 150 + (lines - 1) * 100, easing: "ease-out", fill: "backwards" }));
        nudgeFromCorner(wrap);
    }
    // ---------- tiers, resize ----------
    function applyTier() {
        lens.uniforms.uOn.value = tier === 2 ? 1 : 0;
        // tier 0: the portal target is encoded to sRGB while it is drawn (three only does that for XR targets, hence the flag), so translucent
        // layers blend in the same space as on the screen path and the door matches the next section's first frame
        for (const rt of portalRTs) {
            rt.isXRRenderTarget = tier === 0;
            rt.texture.colorSpace = tier === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        }
        if ((tier === 0) !== ("PORTAL_ENCODED" in portalMat.defines)) {
            if (tier === 0)
                portalMat.defines.PORTAL_ENCODED = "";
            else
                delete portalMat.defines.PORTAL_ENCODED;
            portalMat.needsUpdate = true;
        }
        renderer.toneMapping = tier === 0 ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; // tier 0 has no output pass; un-mapped keeps the portal frame identical to the direct frame (the clear colour is never tone-mapped)
        slots.forEach((s) => s?.kit.setTier(tier));
        stats.tier = tier;
    }
    function resize(scaleOnly = false) {
        const w = innerWidth, h = innerHeight;
        pe = pr * scale;
        renderer.setPixelRatio(pe);
        renderer.setSize(w, h, false);
        composer.setPixelRatio(pe);
        composer.setSize(w, h);
        bloom.resolution.set(w / 2, h / 2);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        shared.uPr.value = pe;
        lens.uniforms.uRes.value.set(w * pe, h * pe);
        lens.uniforms.uMax.value = 6 * pe;
        lens.uniforms.tDepth.value = composer.renderTarget2.depthTexture;
        portalMat.uniforms.uRes.value.set(w * pe, h * pe);
        if (scaleOnly)
            return;
        portalHalf.setSize(Math.max(2, Math.round(w * pr * 0.5)), Math.max(2, Math.round(h * pr * 0.5)));
        portalFull.setSize(Math.max(2, Math.round(w * pr)), Math.max(2, Math.round(h * pr)));
        spacer.style.height = `${(totalVH + 1) * h}px`;
        slots.forEach((s) => s?.kit.resize(w, h, pr));
        applyTier();
    }
    // ---------- pointer, scroll, camera ----------
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, last: -1e9 };
    const onMove = (e) => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1; pointer.last = performance.now(); };
    addEventListener("pointermove", onMove);
    const onResize = () => resize();
    addEventListener("resize", onResize);
    let g = 0, gVel = 0, yaw = 0, pitch = 0;
    const UP = new THREE.Vector3(0, 1, 0), off = new THREE.Vector3(), axis = new THREE.Vector3(), look = new THREE.Vector3();
    function applyPose(p, par) {
        if (p.shift && (p.shift[0] || p.shift[1]))
            camera.setViewOffset(innerWidth, innerHeight, p.shift[0] * innerWidth, p.shift[1] * innerHeight, innerWidth, innerHeight);
        else if (camera.view)
            camera.clearViewOffset();
        look.set(...p.look);
        off.set(...p.pos).sub(look).applyAxisAngle(UP, -yaw * par);
        axis.crossVectors(UP, off).normalize();
        if (axis.lengthSq() > 0.5)
            off.applyAxisAngle(axis, pitch * par);
        if (camera.fov !== p.fov) {
            camera.fov = p.fov;
            camera.updateProjectionMatrix();
        }
        camera.position.copy(look).add(off);
        camera.lookAt(look);
        camera.updateMatrixWorld();
    }
    // ---------- stop-aware scroll ----------
    // u = intent in stop units (float): wheel/touch deltas move it, never more than one stop from `rest` (the stop last settled on); the progress g
    // chases the position of u with a critically damped spring. When input pauses u snaps to the next stop (>15% of the way) or back.
    const DWELL = 450, SETTLE = 120, PX_WHEEL = 400, PX_TOUCH = 250, OM = 5.5, OM_PASSAGE = 4, EPS = 0.003, ARR = 0.015;
    let rest = 0, u = 0, arrived = true, lockUntil = 0, lastIn = 0, lastWheel = -1e9, prevAbs = 0, prevSign = 0, peak = 0, trainDead = false, touching = false;
    const nStops = () => NG + (loops() ? 1 : 0);
    const Gat = (k) => (k < NG ? G[k] : END_G);
    const posAt = (x) => { const n = nStops(); if (n < 2)
        return Gat(0); const i = Math.min(n - 2, Math.max(0, Math.floor(x))); return Gat(i) + (Gat(i + 1) - Gat(i)) * (x - i); };
    const secAt = (k) => (k < NG ? secOf[k] : -1);
    // lazy warm-up: a move toward a section that is not ready yet is held (and started the moment it is ready) instead of drawing it with unlinked programs
    const okSec = (k) => !lazy || (secReady[secOf[Math.min(rest, NG - 1)]] && (k >= NG ? secReady[LAST] && secReady[0] : secReady[secOf[Math.max(0, Math.min(k, NG - 1))]]));
    const needSec = (k) => (!secReady[secOf[Math.min(rest, NG - 1)]] ? secOf[Math.min(rest, NG - 1)] : k >= NG ? (secReady[LAST] ? 0 : LAST) : secOf[Math.max(0, Math.min(k, NG - 1))]);
    const hold = (dir, now) => { if (!holdDir)
        holdAt = now; holdDir = dir; wantSec = needSec(rest + dir); };
    const feed = (du, now) => {
        let nu = Math.min(nStops() - 1, Math.max(0, rest - 1, Math.min(rest + 1, u + du)));
        if (nu > rest && !okSec(rest + 1)) {
            nu = rest;
            hold(1, now);
        }
        else if (nu < rest && !okSec(rest - 1)) {
            nu = rest;
            hold(-1, now);
        }
        if (nu !== u) {
            u = nu;
            arrived = false;
        }
        lastIn = now;
    };
    const step = (dir) => { const now = performance.now(); if (now < lockUntil || !arrived)
        return; feed(dir, now); };
    const settleAt = (k) => { u = rest = k; arrived = true; lockUntil = performance.now() + DWELL; };
    const onWheel = (e) => {
        if (e.ctrlKey || pinned !== null)
            return;
        e.preventDefault();
        const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
        if (!d)
            return;
        const now = performance.now(), a = Math.abs(d), sg = Math.sign(d);
        // a new push, not the decaying tail of the last one: a pause, a direction change, a stronger event, or deltas still near the train's peak
        // (a momentum tail shrinks well below its peak within a few events; a deliberate steady scroll does not)
        if (now - lastWheel > 150 || sg !== prevSign)
            peak = 0;
        peak = Math.max(a, peak * 0.998);
        if (now - lastWheel > 150 || sg !== prevSign || a > prevAbs * 1.15 + 2 || a >= 0.7 * peak)
            trainDead = false;
        lastWheel = now;
        prevAbs = a;
        prevSign = sg;
        if (trainDead || now < lockUntil)
            return;
        feed(d / PX_WHEEL, now);
    };
    let ty = 0;
    const onTS = (e) => { touching = e.touches.length === 1; if (touching)
        ty = e.touches[0].clientY; };
    const onTM = (e) => { if (pinned !== null || e.touches.length !== 1)
        return; e.preventDefault(); const y = e.touches[0].clientY, now = performance.now(), dy = ty - y; ty = y; if (now >= lockUntil)
        feed(dy / PX_TOUCH, now); };
    const onTE = () => { touching = false; lastIn = 0; };
    const onKey = (e) => {
        if (pinned !== null || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey)
            return;
        const t = e.target;
        if (t?.closest?.("input,textarea,select,[contenteditable]") || (e.key === " " && t?.closest?.("button,a,summary")))
            return;
        const k = e.key;
        if (k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey))
            step(1);
        else if (k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey))
            step(-1);
        else if (k === "Home")
            jumpTo(0);
        else if (k === "End")
            jumpTo(NG - 1);
        else
            return;
        e.preventDefault();
    };
    addEventListener("wheel", onWheel, { passive: false });
    addEventListener("touchstart", onTS, { passive: true });
    addEventListener("touchmove", onTM, { passive: false });
    addEventListener("touchend", onTE);
    addEventListener("touchcancel", onTE);
    addEventListener("keydown", onKey);
    // sections ask the page to scroll (hero pill: scrollTo below the fold): the page no longer scrolls natively, so that means one stop
    const nativeScrollTo = window.scrollTo.bind(window);
    window.scrollTo = (a, b) => { const top = typeof a === "object" ? a?.top : b; if (typeof top !== "number")
        return; const cur = scrollY; if (top > cur + 1)
        step(1);
    else if (top < cur - 1)
        step(-1); };
    function jump(k) { g = G[k]; gVel = 0; settleAt(k); }
    function jumpTo(k) {
        if (lazy && !(secReady[secOf[k]] && secReady[secOf[Math.min(rest, NG - 1)]])) {
            pendingJump = k;
            pendingAt = performance.now();
            wantSec = secReady[secOf[Math.min(rest, NG - 1)]] ? secOf[k] : secOf[Math.min(rest, NG - 1)];
            return;
        }
        pendingJump = -1;
        jump(k);
    }
    // ---------- frame ----------
    let lastIdx = -1, moving = false, fastT = 0, stepT = 0;
    const prevPos = new THREE.Vector3(), prevQ = new THREE.Quaternion();
    document.addEventListener("visibilitychange", () => { frames = 0; acc = 0; });
    let lowPower = false, skipOdd = false, dropPending = false, slowWin = 0;
    const fts = new Array(30).fill(0);
    let last = performance.now(), clock = 0, rafId = 0, frames = 0, acc = 0, cpu = 0, frames_total = 0;
    const adaptive = forcedTier === null && frozen === null && pinned === null;
    // always-on light GPU timing: one EXT_disjoint_timer_query_webgl2 query around every 8th frame (no readPixels, no finish). The adaptive drop needs this evidence
    // (a starved main thread shows up as long frames but not as GPU time); without the extension a drop is a trial that is undone if it did not help.
    const tgl = renderer.getContext(), tqExt = tgl.getExtension("EXT_disjoint_timer_query_webgl2");
    let tqPend = null, tqN = 0;
    const gpuS = [];
    const gpuMed = () => gpuS.length < 3 ? 0 : [...gpuS].sort((a, b) => a - b)[gpuS.length >> 1]; // ms, median of the last 5 samples; 0 = no evidence
    function tqPoll() {
        if (!tqPend || !tgl.getQueryParameter(tqPend, tgl.QUERY_RESULT_AVAILABLE))
            return;
        if (!tgl.getParameter(tqExt.GPU_DISJOINT_EXT)) {
            gpuS.push(Number(tgl.getQueryParameter(tqPend, tgl.QUERY_RESULT)) / 1e6);
            if (gpuS.length > 5)
                gpuS.shift();
            stats.gpuLive = Math.round(gpuMed() * 10) / 10;
        }
        tgl.deleteQuery(tqPend);
        tqPend = null;
    }
    let livePose = null, winM = 0, trial = null, adaptOff = false; // no timer extension: the last drop is on trial until two windows prove it helped
    function frame(now) {
        rafId = requestAnimationFrame(frame);
        if (document.hidden) {
            last = now;
            return;
        } // no rendering in a hidden tab
        if (gating) {
            last = now;
            return;
        } // nothing is drawn under the preloader: a draw before the programs are ready blocks on every one of them
        // a machine that has already dropped quality renders every other frame while nothing moves (settled on a stop, pointer still)
        const half = lowPower && pinned === null && frozen === null && arrived && !touching && now - lastIn > 1500 && now - pointer.last > 1500;
        if (half && (skipOdd = !skipOdd))
            return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const still = reduced || frozen !== null;
        if (!still)
            clock += dt;
        const t = frozen ?? (reduced ? 0 : clock), sdt = still ? 0 : dt;
        if (lazy) {
            if (holdDir) {
                if (now - holdAt > 8000)
                    holdDir = 0;
                else if (okSec(rest + holdDir) && now >= lockUntil && arrived) {
                    const d = holdDir;
                    holdDir = 0;
                    wantSec = -1;
                    step(d);
                }
            }
            if (pendingJump >= 0 && secReady[secOf[pendingJump]] && secReady[secOf[Math.min(rest, NG - 1)]]) {
                const k = pendingJump;
                wantSec = -1;
                jumpTo(k);
            }
            const w = (holdDir !== 0 && now - holdAt > 300) || (pendingJump >= 0 && now - pendingAt > 300); // a subtle hint on the dock only when the wait is long enough to notice
            if (w !== waitOn) {
                waitOn = w;
                document.documentElement.toggleAttribute("data-wait", w);
            }
        }
        // progress: damped chase of the scroll position (in viewport heights), then section + local p from it
        if (pinned !== null) {
            g = starts[0] + pinned * spans[0];
            gVel = 0;
        }
        else {
            const top = nStops() - 1;
            if (u > top)
                u = top;
            if (u !== Math.round(u) && !touching && (reduced || now - lastIn > SETTLE)) {
                const r = u > rest + 0.15 ? Math.min(top, rest + 1) : u < rest - 0.15 ? Math.max(0, rest - 1) : rest;
                if (r !== u) {
                    u = r;
                    arrived = false;
                }
            }
            const tg = posAt(u);
            if (reduced)
                g = tg;
            else {
                const om = secAt(Math.round(u)) !== secAt(rest) ? OM_PASSAGE : OM, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = g - tg, tmp = (gVel + om * d) * dt;
                gVel = (gVel - om * tmp) * ex;
                g = tg + (d + tmp) * ex;
            }
            if (u === Math.round(u)) { // "arrived" (dwell starts) a hair before the spring has fully settled, so the exponential tail does not delay the next move
                const dd = Math.abs(g - tg);
                if (dd < Math.max(ARR, 0.02 * Math.abs(tg - Gat(rest))) && (!arrived || rest !== u)) {
                    settleAt(u);
                    trainDead = now - lastWheel < 150;
                }
                if (dd < EPS) {
                    g = tg;
                    gVel = 0;
                }
            }
        }
        let idx = 0;
        while (idx < defs.length - 1 && g >= starts[idx + 1])
            idx++;
        if (Math.abs(scrollY - g * innerHeight) > 0.5)
            nativeScrollTo(0, g * innerHeight); // mirror, so scrollY (and scroll listeners) still follow the page position
        let p = clamp01((g - starts[idx]) / spans[idx]);
        // loop: the last section's door shows the first section; at the very end of the page jump to the top (frame after == what the door showed)
        if (idx === LAST && loops() && p >= WRAP_AT && pinned === null) {
            g = 0;
            gVel = 0;
            idx = 0;
            p = 0;
            settleAt(0);
            trainDead = true;
            g = G[0];
            stats.wraps = (stats.wraps ?? 0) + 1;
        }
        if (idx !== activeIdx) {
            const s0 = performance.now();
            setActive(idx);
            stats.tSwap = Math.round(performance.now() - s0);
        }
        const cur = slots[idx], next = slots[idx + 1] ?? (idx === LAST && loops() ? slots[0] : null);
        // pointer parallax state (hero damping, plus a slow idle drift)
        const idle = now - pointer.last > 5000;
        if (idle) {
            pointer.tx = 0;
            pointer.ty = 0;
        }
        const k = 1 - Math.pow(1 - 0.06, sdt * 60 || 0), rad = Math.PI / 180, drift = idle && !still ? 1 : 0;
        pointer.x += (pointer.tx - pointer.x) * k;
        pointer.y += (pointer.ty - pointer.y) * k;
        const live = !reduced && frozen === null;
        yaw += ((live ? pointer.x * 3 + drift * 0.8 * Math.sin((t / 16) * Math.PI * 2) : 0) * rad - yaw) * (live ? k : 1);
        pitch += ((live ? pointer.y * 1.5 + drift * 0.5 * Math.sin((t / 16) * Math.PI * 2 + 1.3) : 0) * rad - pitch) * (live ? k : 1);
        if (livePose)
            applyPose(livePose.pose, livePose.par); // background warm-up poses the shared camera at other sections' shots between frames; an update() that reads the camera (the hero's elevation lights) must see the live one, or that frame is drawn black
        renderer.info.reset();
        cur.sec.update(t, p, sdt, { x: pointer.x, y: pointer.y });
        const door = cur.sec.door;
        const passage = !!(door && next && p > PASSAGE_START);
        const c0 = performance.now();
        let tq = null;
        if (tqExt) {
            tqPoll();
            if (!tqPend && ++tqN % 8 === 0 && adaptive) {
                tq = tgl.createQuery();
                tgl.beginQuery(tqExt.TIME_ELAPSED_EXT, tq);
            }
        }
        if (cur.portal)
            cur.portal.visible = false;
        lens.uniforms.uK.value = 0;
        if (passage) {
            next.sec.update(t, 0, sdt, { x: pointer.x, y: pointer.y });
            if (!cur.portal) {
                cur.portal = new THREE.Mesh(door.geometry, portalMat);
                door.add(cur.portal);
            }
            cur.portal.renderOrder = (door.renderOrder ?? 0) + 1;
            cur.portal.layers.set(1); /* keep out of planar reflections */
            cur.portal.visible = true;
            portalMat.uniforms.uMix.value = smooth(PASSAGE_START, PASSAGE_START + 0.06, p);
            const sc = p > 0.9 ? 1 : 0.5, prt = sc === 1 ? portalFull : portalHalf;
            portalMat.uniforms.tMap.value = prt.texture;
            lens.uniforms.tDepthN.value = prt.depthTexture;
            const np = next.sec.pose(0);
            applyPose(np, next.sec.parallax ?? 1);
            lens.uniforms.uFocusN.value = Math.max(0.15, np.focus);
            lens.uniforms.uK.value = smooth(0.9, 0.98, p);
            shared.uPr.value = pr * sc;
            renderer.setRenderTarget(prt);
            const r0 = performance.now();
            renderer.render(next.sec.scene, camera);
            stats.tPortal = Math.round((performance.now() - r0) * 10) / 10;
            renderer.setRenderTarget(null);
            shared.uPr.value = pe;
        }
        const pose = cur.sec.pose(p);
        applyPose(pose, cur.sec.parallax ?? 1);
        livePose = { pose, par: cur.sec.parallax ?? 1 };
        lens.uniforms.uFocus.value = Math.max(0.15, pose.focus);
        lens.uniforms.uApert.value = pose.aperture ?? 22;
        lens.uniforms.uTime.value = t % 100;
        // while the camera moves fast the depth-of-field pass takes fewer taps. (Move-time dynamic resolution was removed: each size change reallocated 2880x1800 targets at DPR 2, a 40-75 ms frame per step.)
        if (adaptive) {
            if (idx !== lastIdx) {
                lastIdx = idx;
                prevPos.copy(camera.position);
                prevQ.copy(camera.quaternion);
            }
            const speed = (camera.position.distanceTo(prevPos) / Math.max(0.3, pose.focus) + camera.quaternion.angleTo(prevQ)) / Math.max(dt, 0.004);
            prevPos.copy(camera.position);
            prevQ.copy(camera.quaternion);
            if (speed > 0.6) {
                fastT = now;
                moving = true;
            }
            else if (moving && now - fastT > 90)
                moving = false;
            lens.uniforms.uTaps.value = moving ? 6 : 12;
        }
        cur.kit.updatePins(camera, innerWidth, innerHeight);
        if (tier === 0)
            renderer.render(cur.sec.scene, camera);
        else {
            renderPass.scene = cur.sec.scene;
            composer.render();
        }
        if (tq) {
            tgl.endQuery(tqExt.TIME_ELAPSED_EXT);
            tqPend = tq;
        }
        const spent = performance.now() - c0;
        cpu = cpu ? cpu * 0.9 + spent * 0.1 : spent;
        // stats (and optional readout)
        const inf = renderer.info;
        Object.assign(stats, { wrapSoon: idx === LAST && loops() && arrived, g, stop: rest, stops: G, frames: ++frames_total, section: cur.def.id, p, tier, pr, scale, cpuMs: cpu, calls: inf.render.calls, tris: inf.render.triangles, passage, alive: slots.filter(Boolean).length, progs: inf.programs?.length, geos: inf.memory.geometries, texs: inf.memory.textures });
        if (frames_total > 3)
            stats.ready = true;
        if (dbg && frames_total % 10 === 0)
            dbg.textContent = `${cur.def.id}${passage ? " > " + next.def.id : ""}\np ${p.toFixed(3)}  tier ${tier}  pr ${pr}\nframe ${(acc / Math.max(1, frames) * 1000 || 0).toFixed(1)} ms  cpu ${cpu.toFixed(2)} ms\ncalls ${inf.render.calls}  tris ${inf.render.triangles}`;
        // adaptive: drop pixel ratio first, then the tier, if the machine cannot hold ~55 fps. 30-frame windows, two slow ones in a row (or one very slow);
        // the drop itself waits until the page is settled on a stop, because a resize mid-move is a visible hitch.
        if (document.body.dataset.boot === "wait" || (lazy && (benchPending || !secReady.every(Boolean)))) {
            frames = acc = 0;
            dropPending = false;
            slowWin = 0;
        }
        else {
            const d = half ? dt / 2 : dt;
            acc += d;
            fts[frames] = d;
        } // the warm-up stalls (preloader, background warm-up, benchmark) are not a slow machine: no adaptive drop counts them
        if (++frames === 30) {
            if (adaptive && !adaptOff && !document.hidden) {
                const m = [...fts].sort((x, y) => x - y)[15]; /* median: a few load spikes (a stall, another process) are not a slow GPU */
                if (trial) { // no timer extension: judge the last drop on the next two windows; keep it only if it made frames at least 25% faster
                    trial.ms.push(m);
                    if (trial.ms.length === 2) {
                        if ((trial.ms[0] + trial.ms[1]) / 2 > trial.base * 0.75) {
                            pr = trial.pr;
                            tier = trial.tier;
                            resize();
                            redraw(slots[activeIdx]);
                            dropped.length = 0;
                            lowPower = false;
                            adaptOff = true;
                            stats.trialUndone = true;
                        }
                        trial = null;
                    }
                }
                else if (m > 0.045 || (m > 0.0182 && ++slowWin >= 2)) {
                    slowWin = 0; // GPU evidence: the measured GPU time of a frame must be most of the frame time (CPU starvation is not a slow GPU)
                    if (tqExt ? gpuMed() > m * 1000 * 0.6 : true)
                        dropPending = true;
                }
                else if (m <= 0.0182)
                    slowWin = 0;
                winM = m;
                stats.winMs = Math.round(m * 10000) / 10;
            }
            frames = 0;
            acc = 0;
        }
        if (dropPending && arrived && !moving) {
            dropPending = false;
            const p0 = { tier, pr };
            if (dropQuality()) {
                redraw(cur);
                if (!tqExt)
                    trial = { ...p0, base: winM, ms: [] };
            }
            gpuS.length = 0;
            frames = 0;
            acc = 0;
        }
        else if (adaptive && !adaptOff && lowPower && !recoverTried && dropped.length && arrived && !moving && !touching && !document.hidden && now - lastIn > 10000 && now - pointer.last > 3000 && document.body.dataset.boot !== "wait") {
            tryRecover(cur);
            frames = 0;
            acc = 0;
        }
    }
    const dropped = [];
    let recoverTried = false;
    // a pixel-ratio change reallocates the canvas (blank until the next draw): draw the same frame again at once so the swap is never presented empty
    function redraw(cur) { if (tier === 0)
        renderer.render(cur.sec.scene, camera);
    else {
        renderPass.scene = cur.sec.scene;
        composer.render();
    } }
    function dropQuality() {
        if (pr > 1) {
            pr = Math.max(1, pr - 0.25);
            resize();
            dropped.push("pr");
        }
        else if (tier > 0) {
            tier = (tier - 1);
            applyTier();
            dropped.push("tier");
        }
        else
            return false;
        lowPower = true;
        return true;
    }
    // one cautious recovery: after 10 s settled with no input, undo the last drop, time three synchronous frames of the current scene at that quality
    // and take the step back if they are still comfortable (< 14 ms of GPU time); it is tried once per page, so it can never oscillate
    function tryRecover(cur) {
        recoverTried = true;
        const k = dropped.pop();
        if (!k)
            return;
        if (k === "pr") {
            pr = Math.min(Math.min(window.devicePixelRatio || 1, PR_CAP), pr + 0.25);
            resize();
        }
        else {
            tier = (tier + 1);
            applyTier();
        }
        const gl = renderer.getContext(), px = new Uint8Array(4), ts = [];
        for (let i = 0; i < 4; i++) {
            const t1 = performance.now();
            if (tier === 0)
                renderer.render(cur.sec.scene, camera);
            else {
                renderPass.scene = cur.sec.scene;
                composer.render();
            }
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            if (i)
                ts.push(performance.now() - t1);
        }
        ts.sort((a, b) => a - b);
        stats.recoverMs = Math.round(ts[0] * 10) / 10;
        if (ts[0] > 14) {
            dropQuality();
            redraw(cur);
        }
        else
            lowPower = dropped.length > 0; // the fastest of three: a descheduled sample must not read as a slow GPU
        stats.recovered = ts[0] <= 14;
    }
    function goTo(id, p) {
        const i = defs.findIndex((d) => d.id === id);
        if (i < 0)
            return;
        const ks = G.map((_, k) => k).filter((k) => secOf[k] === i), want = starts[i] + clamp01(p ?? 0) * spans[i];
        jumpTo(p === undefined ? ks[0] : ks.reduce((a, k) => (Math.abs(G[k] - want) < Math.abs(G[a] - want) ? k : a), ks[0]));
    }
    // Warm-up. Every section is built once and kept (nothing is built, compiled or uploaded during scroll).
    // First every section's programs are queued for parallel compilation (KHR_parallel_shader_compile) against the linear target the post chain and
    // the portals draw into, in both light sets (natural, and everything shown); nothing is drawn until a section's programs report ready, because a
    // draw with an unlinked program blocks the page on it (a cold GPU cache: 28 s of blocking for ~380 programs). Then each section is drawn once at
    // every warm pose. The preloader waits for the first WARM_GATE sections always and for the rest only within WARM_BUDGET ms; whatever is left
    // finishes in the background, one section at a time.
    let settle;
    const settled = new Promise((r) => (settle = r));
    const holdBg = () => document.body.dataset.boot === "wait" && !opts.settle; // the old preloader wipe goes first; the poster does not mind
    const fast = () => !!opts.settle && !!document.body.dataset.poster; // covered by the poster: bigger slices, no pacing
    const WARM_GATE = 2, WARM_BUDGET = 6000;
    let dead = false, gating = true, benchPending = true; // benchPending: the quality benchmark has not run yet (lazy: it runs after every section is warm)
    async function warm() {
        const n = defs.length, total = lazy ? 3 : n * 3 + 1, t0 = performance.now();
        let done = 0, shown = 0;
        const CW = 10; /* weight of the compile wait, in steps */
        const report = () => { const ps = renderer.info.programs ?? []; const f = ps.length ? ps.filter((x) => x.isReady()).length / ps.length : 0; shown = Math.max(shown, Math.min(1, (done + CW * f) / (total + CW))); opts.onProgress?.(shown); }; // the bar keeps moving while the compiler works
        const step = () => { done++; report(); };
        const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
        // a warm-up full frame goes to the canvas only while something covers it (poster, preloader, gate); once the page is live it goes into the composer's own buffer, so a draw that runs after the live frame in the same rAF phase never reaches the screen
        const draw = (sc) => { const covered = gating || fast() || document.body.dataset.boot === "wait"; if (tier === 0) {
            if (covered)
                renderer.render(sc, camera);
            else
                cheap(sc);
        }
        else {
            renderPass.scene = sc;
            composer.renderToScreen = covered;
            try {
                composer.render();
            }
            finally {
                composer.renderToScreen = true;
            }
        } };
        const cheap = (sc) => { renderer.setRenderTarget(portalHalf); renderer.render(sc, camera); renderer.setRenderTarget(null); }; // same programs as the post chain's target, a quarter of the pixels
        const rearm = (sc) => sc.traverse((o) => { if (o.isLight && o.shadow)
            o.shadow.needsUpdate = true; }); // the one-representative draws above consume a pending shadow refresh with most of the scene hidden: schedule it again
        const queue = (sc) => { renderer.setRenderTarget(portalHalf); try {
            return renderer.compileAsync(sc, camera).catch(() => undefined);
        }
        catch {
            return Promise.resolve();
        }
        finally {
            renderer.setRenderTarget(null);
        } }; // the target decides the program variant
        const showAll = (sc) => { const hidden = [], culled = []; sc.traverse((o) => { if (o.frustumCulled) {
            culled.push(o);
            o.frustumCulled = false;
        } if (!o.visible) {
            hidden.push(o);
            o.visible = true;
        } }); return () => { hidden.forEach((o) => (o.visible = false)); culled.forEach((o) => (o.frustumCulled = true)); }; };
        const jobs = [];
        // every state warmOne draws is queued first: everything shown, each warm pose, then the natural running state (a light toggled by update() is a new variant)
        async function queueOne(i) {
            ensure(i);
            const s = slots[i];
            if (!s)
                return;
            const sc = s.sec.scene, q = [], pz = s.sec.pose(0), still = { x: 0, y: 0 };
            applyPose(pz, 0);
            const restore = showAll(sc);
            q.push(queue(sc));
            for (const wpz of s.sec.warmPoses?.() ?? []) {
                applyPose(wpz, 0);
                s.sec.update(0, 0, 0.016, still);
                q.push(queue(sc));
            }
            applyPose(pz, 0);
            s.sec.update(0, 0, 0.016, still);
            applyPose(pz, 0);
            restore();
            q.push(queue(sc));
            jobs[i] = Promise.all(q);
            step();
            await nextFrame();
        }
        // draw one representative per distinct material (everything else hidden) per step, as many per frame as fit in ~8 ms: on a cold shader cache the first
        // draw of each program is where the GPU process builds its pipeline (it blocks), and one program per frame keeps that to ~30 ms instead of seconds at once
        async function slicedDraw(sc, prep, after, budget = fast() ? 24 : 8) {
            const rend = [];
            sc.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite)
                rend.push(o); });
            const eff = (o) => { for (let p = o; p; p = p.parent)
                if (!p.visible)
                    return false; return true; };
            const seen = new Set(), reps = [];
            const u0 = prep();
            for (const o of rend) {
                if (!eff(o) || !o.material)
                    continue;
                const ms = Array.isArray(o.material) ? o.material : [o.material];
                const k = ms.map((m) => m.uuid).join() + "|" + (o.geometry?.uuid ?? "") + // one draw per material AND geometry: each mesh's buffers are uploaded now, not at its first real draw
                    (o.isInstancedMesh ? "i" : "") + (o.isPoints ? "p" : "") + (o.isLine ? "l" : "");
                if (!seen.has(k)) {
                    seen.add(k);
                    reps.push(o);
                }
            }
            u0?.();
            let t1 = performance.now();
            for (const rep of reps) {
                if (dead)
                    return;
                const u = prep();
                const vis = rend.map((o) => o.visible), cul = rep.frustumCulled;
                rend.forEach((o) => (o.visible = false));
                rep.visible = true;
                rep.frustumCulled = false;
                try {
                    cheap(sc);
                }
                finally {
                    rend.forEach((o, j) => (o.visible = vis[j]));
                    rep.frustumCulled = cul;
                    u?.();
                }
                if (performance.now() - t1 > budget) {
                    after?.();
                    await nextFrame();
                    t1 = performance.now();
                }
            }
            after?.();
        }
        async function warmOne(i, bg = false) {
            let ok = false;
            void jobs[i].then(() => (ok = true));
            while (!ok && !dead) {
                report();
                await nextFrame();
            }
            const s = slots[i];
            if (!s || dead)
                return;
            const sc = s.sec.scene, tex = new Set(), still = { x: 0, y: 0 };
            sc.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms)
                for (const k of Object.keys(m))
                    if (m[k] && m[k].isTexture)
                        tex.add(m[k]); });
            const pz = s.sec.pose(0);
            if (bg) {
                let t1 = performance.now();
                for (const x of tex) {
                    renderer.initTexture(x);
                    if (performance.now() - t1 > (fast() ? 24 : 8)) {
                        await nextFrame();
                        t1 = performance.now();
                    }
                }
                step();
                const natural = () => { applyPose(pz, 0); s.sec.update(0, 0, 0.016, still); applyPose(pz, 0); }; // the update reads the camera: pose first
                await slicedDraw(sc, () => { applyPose(pz, 0); return showAll(sc); }, () => applyPose(pz, 0));
                for (const wpz of s.sec.warmPoses?.() ?? [])
                    await slicedDraw(sc, () => { applyPose(wpz, 0); s.sec.update(0, 0, 0.016, still); }, natural);
                await slicedDraw(sc, natural);
                rearm(sc);
                step();
                if (i === 1)
                    for (const rt of portalRTs) {
                        applyPose(pz, 0);
                        renderer.setRenderTarget(rt);
                        renderer.render(sc, camera);
                        renderer.setRenderTarget(null);
                        await nextFrame();
                    } // the passage path, both sizes
                s.sec.update(0, 0, 0.016, still);
                applyPose(pz, 0);
                const door = s.sec.door; // the portal material on this door: one program, but each door geometry is uploaded
                if (door && (i < n - 1 || loops())) {
                    s.portal ??= new THREE.Mesh(door.geometry, portalMat);
                    if (!s.portal.parent)
                        door.add(s.portal);
                    s.portal.layers.set(1);
                    s.portal.visible = true;
                    portalMat.uniforms.uMix.value = 1;
                    applyPose(s.sec.pose(1), 0);
                    cheap(s.sec.scene);
                    s.portal.visible = false;
                }
                if (i === LAST && loops() && slots[0]) {
                    const h = slots[0];
                    h.sec.update(0, 0, 0.016, { x: 0, y: 0 });
                    for (const rt of portalRTs) {
                        applyPose(h.sec.pose(0), 0);
                        renderer.setRenderTarget(rt);
                        renderer.render(h.sec.scene, camera);
                        renderer.setRenderTarget(null);
                    }
                } // the wrap passage: the first section into both portal targets
                applyPose(pz, 0);
                return;
            }
            const restore = showAll(sc);
            tex.forEach((x) => renderer.initTexture(x));
            step();
            applyPose(pz, 0);
            if (i < 2)
                draw(sc);
            else
                cheap(sc); // the post chain's programs and targets are shared: two full frames are enough
            for (const wpz of s.sec.warmPoses?.() ?? []) {
                applyPose(wpz, 0);
                s.sec.update(0, 0, 0.016, still);
                cheap(sc);
            }
            applyPose(pz, 0);
            s.sec.update(0, 0, 0.016, still);
            applyPose(pz, 0);
            if (i === 1)
                for (const rt of portalRTs) {
                    applyPose(pz, 0);
                    renderer.setRenderTarget(rt);
                    renderer.render(sc, camera);
                    renderer.setRenderTarget(null);
                } // the passage path, both sizes
            restore();
            step();
            applyPose(pz, 0);
            cheap(sc); // and once in its natural entry state (the visible-light set is part of a program's key; this is what a passage shows)
            const door = s.sec.door; // the portal material on this door: one program, but each door geometry is uploaded
            if (door && (i < n - 1 || loops())) {
                s.portal ??= new THREE.Mesh(door.geometry, portalMat);
                if (!s.portal.parent)
                    door.add(s.portal);
                s.portal.layers.set(1);
                s.portal.visible = true;
                portalMat.uniforms.uMix.value = 1;
                applyPose(s.sec.pose(1), 0);
                cheap(s.sec.scene);
                s.portal.visible = false;
            }
            if (i === LAST && loops() && slots[0]) {
                const h = slots[0];
                h.sec.update(0, 0, 0.016, { x: 0, y: 0 });
                for (const rt of portalRTs) {
                    applyPose(h.sec.pose(0), 0);
                    renderer.setRenderTarget(rt);
                    renderer.render(h.sec.scene, camera);
                    renderer.setRenderTarget(null);
                }
            } // the wrap passage: the first section into both portal targets
            applyPose(pz, 0);
        }
        async function runBench() {
            if (adaptive) { // short benchmark under the preloader: start at a quality this machine can hold instead of discovering it by dropping frames
                const h = slots[0], gl = renderer.getContext(), px = new Uint8Array(4);
                const once = () => { const t1 = performance.now(); applyPose(h.sec.pose(0), 0); draw(h.sec.scene); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t1; };
                for (let round = 0; round < 4; round++) {
                    once();
                    const ms = Math.min(...Array.from({ length: 6 }, once)); // the minimum of six: a descheduled sample (CPU starvation) must not lower the quality
                    stats.bench = Math.round(ms * 10) / 10;
                    if (ms < 20 || !dropQuality())
                        break;
                    await nextFrame();
                }
                stats.benchTier = tier;
                stats.benchPr = pr;
            }
        }
        // lazy: the gate is the hero's natural (wide shot) state only; everything else compiles in the background (compileAsync, never drawn before it is ready)
        async function warmLazy() {
            ensure(0);
            const s0 = slots[0], sc0 = s0.sec.scene, pz = s0.sec.pose(0), tex = new Set();
            const tw = (stats.tw = {});
            const mark = (k) => { tw[k] = Math.round(performance.now() - t0); };
            applyPose(pz, 0);
            s0.sec.update(0, 0, 0.016, { x: 0, y: 0 });
            applyPose(pz, 0);
            step();
            mark('start');
            // the post chain's own programs (bloom's blur and composite, the lens, the output) compile alongside the hero's, not on the first draw
            const ps = new THREE.Scene(), pgeo = new THREE.PlaneGeometry(2, 2);
            for (const m of [bloom.materialHighPassFilter, ...(bloom.separableBlurMaterials ?? []), bloom.compositeMaterial, bloom.blendMaterial, lens.material, outPass.material])
                if (m) {
                    const q = new THREE.Mesh(pgeo, m);
                    q.frustumCulled = false;
                    ps.add(q);
                }
            let ok = false;
            void Promise.all([queue(sc0), queue(ps)]).then(() => (ok = true));
            while (!ok && !dead) {
                report();
                await nextFrame();
            }
            mark('compiled');
            sc0.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms)
                for (const k of Object.keys(m))
                    if (m[k] && m[k].isTexture)
                        tex.add(m[k]); });
            tex.forEach((x) => renderer.initTexture(x));
            step();
            await nextFrame();
            mark('textures');
            // every program of the natural state gets one draw into the small offscreen target (same colour format, samples and depth format as the composer's, so the GPU pipelines are shared), a few per frame while the poster is up;
            // then two full frames for what only the composer path has (bloom, lens, output, the screen)
            applyPose(pz, 0);
            await slicedDraw(sc0, () => applyPose(pz, 0), undefined, 30);
            mark('pre-drawn');
            rearm(sc0);
            draw(sc0);
            await nextFrame();
            draw(sc0);
            step();
            mark('drawn');
            applyPose(pz, 0);
            gating = false;
            stats.warmMs = Math.round(performance.now() - t0);
            stats.warmGated = 1;
            opts.onProgress?.(1);
            const queued = defs.map(() => false), jobDone = defs.map(() => false);
            let inflight = 0;
            const calm = () => arrived && !touching && performance.now() - lastIn > 250;
            // the hero's deferred part (the under-desk movement, invisible at the wide shot) is built in small slices on idle frames; the hero's other shots are queued once it exists
            let built = !s0.sec.build;
            const buildStep = () => { if (dead || built)
                return; if (!holdBg() && calm() && s0.sec.build(fast() ? 24 : 5)) {
                built = true;
                stats.heroBuiltAt = Math.round(performance.now() - t0);
                return;
            } requestAnimationFrame(buildStep); };
            requestAnimationFrame(buildStep);
            // a section's overlay is shown once, invisibly (opacity ~0, no pointer events), so its first style, layout and raster are not paid when the visitor arrives
            const preShow = async (w) => {
                if (w.classList.contains("on"))
                    return;
                const wins = Array.from(w.querySelectorAll(".w-win")), keep = wins.map((e) => [e.style.getPropertyValue("visibility"), e.style.getPropertyValue("opacity")]);
                w.style.cssText = "display:block;opacity:.01;visibility:visible;pointer-events:none";
                wins.forEach((e) => { e.style.visibility = "visible"; e.style.opacity = ".01"; });
                await nextFrame();
                await nextFrame();
                w.style.cssText = "";
                wins.forEach((e, i) => { e.style.visibility = keep[i][0]; e.style.opacity = keep[i][1]; });
            };
            // the passage path once, on the hero (everything shares the programs): the lens with uK > 0 sampling the full-size portal target, and the portal material over the door
            const rehearse = () => {
                const h = slots[0];
                if (!h || tier === 0)
                    return;
                const pz = h.sec.pose(0);
                applyPose(pz, 0);
                h.sec.update(0, 0, 0.016, { x: 0, y: 0 });
                applyPose(pz, 0);
                h.portal ??= h.sec.door ? new THREE.Mesh(h.sec.door.geometry, portalMat) : null;
                if (!h.portal)
                    return;
                if (!h.portal.parent)
                    h.sec.door.add(h.portal);
                h.portal.layers.set(1);
                h.portal.visible = true;
                portalMat.uniforms.uMix.value = 0.5;
                portalMat.uniforms.tMap.value = portalFull.texture;
                lens.uniforms.tDepthN.value = portalFull.depthTexture;
                lens.uniforms.uK.value = 0.5;
                try {
                    draw(h.sec.scene);
                }
                finally {
                    h.portal.visible = false;
                    lens.uniforms.uK.value = 0;
                    applyPose(pz, 0);
                }
            };
            const pick = () => { if (wantSec >= 0 && !secReady[wantSec])
                return wantSec; if (!secReady[0])
                return 0; let best = -1, bd = 1e9; for (let j = 1; j < n; j++)
                if (!secReady[j]) {
                    const d = (j - Math.max(0, activeIdx) + n) % n || n;
                    if (d < bd) {
                        bd = d;
                        best = j;
                    }
                } return best; };
            const tick = async () => {
                if (dead)
                    return;
                if (holdBg()) {
                    setTimeout(tick, 100);
                    return;
                } // nothing in the background until the preloader wipe has painted
                try {
                    const i = pick();
                    if (i < 0 && benchPending && calm()) {
                        benchPending = false;
                        rehearse();
                        await nextFrame();
                        await runBench();
                    } // the benchmark waits for the GPU to be idle: after all background warm-up
                    if (i < 0) {
                        if (!benchPending) {
                            stats.warmDone = n;
                            settle();
                            return;
                        }
                        setTimeout(tick, 200);
                        return;
                    } // i >= 0 here means a section is still to warm
                    const go = calm() || wantSec >= 0 || document.hidden;
                    const c = queued[i] && jobDone[i] ? i : defs.findIndex((_, j) => queued[j] && jobDone[j] && !secReady[j]);
                    if (c >= 0 && go) {
                        const w0 = performance.now();
                        await warmOne(c, true);
                        await preShow(slots[c].wrap);
                        secReady[c] = true;
                        (stats.bgWarm ??= {})[defs[c].id] = Math.round(performance.now() - w0);
                        (stats.bgAt ??= {})[defs[c].id] = Math.round(performance.now() - t0);
                        stats.warmDone = secReady.filter(Boolean).length;
                    }
                    else if (!queued[i] && inflight < (fast() ? 4 : 2) && go && (i !== 0 || built)) {
                        queued[i] = true;
                        inflight++;
                        const q0 = performance.now();
                        await queueOne(i);
                        (stats.bgQueue ??= {})[defs[i].id] = Math.round(performance.now() - q0);
                        void jobs[i].then(() => { jobDone[i] = true; inflight--; });
                    }
                }
                catch (e) {
                    console.warn("background warm-up", e);
                }
                setTimeout(tick, fast() ? 0 : 60);
            };
            setTimeout(tick, 0);
        }
        if (lazy) {
            await warmLazy();
            return;
        }
        let i = 0;
        const gate = Math.min(n, WARM_GATE);
        for (let j = 0; j < gate && !dead; j++)
            await queueOne(j); // the opening sections first: nothing else is in the compiler's queue ahead of them
        for (; i < gate && !dead; i++) {
            await warmOne(i);
            await nextFrame();
        }
        for (let j = gate; j < n && !dead; j++)
            await queueOne(j);
        for (; i < n && !dead && performance.now() - t0 < WARM_BUDGET; i++) {
            await warmOne(i);
            await nextFrame();
        }
        await runBench();
        applyPose(slots[0].sec.pose(0), 0);
        gating = false;
        stats.warmMs = Math.round(performance.now() - t0);
        stats.warmGated = i;
        opts.onProgress?.(1);
        void (async () => { for (; i < n && !dead; i++) {
            await jobs[i];
            await new Promise((r) => setTimeout(r, 400));
            if (!dead)
                await warmOne(i);
            stats.warmDone = i + 1;
        } })();
    }
    resize();
    setActive(0);
    const ready = warm().catch((e) => console.warn("warm-up failed", e)).finally(() => { gating = false; if (!lazy)
        settle(); });
    rafId = requestAnimationFrame(frame);
    return {
        stats, ready, settled, goTo,
        dispose() {
            dead = true;
            cancelAnimationFrame(rafId);
            removeEventListener("resize", onResize);
            removeEventListener("pointermove", onMove);
            removeEventListener("wheel", onWheel);
            removeEventListener("touchstart", onTS);
            removeEventListener("touchmove", onTM);
            removeEventListener("touchend", onTE);
            removeEventListener("touchcancel", onTE);
            removeEventListener("keydown", onKey);
            window.scrollTo = nativeScrollTo;
            slots.forEach((_, i) => release(i));
            renderer.dispose();
            canvas.remove();
            host.remove();
            spacer.remove();
            dbg?.remove();
            style.remove();
        },
    };
}
