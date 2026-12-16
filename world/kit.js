// Shared building blocks for every section: palette, materials, canvas textures, contact shadows, the grain
// (particle) factory, text/point targets and HTML pins. One Kit instance per section (created by the core).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Reflector } from "three/addons/objects/Reflector.js";
export const PALETTE = {
    black: "#111217", grey: "#dfe5e8", greys: ["#b4bbbf", "#8b9298", "#5d6369", "#30343b"], red: "#e5232c",
    blackN: 0x111217, greyN: 0xdfe5e8, redN: 0xe5232c,
};
const MAXP = 16; // control points per grain path
export const TIER_FRAC = [0.25, 0.5, 1];
function mulberry32(a) {
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
export function createKit(shared, seedName, startTier) {
    let tier = startTier, streams = 0;
    const base = hashStr(seedName);
    const rng = (seed) => mulberry32(seed ?? base + 7919 * ++streams);
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const grains = new Set();
    const floors = new Set();
    const pins = [];
    let dims = { w: 1440, h: 900, pr: 1 };
    const canvasTexture = (w, h, draw, o = {}) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        draw(c.getContext("2d", { willReadFrequently: true }), w, h, rng()); // one-shot canvas: CPU-backed (no GPU raster, no readback stall)
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        if (o.repeat)
            t.repeat.set(o.repeat[0], o.repeat[1]);
        if (o.srgb)
            t.colorSpace = THREE.SRGBColorSpace;
        return t;
    };
    let brushed = null; // machined grain direction; cached
    const getBrushed = () => brushed ??= canvasTexture(256, 256, (g, w, h, r) => {
        g.fillStyle = "#484848";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
            const v = 50 + Math.floor(r() * 70);
            g.fillStyle = `rgba(${v},${v},${v},0.5)`;
            g.fillRect(r() * w, r() * h, 20 + r() * 120, 1);
        }
    });
    const metal = (o = {}) => std({ color: PALETTE.greys[1], roughness: 1, metalness: 1, roughnessMap: getBrushed(), ...o });
    const plastic = (o = {}) => std({ color: 0x1b1d22, roughness: 0.55, metalness: 0.05, ...o });
    const glass = (o = {}) => new THREE.MeshPhysicalMaterial({ color: PALETTE.greyN, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, ior: 1.5, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, ...o });
    const emissiveRed = (i) => std({ color: 0x2a0204, emissive: PALETTE.redN, emissiveIntensity: i, roughness: 0.4 });
    let core = null;
    const hotCore = () => core ??= std({ color: 0x000000, emissive: 0xffd8d8, emissiveIntensity: 3 });
    const mesh = (parent, geo, mat, x = 0, y = 0, z = 0, cast = false) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
    };
    const emitter = (geo, intensity = 4) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(geo, emissiveRed(intensity)));
        const c = new THREE.Mesh(geo, hotCore());
        c.scale.setScalar(0.4);
        g.add(c);
        return g;
    };
    // ---- contact shadows: soft blob plus a tight core under the object
    let blobMat = null;
    const contactShadow = (scene, x, z, w, d, o = {}) => {
        blobMat ??= new THREE.MeshBasicMaterial({
            map: canvasTexture(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.5, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }),
            transparent: true, depthWrite: false, opacity: 0.9, fog: false, polygonOffset: true, polygonOffsetFactor: -2,
        });
        const grp = new THREE.Group();
        const mk = (s) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w * s, d * s), o.opacity === undefined ? blobMat : Object.assign(blobMat.clone(), { opacity: o.opacity }));
            m.rotation.set(-Math.PI / 2, 0, o.rot ?? 0);
            m.position.set(x, o.y ?? 0.0008, z);
            m.renderOrder = 1;
            grp.add(m);
        };
        mk(1);
        mk(0.6);
        scene.add(grp);
        return grp;
    };
    // ---- mirror floor: glossy black plane everywhere, plus an additive planar reflection (half size per axis = quarter pixels) on tier 2
    const mirrorFloor = (t, o = {}) => {
        const w = o.w ?? 12, d = o.d ?? 12, grp = new THREE.Group();
        grp.position.y = o.y ?? 0;
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std({ color: 0x0b0c0f, roughness: 0.24, metalness: 0.6 }));
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        grp.add(floor);
        const mask = canvasTexture(256, 256, (g, mw, mh, r) => { g.fillStyle = "#fff"; g.fillRect(0, 0, mw, mh); for (let i = 0; i < 12; i++) {
            const x = r() * mw, y = r() * mh, rad = 15 + r() * 35, gr = g.createRadialGradient(x, y, 0, x, y, rad);
            gr.addColorStop(0, "rgba(0,0,0,0.5)");
            gr.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = gr;
            g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
        } for (let i = 0; i < 80; i++) {
            g.fillStyle = `rgba(0,0,0,${r() * 0.25})`;
            g.fillRect(r() * mw, r() * mh, 40 + r() * 80, 1);
        } });
        const refl = new Reflector(new THREE.PlaneGeometry(w, d), {
            textureWidth: 256, textureHeight: 256, multisample: 4, clipBias: 0.001, // same target kind as the composer's (4x MSAA + depth texture): shared GPU pipelines
            shader: {
                name: "MirrorFloor",
                uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tMask: { value: mask }, uStr: { value: o.strength ?? 1 }, uHalf: { value: new THREE.Vector2(w / 2, d / 2) } },
                vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying vec2 vL;
          void main(){ vUv = textureMatrix * vec4(position, 1.0); vL = position.xy; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
                fragmentShader: `uniform sampler2D tDiffuse, tMask; uniform float uStr; uniform vec2 uHalf; varying vec4 vUv; varying vec3 vW; varying vec2 vL;
          void main(){
            float cosT = clamp(normalize(cameraPosition - vW).y, 0.0, 1.0);
            float f = 0.05 + 0.8 * pow(1.0 - cosT, 3.0);
            float mk = texture2D(tMask, vW.xz * 0.15).r;
            vec2 uv = vUv.xy / vUv.w;
            float rad = 0.003 + 0.01 * (1.0 - mk) + 0.008 * (1.0 - cosT);
            vec3 r = vec3(0.0);
            for (int i = 0; i < 8; i++) { float a = float(i) * 2.39996; float q = sqrt((float(i) + 0.5) / 8.0); r += texture2D(tDiffuse, uv + vec2(cos(a), sin(a)) * q * rad).rgb; }
            r /= 8.0;
            vec2 e = abs(vL) / uHalf; float edge = 1.0 - smoothstep(0.6, 1.0, max(e.x, e.y));
            gl_FragColor = vec4(r * f * (0.45 + 0.55 * mk) * edge * 0.8 * uStr, 1.0); }`,
            },
        });
        refl.rotation.x = -Math.PI / 2;
        refl.position.y = 0.002;
        refl.renderOrder = 2;
        Object.assign(refl.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
        const rt = refl.getRenderTarget();
        rt.depthTexture = new THREE.DepthTexture(256, 256);
        rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
        refl.visible = t === 2;
        floors.add(refl);
        grp.add(refl);
        grp.userData.kitDispose = () => { floors.delete(refl); refl.dispose(); };
        refl.getRenderTarget().setSize(Math.max(64, Math.round(dims.w * dims.pr * 0.5)), Math.max(64, Math.round(dims.h * dims.pr * 0.5)));
        return grp;
    };
    // ---- targets
    const pointTargets = (p) => { if (p.length % 3 || !p.length)
        throw new Error("pointTargets: need xyz triples"); return p; };
    const textTargets = (text, o) => {
        const W = 2400, H = 600, r = rng();
        const fam = o.font ?? '"Bricolage Grotesque", system-ui, sans-serif';
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.fillStyle = "#fff";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `700 440px ${fam}`;
        const fit = Math.min(1, (W * 0.9) / g.measureText(text).width);
        g.font = `700 ${Math.floor(440 * fit)}px ${fam}`;
        g.fillText(text, W / 2, H / 2 + 12);
        const px = g.getImageData(0, 0, W, H).data, lit = [];
        for (let i = 0; i < W * H; i++)
            if (px[i * 4 + 3] > 160)
                lit.push(i);
        if (!lit.length)
            throw new Error("textTargets: nothing drawn for " + text);
        const n = o.points ?? 30000, k = o.width / W, [cx, cy, cz] = o.center ?? [0, 0, 0], out = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            const p = lit[Math.floor(r() * lit.length)];
            out[i * 3] = cx + (((p % W) + r()) - W / 2) * k;
            out[i * 3 + 1] = cy + (H / 2 - (Math.floor(p / W) + r())) * k;
            out[i * 3 + 2] = cz;
        }
        return out;
    };
    // ---- grain: the hero particle system. All motion is in the vertex shader.
    const grain = (o) => {
        const COUNT = o.count, LINES = 48, r = rng(), tg = o.targets, nT = tg ? tg.length / 3 : 0, unit = o.unit ?? 1, halo = o.halo ?? 0.15;
        const aR = new Float32Array(COUNT * 4), aT = new Float32Array(COUNT * 4), aS = new Float32Array(COUNT * 4), aL = new Float32Array(COUNT);
        for (let i = 0; i < COUNT; i++) {
            aR[i * 4] = r();
            aR[i * 4 + 1] = r();
            aR[i * 4 + 2] = r();
            aR[i * 4 + 3] = r();
            if (nT) {
                const j = Math.floor(r() * nT) * 3;
                let x = tg[j], y = tg[j + 1], z = tg[j + 2];
                const h = r() < halo;
                if (h) {
                    x += (r() - 0.5) * 0.03 * unit;
                    y += (r() - 0.5) * 0.03 * unit;
                    z += (r() < 0.5 ? Math.pow(r(), 1.5) * 0.1 : r() * 0.01) * unit;
                }
                else
                    z += r() * 0.0008 * unit;
                aT[i * 4] = x;
                aT[i * 4 + 1] = y;
                aT[i * 4 + 2] = z;
                aT[i * 4 + 3] = h ? 1 : 0;
            }
            aS[i * 4] = r() * 2 - 1;
            aS[i * 4 + 1] = r() * 2 - 1;
            aS[i * 4 + 2] = r() * 2 - 1;
            aS[i * 4 + 3] = r();
            aL[i] = Math.floor(r() * LINES);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
        geo.setAttribute("aR", new THREE.BufferAttribute(aR, 4));
        geo.setAttribute("aT", new THREE.BufferAttribute(aT, 4));
        geo.setAttribute("aS", new THREE.BufferAttribute(aS, 4));
        geo.setAttribute("aL", new THREE.BufferAttribute(aL, 1));
        const uP = Array.from({ length: MAXP }, () => new THREE.Vector3());
        const u = { uT: { value: 0 }, uPhase: { value: 0 }, uN: { value: 2 }, uP: { value: uP }, uPeriod: { value: o.period ?? 8 }, uUnit: { value: unit }, uView: { value: o.viewDist ?? 1.8 }, uHasT: { value: nT ? 1 : 0 }, uPr: shared.uPr, uFade: { value: 1 } };
        const setPath = (pts) => {
            if (pts.length < 2 || pts.length > MAXP)
                throw new Error(`grain path needs 2..${MAXP} points`);
            pts.forEach((p, i) => uP[i].set(p[0], p[1], p[2]));
            u.uN.value = pts.length;
        };
        setPath(o.path);
        const m = new THREE.ShaderMaterial({
            uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
            vertexShader: /* glsl */ `
        attribute vec4 aR; attribute vec4 aT; attribute vec4 aS; attribute float aL;
        uniform float uT, uPhase, uN, uPeriod, uUnit, uView, uHasT, uPr, uFade; uniform vec3 uP[${MAXP}];
        varying vec3 vCol; varying float vA;
        vec3 cr(vec3 a, vec3 b, vec3 c, vec3 d, float t) {
          return 0.5 * ((2.0*b) + (-a + c)*t + (2.0*a - 5.0*b + 4.0*c - d)*t*t + (-a + 3.0*b - 3.0*c + d)*t*t*t);
        }
        vec3 path(float s) {
          float f = clamp(s, 0.0, 1.0) * (uN - 1.0);
          int i = int(min(floor(f), uN - 2.0));
          return cr(uP[max(i-1, 0)], uP[i], uP[i+1], uP[min(i+2, int(uN) - 1)], f - float(i));
        }
        vec3 curl(vec3 p, float t) {
          vec3 r = vec3(-cos(3.1*p.z + t*0.7), -cos(3.1*p.x + t*0.5), -cos(3.1*p.y + t*0.9));
          r += 0.5 * vec3(-cos(7.3*p.z - t*1.1 + 1.7), -cos(7.3*p.x + t*0.8 + 4.1), -cos(7.3*p.y - t*0.6 + 2.3));
          return r;
        }
        float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
        void main() {
          float sc = fract(aR.x + uT / uPeriod);
          float e = clamp(mix(sc, sc*sc*(3.0 - 2.0*sc), 0.25) + 0.05 * sin(6.28318 * sc), 0.0, 1.0);
          vec3 b0 = path(e);
          vec3 T = normalize(path(min(e + 0.005, 1.0)) - path(max(e - 0.005, 0.0)));
          vec3 N = normalize(cross(T, abs(T.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
          vec3 B = cross(T, N);
          float env = pow(sin(3.14159 * sc), 0.6);
          float width = (0.004 + 0.03 * env) * uUnit;
          float lr = 0.3 + 0.7 * hash(aL + 1.0);
          float ang = aL * 6.28318 / ${LINES}.0 + hash(aL) * 0.8 + e * 7.5 + uT * 0.12;   // slow twist around the curve
          vec3 pos = b0 + (N * cos(ang) + B * sin(ang)) * lr * width;
          pos += aS.xyz * 0.0022 * uUnit * (0.4 + env);
          pos += curl(b0*2.0 + vec3(hash(aL) * 6.28), uT) * 0.007 * uUnit * env;
          float f = uHasT * smoothstep(0.0, 1.0, clamp(uPhase * 1.5 - aR.x * 0.5, 0.0, 1.0));   // per-grain form progress, staggered
          float swirl = sin(3.14159 * f);
          pos = mix(pos, aT.xyz, f) + curl(aT.xyz*3.0, uT*0.5) * 0.04 * uUnit * swirl;
          float shim = (0.0005 + 0.002 * aT.w) * uUnit;
          pos += vec3(sin(uT*1.7 + aS.w*40.0), cos(uT*1.3 + aS.w*31.0), sin(uT*2.1 + aS.w*17.0)) * shim * f;
          float vis = mix(smoothstep(0.0, 0.07, sc) * (1.0 - smoothstep(0.93, 1.0, sc)), 1.0, f);
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          float red = step(aR.y, 0.1);   // one in ten red
          vCol = mix(vec3(0.74, 0.78, 0.81), vec3(0.85, 0.03, 0.04), red);
          float css = aR.z > 0.97 ? 3.0 : mix(1.0, 2.0, aR.z / 0.97);   // 1 to 2 CSS px, a few 3, never above 3.5
          gl_PointSize = vis > 0.003 ? clamp(css * uPr * uView / -mv.z, uPr, 3.5 * uPr) : 0.0;
          vA = uFade * vis * mix(0.3, 0.07, f) * (1.0 + 0.3 * sin(uT*1.5 + aS.w*50.0) * f);
          if (vis <= 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
            fragmentShader: /* glsl */ `varying vec3 vCol; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol, smoothstep(1.0, 0.15, d) * vA); }`,
        });
        const points = new THREE.Points(geo, m);
        points.frustumCulled = false;
        points.renderOrder = 10;
        points.layers.set(1); // layer 1: kept out of planar reflections
        const entry = { points };
        const applyTier = () => geo.setDrawRange(0, Math.floor(COUNT * TIER_FRAC[tier]));
        entry.applyTier = applyTier;
        applyTier();
        grains.add(entry);
        const dispose = () => { grains.delete(entry); geo.dispose(); m.dispose(); };
        points.userData.kitDispose = dispose;
        return { object: points, setPhase: (x) => { u.uPhase.value = Math.min(1, Math.max(0, x)); }, setPath, update: (t) => { u.uT.value = t; }, dispose };
    };
    // ---- HTML pins
    const tmp = new THREE.Vector3();
    const pin = (el, target) => {
        el.style.position = "absolute";
        el.style.left = "0";
        el.style.top = "0";
        el.style.willChange = "transform";
        const e = { el, target };
        pins.push(e);
        return () => { const i = pins.indexOf(e); if (i >= 0)
            pins.splice(i, 1); };
    };
    const updatePins = (camera, w, h) => {
        camera.updateMatrixWorld();
        for (const { el, target } of pins) {
            if (target.isObject3D)
                target.getWorldPosition(tmp);
            else
                tmp.copy(target);
            const behind = tmp.clone().applyMatrix4(camera.matrixWorldInverse).z > -camera.near;
            tmp.project(camera);
            const vis = !behind && Math.abs(tmp.x) < 1.3 && Math.abs(tmp.y) < 1.3;
            el.style.visibility = vis ? "" : "hidden";
            if (vis)
                el.style.transform = `translate3d(${((tmp.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-tmp.y * 0.5 + 0.5) * h).toFixed(1)}px,0)`;
        }
    };
    return {
        palette: PALETTE, uPr: shared.uPr, tier: () => tier, rng, metal, glass, plastic, emissiveRed, hotCore, emitter, mirrorFloor, canvasTexture, mesh, contactShadow, grain, textTargets, pointTargets, pin,
        roundedBox: (w, h, d, r = 0.004) => new RoundedBoxGeometry(w, h, d, 2, r),
        setTier(t) { tier = t; grains.forEach((g) => g.applyTier()); floors.forEach((f) => { f.visible = t === 2; }); },
        resize(w, h, pr) { dims = { w, h, pr }; floors.forEach((f) => f.getRenderTarget().setSize(Math.max(64, Math.round(w * pr * 0.5)), Math.max(64, Math.round(h * pr * 0.5)))); },
        updatePins,
        dispose() { pins.length = 0; grains.clear(); floors.clear(); },
    };
}
