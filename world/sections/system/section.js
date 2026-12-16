// system, "Taken apart" (WORLD2 4.4): the chosen build comes apart in real 3D, layer by layer, with hairline leaders to HTML callouts.
// Objects come from ../work/builds.ts; callout text is extracted verbatim from final/index.html (callouts.ts).
import { sentenceFor } from "../../copy.js";
import { PANELS } from "../../../shared/content.js";
import { BUILD_IDS, FACTORIES } from "../work/builds.js";
import { CALLOUTS } from "./callouts.js";
export const span = 9;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const sm = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
const lerp = (a, b, k) => a + (b - a) * k;
const FOV = 34, TAN = Math.tan((FOV / 2) * Math.PI / 180), GAPX = 0.3, ILLUS = new Set(["cda", "insights", "publishing", "plans"]);
const CSS = `.sy-copy{position:absolute;left:clamp(20px,3.4vw,48px);top:max(var(--w-safe-top),clamp(24px,6vh,64px));bottom:auto;max-width:min(380px,88vw)}
.sy-copy .w-k{font:400 14px/1.4 var(--w-sans);letter-spacing:0;opacity:.7;margin:0 0 8px}
.sy-copy .w-h{font-size:clamp(28px,3vw,44px)}
.sy-copy .w-p{margin:0 0 14px}
.sy-copy a{color:inherit;font:400 13px/1.4 var(--w-sans);text-underline-offset:3px;text-decoration-thickness:1px;overflow-wrap:anywhere}
.sy-copy .w-tag{display:block;margin-top:6px}
.sy-sw{position:absolute;left:clamp(20px,3.4vw,48px);bottom:clamp(20px,4vh,44px);display:flex;flex-direction:column;gap:0}
.sy-sw button{all:unset;pointer-events:auto;cursor:pointer;font:400 13px/1.3 var(--w-sans);padding:6px 10px 6px 12px;border-left:1px solid rgba(223,229,232,.16);color:var(--grey);opacity:.55;white-space:nowrap;transition:opacity .15s,border-color .15s}
.sy-sw button:hover,.sy-sw button:focus-visible{opacity:1}
.sy-sw button:focus-visible{outline:1px solid rgba(223,229,232,.6);outline-offset:2px}
.sy-sw button[aria-pressed="true"]{opacity:1;border-left-color:var(--grey);box-shadow:inset 1px 0 0 var(--grey)}
.sy-pin{font:400 12px/1.35 var(--w-sans);pointer-events:none}
.sy-pin>span{display:block;width:max-content;max-width:min(210px,19vw);transform:translate(10px,-50%)}
.sy-pin.l>span{transform:translate(calc(-100% - 10px),-50%);text-align:right}
.sy-list{display:none;margin:0;padding:0;list-style:none}
@media (max-width:700px){
.sy-copy{right:20px;max-width:none}.sy-copy .w-h{font-size:26px;margin-bottom:0}.sy-copy .w-p,.sy-copy .sy-facts,.sy-copy a,.sy-copy .w-tag{display:none}
.sy-sw{left:0;right:0;bottom:12px;flex-direction:row;overflow-x:auto;scrollbar-width:none;padding:0 20px}
.sy-sw::-webkit-scrollbar{display:none}.sy-sw button{border-left:0;border-bottom:1px solid rgba(223,229,232,.16);padding:10px 12px;flex:none}.sy-sw button[aria-pressed="true"]{border-bottom-color:var(--grey);box-shadow:inset 0 -1px 0 var(--grey)}
.sy-ph .sy-pin>span{font-size:0;width:auto;max-width:none;transform:translate(8px,-50%)}.sy-ph .sy-pin>span::before{content:attr(data-i);font:400 10px/1 var(--w-mono)}
.sy-list{display:block;position:absolute;left:20px;right:20px;bottom:62px;font:400 12.5px/1.35 var(--w-sans)}
.sy-list li{display:grid;grid-template-columns:20px 1fr;padding:2px 0;opacity:.88}.sy-list li::before{content:attr(data-i);font:400 10px/1.9 var(--w-mono);opacity:.6}}`;
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, still = () => ctx.reducedMotion;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P.blackN);
    scene.fog = new THREE.Fog(P.blackN, 5, 11);
    const key = new THREE.DirectionalLight(P.greyN, 0.9);
    key.position.set(-3.2, 7, 3.6);
    key.castShadow = true;
    key.shadow.mapSize.set(ctx.tier ? 2048 : 1024, ctx.tier ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 4.4, bottom: -2, near: 2, far: 16 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight(P.greyN, 0.3);
    rim.position.set(3, 3, -4);
    scene.add(rim);
    const heat = new THREE.PointLight(P.redN, 1.1, 4, 2);
    heat.position.set(0.5, 1, 0.9);
    scene.add(heat);
    scene.add(kit.mirrorFloor(ctx.tier, { w: 14, d: 14, y: -0.012, strength: innerWidth < 700 ? 0.2 : 0.7 }));
    const csh = kit.contactShadow(scene, 0, 0, 1.9, 1.5, { y: -0.01, opacity: 1 });
    // door: a thin strip along the copper trace on the bottom plate, facing the camera path (straight above)
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.06), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.02, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    door.rotation.x = -Math.PI / 2;
    door.renderOrder = 5;
    scene.add(door);
    // builds are made on demand; one at a time in the scene
    const cache = new Map();
    const getBuild = (id) => { let b = cache.get(id); if (!b) {
        b = FACTORIES[id](ctx);
        cache.set(id, b);
    } return b; };
    let shown = BUILD_IDS[0], want = shown, build = getBuild(shown), manual = false, swF = 1;
    scene.add(build.object);
    // leaders: one hairline LineSegments (anchor, elbow, column) plus a small grey dot at each part
    const NMAX = 7, lpos = new Float32Array(NMAX * 12), lgeo = new THREE.BufferGeometry();
    lgeo.setAttribute("position", new THREE.BufferAttribute(lpos, 3));
    const lmat = new THREE.LineBasicMaterial({ color: P.greys[0], transparent: true, opacity: 0.6, depthWrite: false });
    const lines = new THREE.LineSegments(lgeo, lmat);
    lines.frustumCulled = false;
    scene.add(lines);
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: P.greys[0], fog: false }), NMAX);
    dots.frustumCulled = false;
    scene.add(dots);
    const grain = kit.grain({ count: 70000, unit: 1.1, viewDist: 4, period: 7, path: [[0, 2, 0], [0, 0, 0]] });
    scene.add(grain.object);
    // overlay
    const overlay = document.createElement("div");
    const css = document.createElement("style");
    css.textContent = CSS;
    const copy = document.createElement("div");
    copy.className = "w-copy sy-copy";
    const mk = (tag, cls) => { const e = document.createElement(tag); e.className = cls; copy.appendChild(e); return e; };
    const kTop = mk("p", "w-k"), hh = mk("h2", "w-h"), pp = mk("p", "w-p"), chips = mk("p", "w-facts sy-facts"), tag = mk("span", "w-tag"), link = document.createElement("a");
    copy.appendChild(link);
    kTop.textContent = "Taken apart";
    const kick = document.createElement("p");
    kick.className = "w-k";
    kick.style.margin = "0 0 10px";
    copy.insertBefore(kick, hh);
    const nav = document.createElement("nav");
    nav.className = "sy-sw";
    nav.setAttribute("aria-label", "Builds");
    const btns = BUILD_IDS.map((id) => { const b = document.createElement("button"); b.type = "button"; b.textContent = PANELS.find((x) => x.id === id).title; b.dataset.id = id; nav.appendChild(b); return b; });
    const choose = (id, byUser = true) => { want = id; if (byUser)
        manual = true; };
    nav.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b)
        choose(b.dataset.id); });
    nav.addEventListener("keydown", (e) => { const i = btns.indexOf(document.activeElement), d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (d && i >= 0) {
        e.preventDefault();
        btns[(i + d + 7) % 7].focus();
    } });
    const pins = [], unpins = [], ends = Array.from({ length: NMAX }, () => new THREE.Vector3());
    for (let i = 0; i < NMAX; i++) {
        const d = document.createElement("div");
        d.className = "sy-pin " + (i % 2 ? "r" : "l");
        d.appendChild(document.createElement("span"));
        pins.push(d);
        overlay.appendChild(d);
        unpins.push(kit.pin(d, ends[i]));
    }
    const list = document.createElement("ol");
    list.className = "sy-list";
    overlay.append(css, copy, list, nav);
    const fillCopy = (id) => {
        const pn = PANELS.find((x) => x.id === id);
        kick.textContent = pn.kicker;
        hh.textContent = pn.title;
        pp.textContent = sentenceFor(pn.id, pn.sentence);
        chips.innerHTML = "";
        pn.chips.forEach((c) => { const s = document.createElement("span"); s.textContent = c; chips.appendChild(s); });
        tag.textContent = ILLUS.has(id) ? "Illustrative" : "";
        if (pn.link) {
            link.href = pn.link.href;
            link.textContent = pn.link.label;
            link.rel = "noopener";
            link.style.display = "";
        }
        else
            link.style.display = "none";
        const labs = CALLOUTS[id] ?? [];
        pins.forEach((el, i) => { const sp = el.firstElementChild; sp.textContent = labs[i] ?? ""; sp.dataset.i = String(i + 1); el.style.display = i < labs.length ? "" : "none"; });
        list.innerHTML = "";
        labs.forEach((t, i) => { const li = document.createElement("li"); li.dataset.i = String(i + 1); li.textContent = t; list.appendChild(li); });
        btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    };
    fillCopy(shown);
    // state shared by update and pose
    let e = 0, H = 1, az = 0.5, gx = 1, Dcur = 5;
    const pk = () => (innerWidth < 700 ? 0.55 : 1);
    const heightAt = (b, k) => lerp(b.height, b.layers.reduce((s, l) => s + l.h, 0) + (b.layers.length - 1) * GAPX * pk() * gx, k);
    const traceTop = (b) => b.traceY + 0.0085;
    const self = {
        id: "system", scene, overlay, door, parallax: 1,
        pose(p) {
            const b = build, eP = sm(0.1, 0.5, p), eM = e, Hh = heightAt(b, eM), a = sm(0.8, 0.93, p), c = sm(0.9, 1, p), tY = traceTop(b);
            const aspect = innerWidth / Math.max(1, innerHeight), wide = Math.max(1, 1.25 / aspect), ph = aspect < 0.8;
            // phone: the stack fills the width (callouts move to a list below), the camera looks down a little so the part shapes read
            const maxR = Math.max(...b.layers.map((l) => l.r)), D = ph ? Math.max((maxR + 0.3) / (TAN * aspect), (Hh / 2 + 0.12) / (TAN * 0.57)) : Math.max(2.5, (Hh / 2 + 0.3) / TAN) * wide;
            Dcur = D;
            const lookY = lerp(b.height * 0.5, Hh / 2, eM);
            az = lerp(0.5, 0.18, sm(0, 0.5, p)) + lerp(0, -0.75, sm(0.5, 0.8, p));
            const ele = (ph ? lerp(0.3, 0.42, eP) : lerp(0.16, 0.12, eP)) + 0.06 * Math.sin(Math.PI * sm(0.5, 0.8, p));
            const A = lerp(az, 0, a), R = D * Math.cos(ele);
            const shift = (ph ? 0 : aspect > 1.1 ? 0.118 : 0.03) * D * (1 - a);
            const rx = Math.cos(A), rz = -Math.sin(A);
            let px = Math.sin(A) * R, py = lookY + Math.sin(ele) * D, pz = Math.cos(A) * R, lx = 0, ly = lookY, lz = 0;
            if (a > 0) { // descend beside the stack into the gap above the bottom plate
                const r1 = 1.3 * wide, y1 = tY + 0.15;
                px = lerp(px, 0, a);
                pz = lerp(pz, r1, a);
                py = lerp(py, y1, a);
                ly = lerp(ly, tY + 0.05, a);
            }
            if (c > 0) {
                px = lerp(px, 0, c);
                pz = lerp(pz, 0.0006, c * c);
                py = lerp(py, tY + 0.03, c);
                ly = lerp(ly, tY, c);
            }
            return { pos: [px - rx * shift, py, pz - rz * shift], look: [lx - rx * shift * (1 - c), ly, lz - rz * shift * (1 - c)], fov: FOV, focus: Math.max(0.05, Math.hypot(px - lx, py - ly, pz - lz)), shift: ph ? [0, 0.09 * (1 - c)] : undefined };
        },
        update(t, p, dt, pointer) {
            const m = still() ? 0 : t, snap = dt === 0 || still();
            const active = overlay.parentElement?.classList.contains("on") ?? false;
            // handoff: follow the build that was open in the Vault until the visitor picks one here
            if (!active)
                manual = false;
            const ow = window.__world?.openBuild;
            if (!manual && p < 0.03 && ow && BUILD_IDS.includes(ow))
                want = ow;
            // switcher: re-assemble, swap, re-explode
            if (want !== shown) {
                swF = snap ? 0 : Math.max(0, swF - dt * 3.2);
                if (swF <= 0.02) {
                    scene.remove(build.object);
                    shown = want;
                    build = getBuild(shown);
                    scene.add(build.object);
                    fillCopy(shown);
                }
            }
            else
                swF = snap ? 1 : Math.min(1, swF + dt * 2.6);
            const eP = sm(0.1, 0.5, p);
            e = eP * ease(swF);
            gx = 1 + (still() ? 0 : -pointer.y * 0.14);
            const L = build.layers, n = L.length;
            build.tick(m);
            // layer positions: bottom plate fixed, each layer above floats up by e
            let y = 0;
            const ye = new Array(n);
            for (let i = n - 1; i >= 0; i--) {
                ye[i] = y;
                y += L[i].h + GAPX * pk() * gx;
            }
            H = y - GAPX * pk() * gx;
            const tilt = (i) => L[i].spin * (Math.PI / 180) * e + (L[i].spin ? Math.sin(m * 0.25 + i * 1.7) * 0.05 * e : 0);
            for (let i = 0; i < n; i++) {
                L[i].g.position.y = lerp(L[i].y0, ye[i], e);
                L[i].g.rotation.y = tilt(i);
            }
            build.object.updateMatrixWorld(true);
            // door on the trace
            door.position.set(0, traceTop(build), 0);
            // leaders: dot at the part, a short elbow, then a horizontal run to one of two fixed columns (left and right of the stack)
            const ph = innerWidth < 700;
            rim.intensity = ph ? 0 : 0.3;
            overlay.classList.toggle("sy-ph", ph);
            pins.forEach((el) => el.setAttribute("aria-hidden", String(ph)));
            const hAz = az, rx = Math.cos(hAz), rz = -Math.sin(hAz), vis = sm(0.55, 0.9, e), maxR = Math.max(...L.map((l) => l.r)) * 0.95, col = ph ? maxR + 0.14 : maxR + 0.55, ex0 = ph ? 0.06 : 0.14, ey0 = ph ? 0.03 : 0.06;
            // columns are fixed on screen: scale the lateral offset with the depth of each height so perspective does not stagger them
            const cp = self.pose(p), fx = cp.look[0] - cp.pos[0], fy = cp.look[1] - cp.pos[1], fz = cp.look[2] - cp.pos[2], fl = Math.hypot(fx, fy, fz) || 1;
            const cx = cp.pos[0] * rx + cp.pos[2] * rz, depthAt = (y) => (-cp.pos[0] * fx + (y - cp.pos[1]) * fy - cp.pos[2] * fz) / fl, dRef = depthAt(H / 2) || 1;
            for (let i = 0; i < NMAX; i++) {
                if (i >= n) {
                    lpos.fill(0, i * 12, i * 12 + 12);
                    _hide(dots, i);
                    continue;
                }
                const side = ph ? 1 : i % 2 ? 1 : -1, yc = L[i].g.position.y + L[i].h * 0.5, r = L[i].r * 0.95, sr = side * r;
                pins[i].className = "sy-pin " + (side > 0 ? "r" : "l");
                const P3 = (d, y) => [rx * side * d, y, rz * side * d];
                const A = P3(r, yc), B = P3(r + ex0, yc + ey0), Ld = cx + (side * col - cx) * Math.max(0.4, depthAt(yc) / dRef), C = [rx * Ld, yc + ey0, rz * Ld];
                void sr;
                lpos.set([...A, ...B, ...B, ...C], i * 12);
                ends[i].set(C[0], C[1], C[2]);
                dots.setMatrixAt(i, _mat(THREE, A[0], A[1], A[2], vis));
                pins[i].style.opacity = String(vis);
            }
            lgeo.attributes.position.needsUpdate = true;
            dots.instanceMatrix.needsUpdate = true;
            lmat.opacity = 0.6 * vis;
            // grain threads down the stack along the data path
            grain.setPath(Array.from({ length: 12 }, (_, k) => { const f = k / 11, yy = lerp(H + 0.3, build.traceY + 0.03, f); return [Math.sin(f * 9 + m * 0.2) * 0.05 * e, lerp(yy, lerp(L[0].y0 + L[0].h + 0.35, build.traceY + 0.03, f), 1 - e), Math.cos(f * 9) * 0.05 * e]; }));
            grain.setPhase(0);
            grain.object.material.uniforms.uView.value = Dcur;
            grain.update(m);
            grain.object.geometry.setDrawRange(0, Math.floor(70000 * [0.25, 0.5, 1][ctx.tier] * (0.12 + 0.88 * e)));
            const li = Math.min(n - 1, Math.floor(((m / 7) % 1) * n));
            heat.intensity = (ph ? 0.3 : 1.1) + 0.3 * Math.sin(m * 1.7);
            heat.position.y = L[li].g.position.y + L[li].h + 0.1;
            csh.scale.setScalar(L[n - 1].r / 0.42);
            copy.style.opacity = String(1 - sm(0.78, 0.88, p));
            nav.style.opacity = copy.style.opacity;
            list.style.opacity = copy.style.opacity;
            pins.forEach((el, i) => { if (i < n)
                el.style.opacity = String(vis * (1 - sm(0.78, 0.86, p))); });
            lmat.opacity = 0.6 * vis * (1 - sm(0.78, 0.86, p));
            dots.visible = p < 0.86;
        },
        dispose() { cache.forEach((b) => { if (b.object.parent !== scene)
            b.object.traverse((o) => { o.geometry?.dispose?.(); }); }); unpins.forEach((u) => u()); grain.dispose(); },
    };
    return self;
    function _hide(d, i) { const mm = new THREE.Matrix4().makeScale(0, 0, 0); d.setMatrixAt(i, mm); }
}
function _mat(THREE, x, y, z, s) { return new THREE.Matrix4().makeTranslation(x, y, z).scale(new THREE.Vector3(s, s, s)); }
