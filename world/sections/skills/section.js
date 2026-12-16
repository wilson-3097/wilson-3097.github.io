// "The Bench": a dark machined tool wall with three shelves (Core, Daily tools, Also), shot at a slight three-quarter angle.
// Each skill is a thick machined block on its shelf; Core and Daily tools open a detail card ("how I use it").
// Names are real DOM (the buttons), projected over each tile face every frame so they stay crisp and screen-aligned.
import { SKILLS, TIERS } from "../../../shared/content.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const span = 6;
export const stops = [0.12]; // one stop on the wide view of all three shelves; scrolling on rides past them to the door (tiles open on click)
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (a, b, x) => ease(clamp01((x - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;
const RAD = Math.PI / 180;
const FOV = 26, TANH = Math.tan((FOV / 2) * RAD);
const LEDGE = 0.2;
export function create(ctx) {
    const { THREE, kit } = ctx, P = kit.palette, tier = ctx.tier, still = ctx.reducedMotion;
    const phone = innerWidth <= 700;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c0f);
    // ---------------- layout (world units, y up). Desktop: one row per shelf with the label at its left end. Phone: label above, tiles in rows of three.
    const TW = phone ? [2.0, 1.85, 1.6] : [1.9, 1.5, 1.2], TH = phone ? [1.3, 1.05, 0.78] : [1.5, 1.2, 0.85], TD = TW.map((w) => w / 3), GAP = phone ? 0.2 : 0.22;
    const ZB = 0.22, LD = TD.map((d) => ZB + d + 0.3); // tile back sits 0.22 off the wall; ledge depth per tier
    const W = phone ? 6.4 : 15.8, COLS = phone ? 3 : 6, LBW = phone ? W : 3.0, X0 = phone ? -W / 2 : -W / 2 + 3.0;
    const slots = [], ledges = []; // cx, top, width, depth
    const shelf = [];
    let cur = 0, alsoLedge = 0;
    const overlay = document.createElement("div");
    const tiles = [], perTier = [0, 0, 0];
    TIERS.forEach((tr, s) => {
        const items = SKILLS.filter((k) => k.tier === tr.tier), top = cur, rows = Math.ceil(items.length / COLS);
        let rowTop = phone ? cur - 1.05 : cur;
        for (let r = 0; r < rows; r++) {
            const ledgeTop = rowTop - TH[s];
            items.slice(r * COLS, (r + 1) * COLS).forEach((sk, c) => {
                const btn = document.createElement(s < 2 ? "button" : "div");
                btn.className = `sk-t sk-t${s}`;
                if (btn instanceof HTMLButtonElement) {
                    btn.type = "button";
                    btn.setAttribute("aria-expanded", "false");
                }
                const name = document.createElement("span");
                name.className = "sk-n";
                name.textContent = sk.name;
                btn.append(name);
                slots.push({ sk, ti: s, x: X0 + TW[s] / 2 + c * (TW[s] + GAP), y: ledgeTop + TH[s] / 2, w: TW[s], h: TH[s], d: TD[s], zr: ZB + TD[s] / 2, lt: ledgeTop, btn, name, hv: 0, ac: 0, fs: 0, px: -1, py: -1, pw: -1, ph: -1 });
                tiles.push(btn);
                perTier[s]++;
            });
            ledges.push([0, ledgeTop, W + 0.5, LD[s]]);
            if (s === 2)
                alsoLedge = ledgeTop;
            rowTop = ledgeTop - LEDGE - 0.18;
        }
        const bot = rowTop + 0.18 + LEDGE;
        shelf.push({ top, bot, ly: phone ? top - 0.45 : top - TH[s] / 2 });
        cur = bot - (phone ? 0.75 : 1.1);
    });
    // the door: a recessed service hatch at the end of the Also shelf (desktop) or under it (phone)
    const DW = phone ? 4.2 : 3.4, DH = phone ? 1.5 : 1.5;
    let doorX = W / 2 - DW / 2 - 0.2, doorBase = alsoLedge;
    if (phone) {
        doorX = 0;
        doorBase = cur + 0.5 - DH - 0.2;
        ledges.push([0, doorBase, W + 0.5, LD[2]]);
    }
    const doorY = doorBase + 0.14 + DH / 2;
    const LINTEL = 1.25; // top rail above Core: its light strip washes the Core shelf
    ledges.push([0, LINTEL, W + 0.5, LD[0]]);
    const wallTop = LINTEL, wallBot = phone ? doorBase - LEDGE : shelf[2].bot, Hw = wallTop - wallBot;
    // ---------------- camera (pure function of p). Keys: p, distance, look-y. Equal neighbours are the holds.
    const asp = () => innerWidth / Math.max(1, innerHeight);
    const YAW = (phone ? -5 : -10) * RAD, PIT = (phone ? 4 : 7) * RAD, DIR = [Math.sin(YAW) * Math.cos(PIT), Math.sin(PIT), Math.cos(YAW) * Math.cos(PIT)];
    const frameFrac = phone ? 0.3 : 0.56; // where the framed shelf sits, from the top of the screen
    const wide = () => {
        const a = asp(), hf = phone ? 0.2 : 0.24, dw = (W * (phone ? 1.22 : 1.2)) / (2 * TANH * a), dh = phone ? 0 : (Hw + 0.7) / (1 - hf) / (2 * TANH), d = Math.max(dw, dh), vh = 2 * d * TANH;
        return { d, y: wallTop + hf * vh - vh / 2 };
    };
    const frame = (i) => {
        const a = asp(), d = (W * (phone ? 1.16 : 1.15)) / (2 * TANH * a), vh = 2 * d * TANH, sh = shelf[i];
        return { d, y: (sh.top + sh.bot) / 2 - (0.5 - frameFrac) * vh };
    };
    const C = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, fov: FOV, d: 1 };
    const camAt = (p) => {
        const w = wide(), f0 = frame(0), f1 = frame(1), f2 = frame(2);
        const keys = [[0, w.d * 1.25, w.y], [0.12, w.d, w.y], [0.2, f0.d, f0.y], [0.38, f0.d, f0.y], [0.44, f1.d, f1.y], [0.62, f1.d, f1.y], [0.66, f2.d, f2.y], [0.76, f2.d, f2.y], [0.82, w.d, w.y], [0.85, w.d, w.y]];
        const q = Math.min(p, 0.85);
        let i = 0;
        while (i < keys.length - 2 && q > keys[i + 1][0])
            i++;
        const a = keys[i], b = keys[i + 1], k = ease(clamp01((q - a[0]) / (b[0] - a[0])));
        const d = lerp(a[1], b[1], k), y = lerp(a[2], b[2], k), e = sm(0.85, 1, p);
        C.d = d;
        C.x = lerp(DIR[0] * d, doorX, e);
        C.y = lerp(y + DIR[1] * d, doorY, e);
        C.z = lerp(DIR[2] * d, 1.05, e);
        C.lx = lerp(0, doorX, e);
        C.ly = lerp(y, doorY, e);
        C.lz = 0;
        C.fov = lerp(FOV, 28, e);
    };
    const pose = (p) => {
        camAt(p);
        return { pos: [C.x, C.y, C.z], look: [C.lx, C.ly, C.lz], fov: C.fov, focus: Math.max(0.5, Math.hypot(C.x - C.lx, C.y - C.ly, C.z - C.lz)), aperture: 8 };
    };
    // ---------------- lights
    const key = new THREE.DirectionalLight(P.greyN, 1.5);
    key.position.set(-8, 7, 13);
    key.target.position.set(0, wallBot / 2, 0);
    key.castShadow = tier > 0;
    key.shadow.mapSize.set(tier > 1 ? 2048 : 1024, tier > 1 ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -17, right: 17, top: 12, bottom: -17, near: 2, far: 40 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    const hemi = new THREE.HemisphereLight(0xdfe5e8, 0x111217, 0.4);
    const spill = new THREE.PointLight(P.redN, 0, 7, 2); // red spill from the open tile
    scene.add(key, key.target, hemi, spill);
    // ---------------- static parts
    const wallTex = kit.canvasTexture(512, 512, (g, w, h) => {
        g.fillStyle = "#1b1e24";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#06070a";
        g.fillRect(0, 0, w, 3);
        g.fillRect(0, 0, 3, h);
        g.fillStyle = "rgba(223,229,232,0.18)";
        g.fillRect(0, 3, w, 1);
        g.fillRect(3, 0, 1, h);
        for (let i = 0; i < 16; i++)
            for (let j = 0; j < 16; j++) {
                const x = 24 + i * 29, y = 24 + j * 29;
                g.fillStyle = "#0f1115";
                g.beginPath();
                g.arc(x, y, 3, 0, 7);
                g.fill();
            }
    }, { repeat: [30, 21], srgb: true });
    const wallG = new THREE.PlaneGeometry(60, 42, 1, 42), wp = wallG.attributes.position, wc = new Float32Array(wp.count * 3);
    for (let v = 0; v < wp.count; v++) {
        const yw = wp.getY(v) + wallBot / 2, k = lerp(1, 0.28, clamp01((wallTop - yw) / (Hw + 4))) * lerp(1, 0.8, clamp01((yw - wallTop) / 6));
        wc[v * 3] = wc[v * 3 + 1] = wc[v * 3 + 2] = k;
    } // vertical falloff baked in vertex colour: no plane edge to show
    wallG.setAttribute("color", new THREE.BufferAttribute(wc, 3));
    wallTex.anisotropy = 16;
    const wall = new THREE.Mesh(wallG, new THREE.MeshStandardMaterial({ map: wallTex, vertexColors: true, roughness: 0.9, metalness: 0.25, dithering: true }));
    wall.position.set(0, wallBot / 2, 0);
    wall.receiveShadow = true;
    scene.add(wall);
    const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
    const ni = (g) => (g.index ? g.toNonIndexed() : g); // roundedBox is non-indexed; merges need all alike
    const brkG = [], steelG = [], plateG = [], lineG = [], redG = [], stripG = [], glowG = [];
    for (const [cx, top, wid, ld] of ledges) {
        steelG.push(kit.roundedBox(wid, LEDGE, ld, 0.05).translate(cx, top - LEDGE / 2, ld / 2));
        plateG.push(kit.roundedBox(wid, LEDGE + 0.06, 0.07, 0.03).translate(cx, top - LEDGE / 2 - 0.03, ld + 0.035)); // darker front lip
        stripG.push(box(wid - 0.2, 0.012, 0.012, cx, top + 0.004, ld + 0.07)); // thin specular line on the top edge
        for (const sx of [-1, 1]) {
            const b = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 6);
            b.rotateX(Math.PI / 2);
            b.translate(cx + sx * (wid / 2 - 0.12), top - LEDGE / 2, ld + 0.085);
            steelG.push(b);
            if (!phone) {
                const sh = new THREE.Shape();
                sh.moveTo(0, 0);
                sh.lineTo(ld * 0.8, 0);
                sh.quadraticCurveTo(ld * 0.12, -0.12, 0, -0.75);
                sh.closePath(); // soft gusset under the shelf
                const gz = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 6 });
                gz.rotateY(-Math.PI / 2);
                gz.translate(cx + sx * (wid / 2 - 0.12) + 0.04, top - LEDGE, 0);
                brkG.push(gz);
            }
        }
        stripG.push(box(wid - 0.5, 0.03, 0.03, cx, top - LEDGE - 0.06, ld + 0.03)); // light strip under the front lip
        const gp = new THREE.PlaneGeometry(wid * 0.95, 1.7);
        gp.translate(cx, top - LEDGE - 0.9, 0.014);
        glowG.push(gp); // its wash on the wall below
    }
    shelf.forEach((sh, i) => {
        const h = phone ? 0.9 : TH[i], y = sh.ly, x = -W / 2 + LBW / 2;
        plateG.push(box(LBW, h, 0.03, x, y, 0.015));
        lineG.push(box(LBW, 0.025, 0.04, x, y + h / 2, 0.02), box(LBW, 0.025, 0.04, x, y - h / 2, 0.02));
        redG.push(box(0.1, 0.1, 0.045, -W / 2 + LBW - 0.22, y + h / 2 - 0.2, 0.025));
    });
    // door: a hatch the same value as the wall; only its fine seams show until the hand-over nears
    const hG = [];
    {
        const t = 0.035;
        hG.push(box(DW + 2 * t, t, 0.03, doorX, doorY + DH / 2 + t / 2, 0.015), box(DW + 2 * t, t, 0.03, doorX, doorY - DH / 2 - t / 2, 0.015), box(t, DH, 0.03, doorX - DW / 2 - t / 2, doorY, 0.015), box(t, DH, 0.03, doorX + DW / 2 + t / 2, doorY, 0.015), box(0.03, DH, 0.03, doorX, doorY, 0.015));
    }
    const steel = new THREE.Mesh(mergeGeometries(steelG.map(ni)), kit.metal({ color: 0x5f676c, roughness: 1.6, metalness: 0.8, dithering: true }));
    steel.castShadow = steel.receiveShadow = true;
    const plates = new THREE.Mesh(mergeGeometries(plateG.map(ni)), new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.6, metalness: 0.4 }));
    plates.castShadow = plates.receiveShadow = true;
    const lines = new THREE.Mesh(mergeGeometries(lineG), new THREE.MeshBasicMaterial({ color: 0x4a5056 }));
    const reds = new THREE.Mesh(mergeGeometries(redG), new THREE.MeshBasicMaterial({ color: P.redN }));
    const strips = new THREE.Mesh(mergeGeometries(stripG), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.74, 0.76) }));
    const glowTex = kit.canvasTexture(512, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(223,229,232,0.2)");
        gr.addColorStop(0.4, "rgba(223,229,232,0.07)");
        gr.addColorStop(1, "rgba(223,229,232,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = "destination-in";
        const hx = g.createLinearGradient(0, 0, w, 0);
        hx.addColorStop(0, "rgba(0,0,0,0)");
        hx.addColorStop(0.3, "rgba(0,0,0,0.75)");
        hx.addColorStop(0.5, "rgba(0,0,0,1)");
        hx.addColorStop(0.7, "rgba(0,0,0,0.75)");
        hx.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = hx;
        g.fillRect(0, 0, w, h);
    }, { srgb: true });
    const glow = new THREE.Mesh(mergeGeometries(glowG), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, dithering: true }));
    glow.renderOrder = 1;
    const seamMat = new THREE.MeshBasicMaterial({ color: 0x0a0b0e });
    const hatch = new THREE.Mesh(mergeGeometries(hG), seamMat);
    if (brkG.length) {
        const brackets = new THREE.Mesh(mergeGeometries(brkG), steel.material);
        brackets.castShadow = brackets.receiveShadow = true;
        scene.add(brackets);
    }
    scene.add(steel, plates, lines, reds, strips, glow, hatch);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    door.position.set(doorX, doorY, 0.06);
    door.renderOrder = 5;
    scene.add(door);
    // ---------------- tiles: one InstancedMesh per tier (brushed metal / anodised / matte), plus rim glow, lit top edges and baked contact shadows
    const mats = [
        kit.metal({ color: 0xffffff, roughness: 1.9, metalness: 0.85 }), // Core: satin aluminium
        kit.metal({ color: 0xffffff, roughness: 1.5, metalness: 0.7 }), // Daily: anodised graphite
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.05 }), // Also: matte
    ];
    const meshes = [0, 1, 2].map((s) => {
        const m = new THREE.InstancedMesh(kit.roundedBox(TW[s], TH[s], TD[s], s === 2 ? 0.035 : 0.06), mats[s], perTier[s]);
        m.castShadow = m.receiveShadow = true;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(m);
        return m;
    });
    const rimN = perTier[0] + perTier[1];
    const dyn = (m) => { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); return m; };
    const rim = dyn(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), rimN));
    rim.renderOrder = 3;
    const edge = dyn(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), rimN));
    const aoTex = kit.canvasTexture(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(0,0,0,0.8)"); gr.addColorStop(0.55, "rgba(0,0,0,0.4)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const aoG = new THREE.PlaneGeometry(1, 1);
    aoG.rotateX(-Math.PI / 2);
    const ao = dyn(new THREE.InstancedMesh(aoG, new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: 0x000000 }), slots.length));
    ao.renderOrder = 2;
    const BASE = [new THREE.Color(0xb0b8bc), new THREE.Color(0x4a5158), new THREE.Color(0x22252b)], RED = new THREE.Color(P.redN), HOT = new THREE.Color(0x5a636a), RIM_ON = new THREE.Color(0x7b8589), col = new THREE.Color(), EDGE = new THREE.Color(0x9aa3a8);
    const idx = [0, 0, 0];
    const slotIdx = slots.map((s) => idx[s.ti]++);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(1, 1, 1), Tv = new THREE.Vector3(), Uv = new THREE.Vector3();
    // ---------------- overlay
    const css = document.createElement("style");
    css.textContent = `.sk-head{position:absolute;left:max(var(--w-safe-left),clamp(20px,3.4vw,48px));top:max(var(--w-safe-top),44px);right:20px;pointer-events:none}
.sk-head .w-h{margin:0 0 10px}.sk-head .w-p{margin:0}
.sk-lb{position:absolute;left:0;top:0;pointer-events:none;will-change:transform;padding-left:.45em}
.sk-lb .w-h{margin:0 0 .22em;line-height:1.05}.sk-lb .w-k{margin:0;opacity:.8}
.sk-t{position:absolute;left:0;top:0;margin:0;padding:0 3px;border:0;background:none;border-radius:6px;font-family:var(--w-sans);font-weight:600;line-height:1.14;letter-spacing:-.005em;display:flex;align-items:center;justify-content:center;text-align:center;box-sizing:border-box;overflow:hidden;will-change:transform;-webkit-tap-highlight-color:transparent}
button.sk-t{cursor:pointer;pointer-events:auto}div.sk-t{pointer-events:none}
.sk-t0{color:#111217}.sk-t1{color:#dfe5e8}.sk-t2{color:rgba(223,229,232,.74);font-weight:500}
.sk-t.on{color:#dfe5e8}.sk-n{display:block;max-width:100%;overflow-wrap:break-word;text-wrap:balance}
.sk-t:focus-visible{outline:2px solid #dfe5e8;outline-offset:3px;overflow:visible}
.sk-card{position:absolute;right:max(var(--w-safe-left),clamp(20px,3.4vw,48px));top:max(var(--w-safe-top),44px);width:clamp(340px,calc(100vw - 640px),480px);box-sizing:border-box;padding:18px 22px 20px;border-radius:16px;background:rgba(17,18,23,.96);border:1px solid rgba(223,229,232,.16);border-top:2px solid #e5232c;pointer-events:auto;text-align:left}
.sk-card[hidden]{display:none}.sk-card .w-k{margin:0 0 6px}.sk-card .w-h{font-size:clamp(22px,2vw,28px);margin:0 0 8px;padding-right:44px}.sk-card .w-p{margin:0;max-width:56ch;font-size:15px}
.sk-x{position:absolute;right:6px;top:6px;width:48px;height:48px;border:0;border-radius:50%;background:none;color:#dfe5e8;cursor:pointer;font:400 26px/1 var(--w-sans);opacity:.8}
.sk-x:focus-visible{outline:2px solid #dfe5e8;outline-offset:-4px}
@media (max-width:700px){.sk-card{left:0;right:0;top:auto;bottom:0;width:auto;border-radius:18px 18px 0 0;padding:22px 20px max(28px,env(safe-area-inset-bottom))}.sk-card .w-p{font-size:16px}.sk-card .w-h{font-size:24px}}`;
    const head = document.createElement("div");
    head.className = "sk-head";
    const h2 = document.createElement("h2");
    h2.className = "w-h";
    h2.textContent = "What I reach for.";
    head.style.transformOrigin = "left top";
    const hint1 = document.createElement("p");
    hint1.className = "w-p";
    hint1.textContent = "Select a tool to see how I use it.";
    head.append(h2, hint1);
    const labels = TIERS.map((tr) => { const d = document.createElement("div"); d.className = "sk-lb"; const a = document.createElement("p"); a.className = "w-h"; a.textContent = tr.label; const b = document.createElement("p"); b.className = "w-k"; b.textContent = tr.note; d.append(a, b); d.style.transform = "translate(400px,400px)"; return { d, a, b, w: -1, x: -1, y: -1 }; });
    const card = document.createElement("div");
    card.className = "sk-card";
    card.hidden = true;
    card.setAttribute("role", "region");
    card.setAttribute("aria-live", "polite");
    const cK = document.createElement("p");
    cK.className = "w-k";
    const cH = document.createElement("h3");
    cH.className = "w-h";
    const cP = document.createElement("p");
    cP.className = "w-p";
    const cX = document.createElement("button");
    cX.type = "button";
    cX.className = "sk-x";
    cX.setAttribute("aria-label", "Close");
    cX.textContent = "×";
    card.append(cK, cH, cP, cX);
    overlay.append(css, head, ...labels.map((l) => l.d), ...tiles, card);
    // ---------------- interaction: one open at a time
    let lastHs = -1, open = -1, hover = -1, dim = 0, cardTok = 0;
    const wipe = (from, to, ms, done) => {
        if (still || !card.animate) {
            done?.();
            return;
        }
        const a = card.animate([{ clipPath: from }, { clipPath: to }], { duration: ms, easing: "cubic-bezier(.65,0,.35,1)" });
        if (done)
            a.onfinish = done;
    };
    const setOpen = (n) => {
        if (n === open)
            return;
        const prev = open;
        open = n;
        slots.forEach((s, i) => { if (s.btn instanceof HTMLButtonElement)
            s.btn.setAttribute("aria-expanded", String(i === n)); });
        const tok = ++cardTok;
        if (n < 0) {
            if (prev >= 0)
                wipe("inset(0 0 0 0)", "inset(0 100% 0 0)", 160, () => { if (tok === cardTok)
                    card.hidden = true; });
            if (still)
                card.hidden = true;
            return;
        }
        const sk = slots[n].sk;
        cK.textContent = sk.group;
        cH.textContent = sk.name;
        cP.textContent = sk.detail ?? "";
        card.hidden = false;
        wipe("inset(0 100% 0 0)", "inset(0 0 0 0)", 380);
    };
    slots.forEach((s, n) => {
        if (!(s.btn instanceof HTMLButtonElement))
            return;
        s.btn.addEventListener("click", () => setOpen(open === n ? -1 : n));
        s.btn.addEventListener("pointerenter", () => { hover = n; });
        s.btn.addEventListener("pointerleave", () => { if (hover === n)
            hover = -1; });
        s.btn.addEventListener("focus", () => { hover = n; });
        s.btn.addEventListener("blur", () => { if (hover === n)
            hover = -1; });
    });
    cX.addEventListener("click", () => setOpen(-1));
    const onKey = (e) => { if (e.key === "Escape" && open >= 0)
        setOpen(-1); };
    const onDown = (e) => { if (open >= 0 && e.target instanceof Element && !e.target.closest(".sk-t, .sk-card"))
        setOpen(-1); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    // ---------------- per-frame
    const pc = new THREE.PerspectiveCamera(FOV, 1.6, 0.1, 100);
    const o0 = new THREE.Vector3(), o1 = new THREE.Vector3();
    const setDom = (el, x, y, tail = "") => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${tail}`; };
    const scr = (x, y, z, W_, H_) => { Tv.set(x, y, z).project(pc); Tv.x = (Tv.x * 0.5 + 0.5) * W_; Tv.y = (-Tv.y * 0.5 + 0.5) * H_; };
    return {
        id: "skills", scene, overlay, door, parallax: 1,
        pose,
        warmPoses: () => [0, 0.28, 0.52, 0.72].map(pose),
        update(t, p, dt) {
            const W_ = innerWidth, H_ = innerHeight;
            camAt(p);
            // the engine's pointer parallax turns the real camera about the look point; read that turn so the DOM labels follow it exactly
            o0.set(C.x - C.lx, C.y - C.ly, C.z - C.lz);
            const r = o0.length();
            o0.divideScalar(r);
            let yw = Math.atan2(o0.x, o0.z), el = Math.asin(o0.y);
            if (ctx.camera) {
                ctx.camera.getWorldDirection(o1);
                o1.negate();
                yw += Math.atan2(o1.x, o1.z) - Math.atan2(o0.x, o0.z);
                el += Math.asin(o1.y) - Math.asin(o0.y);
            }
            pc.fov = C.fov;
            pc.aspect = W_ / H_;
            pc.position.set(C.lx + r * Math.sin(yw) * Math.cos(el), C.ly + r * Math.sin(el), C.lz + r * Math.cos(yw) * Math.cos(el));
            pc.lookAt(C.lx, C.ly, C.lz);
            pc.updateProjectionMatrix();
            pc.updateMatrixWorld(true);
            const lit = 0.25 + 0.75 * sm(0, 0.12, p), live = p < 0.9;
            dim += ((open >= 0 ? 1 : 0) - dim) * (still ? 1 : 1 - Math.exp(-dt * 8));
            key.intensity = 1.5 * lit * (1 - 0.3 * dim);
            hemi.intensity = 0.3 * lit;
            scene.environmentIntensity = 0.5 * lit;
            const lin = still ? 1 : dt / 0.35;
            let spillI = 0;
            for (let n = 0; n < slots.length; n++) {
                const s = slots[n], act = n === open, can = s.ti < 2;
                const hv = can && n === hover ? 1 : 0, ac = act ? 1 : 0;
                s.hv = still ? hv : Math.min(1, Math.max(0, s.hv + Math.sign(hv - s.hv) * dt / 0.18));
                s.ac = still ? ac : Math.min(1, Math.max(0, s.ac + Math.sign(ac - s.ac) * lin));
                const he = ease(s.hv), ae = ease(s.ac), zc = s.zr + 0.12 * he + 0.95 * ae, yc = s.y + 0.06 * he;
                Pv.set(s.x, yc, zc);
                M.compose(Pv, Q, Sv);
                meshes[s.ti].setMatrixAt(slotIdx[n], M);
                const k = dim * (1 - ae); // everything else dims to about 45%
                col.copy(BASE[s.ti]).lerp(HOT, he * 0.35 * (s.ti === 0 ? 0 : 1)).lerp(RED, ae).multiplyScalar(1 - 0.5 * k);
                meshes[s.ti].setColorAt(slotIdx[n], col);
                Pv.set(s.x, s.lt + 0.004, zc);
                Tv.set(s.w + 0.5, 1, s.d + 0.5 + 0.9 * ae);
                M.compose(Pv, Q, Tv);
                ao.setMatrixAt(n, M);
                if (can) {
                    const ri = s.ti === 0 ? slotIdx[n] : perTier[0] + slotIdx[n];
                    Pv.set(s.x, yc, zc - s.d / 2 + 0.004);
                    Tv.set(s.w + 0.07, s.h + 0.07, 1);
                    M.compose(Pv, Q, Tv);
                    rim.setMatrixAt(ri, M);
                    col.copy(RIM_ON).multiplyScalar(he * (1 - ae)).lerp(RED, ae);
                    if (ae < 0.01 && he < 0.01)
                        col.setRGB(0, 0, 0);
                    rim.setColorAt(ri, col);
                    Pv.set(s.x, yc + s.h / 2 - 0.012, zc + s.d / 2 - 0.012);
                    Tv.set(s.w - 0.14, 1, 1);
                    M.compose(Pv, Q, Tv);
                    edge.setMatrixAt(ri, M);
                    col.copy(EDGE).multiplyScalar((s.ti === 1 ? 0.55 : 0) + 0.5 * he).lerp(RED, ae).multiplyScalar(1 - 0.5 * k);
                    edge.setColorAt(ri, col);
                }
                if (ae > 0.01) {
                    spillI = ae;
                    spill.position.set(s.x, yc + 0.5, zc + s.d / 2 + 2.2);
                }
                // DOM: the button sits on the projected tile face, screen-aligned
                const zf = zc + s.d / 2;
                scr(s.x, yc, zf, W_, H_);
                const cx = Tv.x, cy = Tv.y;
                scr(s.x + s.w / 2, yc, zf, W_, H_);
                const hw = Math.abs(Tv.x - cx) * 0.94;
                scr(s.x, yc + s.h / 2, zf, W_, H_);
                const hh = Math.abs(Tv.y - cy) * 0.94;
                const fs = Math.round(Math.max(phone ? 11.5 : 12.5, [0.168, 0.165, 0.15][s.ti] * (hw * 2 / (s.w * 0.94))) * 2) / 2;
                if (Math.abs(hw * 2 - s.pw) > 0.3 || Math.abs(hh * 2 - s.ph) > 0.3) {
                    s.btn.style.width = (s.pw = hw * 2).toFixed(1) + "px";
                    s.btn.style.height = (s.ph = hh * 2).toFixed(1) + "px";
                }
                if (fs !== s.fs) {
                    s.fs = fs;
                    s.btn.style.fontSize = fs + "px";
                }
                if (Math.abs(cx - hw - s.px) > 0.2 || Math.abs(cy - hh - s.py) > 0.2) {
                    s.px = cx - hw;
                    s.py = cy - hh;
                    setDom(s.btn, s.px, s.py);
                }
                s.name.style.opacity = String(1 - 0.55 * k);
                s.btn.classList.toggle("on", act);
            }
            spill.intensity = 9 * spillI;
            meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor)
                m.instanceColor.needsUpdate = true; });
            for (const m of [rim, edge]) {
                m.instanceMatrix.needsUpdate = true;
                if (m.instanceColor)
                    m.instanceColor.needsUpdate = true;
            }
            ao.instanceMatrix.needsUpdate = true;
            seamMat.color.setScalar(0.04 + 0.62 * sm(0.7, 0.84, p) * (1 - sm(0.86, 0.95, p)));
            // shelf labels: each plate is projected at both ends, so the text keeps the plate's width
            for (let i = 0; i < 3; i++) {
                const l = labels[i], sh = shelf[i];
                scr(-W / 2, sh.ly, 0.03, W_, H_);
                const x = Tv.x, y = Tv.y;
                scr(-W / 2 + LBW, sh.ly, 0.03, W_, H_);
                const wpx = Tv.x - x, sPx = wpx / LBW;
                if (Math.abs(l.w - wpx) > 0.3) {
                    l.w = wpx;
                    l.d.style.width = wpx.toFixed(1) + "px";
                    l.a.style.fontSize = Math.max(phone ? 20 : 22, (phone ? 0.4 : 0.34) * sPx).toFixed(1) + "px";
                    l.b.style.fontSize = Math.max(12.5, 0.17 * sPx).toFixed(1) + "px";
                }
                if (Math.abs(x - l.x) > 0.2 || Math.abs(y - l.y) > 0.2) {
                    l.x = x;
                    l.y = y;
                    setDom(l.d, x, y, " translateY(-50%)");
                }
            }
            // fades: heading early, the hint a little longer, everything once the door takes over
            const hs = lerp(1, 0.78, sm(0.12, 0.2, p));
            if (hs !== lastHs) {
                lastHs = hs;
                head.style.transform = `scale(${hs.toFixed(3)})`;
            }
            head.style.opacity = String(phone ? 1 - sm(0.13, 0.2, p) : 1 - sm(0.36, 0.42, p));
            hint1.style.opacity = open >= 0 ? "0" : "1";
            overlay.style.visibility = live ? "" : "hidden";
            overlay.style.opacity = String(1 - sm(0.84, 0.9, p));
        },
        dispose() {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
            scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m) {
                (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose?.(); x.dispose?.(); });
            } });
            meshes.forEach((m) => m.dispose());
            rim.dispose();
            edge.dispose();
            ao.dispose();
        },
    };
}
