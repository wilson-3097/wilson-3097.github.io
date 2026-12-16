// The desk scene shared by the hero ("night") and the contact section ("daylight"): the approved hero B scene, ported from
// heroes/b/main.ts into a factory so that two instances can exist. No module-level state: everything lives inside buildDesk.
import { buildUnderdesk } from "./underdesk.js"; // b6
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { draw as drawCkt, chamf, rng } from "./circuit.js";
export function buildDesk(ctx, o) {
    const MAIN = 0x111217, GREY = 0xdfe5e8, RED = 0xe5232c;
    const params = new URLSearchParams(location.search);
    const reduced = ctx.reducedMotion;
    const kitPr = ctx.kit.uPr;
    const V3 = THREE.Vector3;
    const clamp01 = (x) => Math.min(1, Math.max(0, x));
    let deskBot = null, deskTop = null, deskLines = null;
    const mkCv = () => { const c = document.createElement("canvas"); c.width = ED_W; c.height = ED_H; return c; };
    const ed = { lines: [], ctx: null, tex: null, caret: true };
    const live = { rings: [], hot: [], vals: null, brushed: null, burst: { value: -99 }, gliding: false };
    const tierN = ctx.tier;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(MAIN);
    scene.fog = new THREE.Fog(MAIN, 2.0, 4.6);
    scene.environmentIntensity = 0.26;
    // ---------- materials ----------
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const mat = {
        desk: std({ color: 0x17191f, roughness: 0.27, metalness: 0.2 }),
        wall: std({ color: 0x0d0e11, roughness: 0.95, metalness: 0 }),
        frame: std({ color: 0x1f2227, roughness: 0.38, metalness: 0.9 }),
        metal: std({ color: 0x7c838a, roughness: 0.28, metalness: 1 }),
        plasticDark: std({ color: 0x1b1d22, roughness: 0.55, metalness: 0.05 }),
        plasticGrey: std({ color: 0x8b9298, roughness: 0.5, metalness: 0.05 }),
        board: std({ color: 0x121418, roughness: 0.55, metalness: 0.35 }),
        sink: std({ color: 0x9aa2a8, roughness: 0.33, metalness: 1 }),
        ceramic: new THREE.MeshPhysicalMaterial({ color: 0xaab1b6, roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }),
        rubber: std({ color: 0x14151a, roughness: 0.9, metalness: 0 }),
        glass: new THREE.MeshPhysicalMaterial({ color: GREY, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, ior: 1.5, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false }),
    };
    const redMat = (i) => std({ color: 0x2a0204, emissive: RED, emissiveIntensity: i, roughness: 0.4 });
    const redGlow = redMat(5); // shared by all fan rings and the GPU strip
    const coreMat = std({ color: 0x000000, emissive: 0xffd8d8, emissiveIntensity: 3 }); // hot near-white core inside the red
    const discMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false, map: ctex(128, 128, (g) => { for (let i = 0; i < 90; i++) {
            g.strokeStyle = `rgba(200,205,210,${0.05 + Math.random() * 0.12})`;
            g.lineWidth = 1 + Math.random() * 2;
            g.beginPath();
            g.arc(64, 64, 10 + Math.random() * 52, Math.random() * 6.28, Math.random() * 6.28 + 1.2);
            g.stroke();
        } }, [1, 1], true) }); // motion-blur disc
    function add(parent, geo, m, x = 0, y = 0, z = 0, cast = false) {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        o.castShadow = cast;
        o.receiveShadow = true;
        parent.add(o);
        return o;
    }
    const rb = (w, h, d, r = 0.004) => new RoundedBoxGeometry(w, h, d, r > 0.0045 ? 2 : 1, r); // 1 segment for the small parts: 108 instead of 300 triangles
    const nr = (o) => { o.userData.nr = true; return o; }; // left out of the desk reflection pass
    // ---------- contact shadow blobs ----------
    const blobTex = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g = c.getContext("2d", { willReadFrequently: true });
        const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64);
        gr.addColorStop(0, "rgba(0,0,0,1)");
        gr.addColorStop(0.5, "rgba(0,0,0,0.55)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 128, 128);
        const t = new THREE.CanvasTexture(c);
        return t;
    })();
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.9, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
    function blob(x, z, w, d, rot = 0, op = 1) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), op === 1 ? blobMat : blobMat.clone());
        if (op !== 1)
            m.material.opacity = op;
        m.rotation.set(-Math.PI / 2, 0, rot);
        m.position.set(x, 0.0008, z);
        m.renderOrder = 1;
        m.userData.bakeT = true;
        nr(m);
        scene.add(m);
        const m2 = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, d * 0.6), blobMat); // tight core under the object
        m2.rotation.copy(m.rotation);
        m2.position.copy(m.position);
        m2.renderOrder = 1;
        m2.userData.bakeT = true;
        nr(m2);
        scene.add(m2);
    }
    // ---------- room ----------
    // desk: a 12 mm smoked-glass slab over a lit cavity, in a thin dark metal frame (see-through weighted by view angle)
    const glassDesk = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.3, depthWrite: false });
    live.clearU = { uClear: { value: 0 } };
    glassDesk.onBeforeCompile = (sh) => { sh.uniforms.uClear = live.clearU.uClear; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uClear;").replace("vec4 diffuseColor = vec4( diffuse, opacity );", "vec4 diffuseColor = vec4( diffuse, opacity );\n float ndv = abs(dot(normalize(vNormal), normalize(vViewPosition)));\n diffuseColor.a = mix(mix(0.97, 0.8, smoothstep(0.2, 0.9, ndv)), 0.07, uClear);"); };
    live.glassDesk = glassDesk;
    add(scene, rb(2.6, 0.012, 1.0, 0.004), glassDesk, 0, -0.006, 0).receiveShadow = true;
    {
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 0.012, 1.0)), new THREE.LineBasicMaterial({ color: GREY, transparent: true, opacity: 0.45 }));
        e.position.y = -0.006;
        scene.add(e);
        const fr = (w, h, d, x, y, z) => { add(scene, rb(w, h, d, 0.003), mat.frame, x, y, z); };
        fr(2.62, 0.014, 1.02, 0, -0.07, 0);
        fr(2.62, 0.052, 0.014, 0, -0.038, 0.503);
        fr(2.62, 0.052, 0.014, 0, -0.038, -0.503);
        fr(0.014, 0.052, 1.02, 1.303, -0.038, 0);
        fr(0.014, 0.052, 1.02, -1.303, -0.038, 0);
    }
    add(scene, new THREE.PlaneGeometry(8, 4), mat.wall, 0, 1.4, -0.52).receiveShadow = true;
    { // soft dark gradient where the desk meets the wall
        const g = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, map: ctex(4, 64, (c) => { const gr = c.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, "rgba(0,0,0,0.85)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 4, 64); }, [1, 1], true) }));
        g.position.set(0, 0.2, -0.514);
        g.renderOrder = 1;
        scene.add(g);
    }
    // ---------- lights ----------
    const key = new THREE.DirectionalLight(GREY, 1.0);
    key.position.set(-1.3, 1.7, 1.5);
    key.castShadow = true;
    key.shadow.autoUpdate = false;
    key.shadow.needsUpdate = true; // b6: refreshed at 1/3 rate in step(), never during a glide
    let shFr = 0;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.0, bottom: -1.0, near: 0.5, far: 5 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
    scene.add(key);
    const redLight = (x, y, z, i, dist) => {
        const l = new THREE.PointLight(RED, i, dist, 2);
        l.userData.base = i;
        (live.reds ??= []).push(l);
        l.position.set(x, y, z);
        scene.add(l);
        return l;
    };
    // ---------- fans ----------
    // static parts are plain meshes (merged later by bake); the spinning parts of all fans are three InstancedMeshes
    const fans = [];
    const frameShape = (() => {
        const s = new THREE.Shape(), h = 0.0625, r = 0.012;
        s.moveTo(-h + r, -h);
        s.lineTo(h - r, -h);
        s.quadraticCurveTo(h, -h, h, -h + r);
        s.lineTo(h, h - r);
        s.quadraticCurveTo(h, h, h - r, h);
        s.lineTo(-h + r, h);
        s.quadraticCurveTo(-h, h, -h, h - r);
        s.lineTo(-h, -h + r);
        s.quadraticCurveTo(-h, -h, -h + r, -h);
        const hole = new THREE.Path();
        hole.absarc(0, 0, 0.058, 0, Math.PI * 2, true);
        s.holes.push(hole);
        return s;
    })();
    const fanFrameGeo = new THREE.ExtrudeGeometry(frameShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1, curveSegments: 8 });
    const fanRingGeo = new THREE.TorusGeometry(0.0535, 0.0048, 6, 44); // frosted diffuser ring
    const fanCoreGeo = new THREE.TorusGeometry(0.0535, 0.0011, 4, 44);
    const fanExtraGeo = (() => {
        const p = [];
        for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
                p.push(new THREE.CylinderGeometry(0.0038, 0.0038, 0.003, 8).rotateX(Math.PI / 2).translate(sx * 0.0525, sz * 0.0525, 0.0235));
                p.push(new THREE.CylinderGeometry(0.0055, 0.0055, 0.002, 8).rotateX(Math.PI / 2).translate(sx * 0.0525, sz * 0.0525, -0.001));
            }
        for (let i = 0; i < 3; i++)
            p.push(new THREE.BoxGeometry(0.0022, 0.044, 0.0035).translate(0, 0.036, 0.003).rotateZ((i * Math.PI * 2) / 3));
        return mergeGeometries(p);
    })();
    const hubCapMat = std({ color: 0x3a3e45, metalness: 0.9, roughness: 0.35, bumpMap: ctex(128, 128, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#fff"; g.lineWidth = 2; for (let r = 8; r < 64; r += 9) {
            g.beginPath();
            g.arc(64, 64, r, 0, 6.29);
            g.stroke();
        } }, [1, 1]), bumpScale: 1.2 });
    const fanHubGeo = new THREE.CylinderGeometry(0.02, 0.022, 0.012, 16).rotateX(Math.PI / 2);
    const bladeGeo = (() => {
        const s = new THREE.Shape();
        s.moveTo(0.017, -0.004);
        s.quadraticCurveTo(0.036, 0.02, 0.056, 0.008);
        s.quadraticCurveTo(0.042, -0.004, 0.027, -0.016);
        s.lineTo(0.017, -0.004);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.0025, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0007, bevelSegments: 1, curveSegments: 4 });
        g.rotateX(0.35);
        const parts = [];
        for (let i = 0; i < 7; i++)
            parts.push(g.clone().rotateZ((i * Math.PI * 2) / 7));
        return mergeGeometries(parts);
    })();
    const bladeMat = std({ color: 0x30343b, roughness: 0.28, metalness: 0.3, side: THREE.DoubleSide });
    // one shared ring material: each fan's rings ignite in turn through a per-vertex delay (aI), driven by the power-on clock
    const ringU = { uPT: { value: 99 } };
    const ringMat = redMat(5);
    ringMat.roughness = 0.85;
    ringMat.onBeforeCompile = (sh) => {
        sh.uniforms.uPT = ringU.uPT;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aI; varying float vIgn; uniform float uPT;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvIgn = clamp((uPT - (0.5 + 0.11 * aI)) / 0.25, 0.0, 1.0);");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vIgn;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vIgn;");
    };
    const fanDisc = new THREE.CircleGeometry(0.056, 24);
    function makeFan(parent, scale, speed) {
        const g = new THREE.Group();
        g.scale.setScalar(scale);
        add(g, fanFrameGeo, mat.plasticDark);
        add(g, fanExtraGeo, mat.frame);
        const rg = fanRingGeo.clone();
        rg.setAttribute("aI", new THREE.BufferAttribute(new Float32Array(rg.attributes.position.count).fill(fans.length), 1));
        add(g, rg, ringMat, 0, 0, 0.0115);
        add(g, fanCoreGeo, coreMat, 0, 0, 0.0115);
        add(g, fanDisc, discMat, 0, 0, 0.0135).userData.bakeT = true;
        fans.push({ g, speed, ang: 0 });
        parent.add(g);
        return g;
    }
    const spinners = {};
    function buildSpinners(parent) {
        const n = fans.length;
        spinners.blade = new THREE.InstancedMesh(bladeGeo, bladeMat, n);
        spinners.hub = new THREE.InstancedMesh(fanHubGeo, mat.frame, n);
        spinners.cap = new THREE.InstancedMesh(new THREE.CircleGeometry(0.016, 20).translate(0, 0, 0.0066), hubCapMat, n);
        for (const k of ["blade", "hub", "cap"]) {
            spinners[k].frustumCulled = false;
            spinners[k].receiveShadow = true;
            parent.add(spinners[k]);
        }
        fans.forEach((f) => f.g.updateMatrix());
        spinFans(0);
    }
    const _fm = new THREE.Matrix4(), _rz = new THREE.Matrix4(), _tz = new THREE.Matrix4().makeTranslation(0, 0, 0.011);
    function spinFans(dt, spin = 0, t = 0) {
        fans.forEach((f, i) => {
            f.ang += f.speed * (1 + 0.04 * Math.sin(t * 0.35 + i)) * spin * dt;
            _fm.copy(f.g.matrix).multiply(_rz.makeRotationZ(f.ang)).multiply(_tz);
            for (const k of ["blade", "hub", "cap"])
                spinners[k].setMatrixAt(i, _fm);
        });
        for (const k of ["blade", "hub", "cap"])
            spinners[k].instanceMatrix.needsUpdate = true;
    }
    // ---------- tower ----------
    const tower = new THREE.Group();
    tower.position.set(0.66, 0, -0.12);
    scene.add(tower);
    live.hot.push({ name: "tower", obj: tower });
    {
        const T = tower;
        const y0 = 0.012;
        for (const [x, z] of [[-0.1, -0.19], [0.1, -0.19], [-0.1, 0.19], [0.1, 0.19]])
            add(T, new THREE.CylinderGeometry(0.014, 0.016, y0, 12), mat.rubber, x, y0 / 2, z);
        add(T, rb(0.27, 0.02, 0.47, 0.006), mat.frame, 0, 0.022, 0, true);
        // top: frame rails with a perforated mesh panel so the radiator fans show through
        for (const sz of [-1, 1])
            add(T, rb(0.27, 0.02, 0.02, 0.006), mat.frame, 0, 0.532, sz * 0.225, true);
        for (const sx of [-1, 1])
            add(T, rb(0.02, 0.02, 0.43, 0.006), mat.frame, sx * 0.125, 0.532, 0, true);
        const mesh = add(T, new THREE.PlaneGeometry(0.23, 0.43), std({ color: 0x2c2f36, roughness: 0.4, metalness: 0.9, side: THREE.DoubleSide, alphaTest: 0.5, alphaMap: ctex(32, 32, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#000"; for (const [x, y] of [[8, 8], [24, 24]]) {
                g.beginPath();
                g.arc(x, y, 5.5, 0, 6.29);
                g.fill();
            } }, [29, 54]) }), 0, 0.5405, 0);
        mesh.rotation.x = -Math.PI / 2;
        for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
                if (!(sx === -1 && sz === 1))
                    add(T, rb(0.016, 0.49, 0.016, 0.0045), mat.frame, sx * 0.127, 0.277, sz * 0.227, true);
            } // no corner post: glass meets glass
        add(T, rb(0.26, 0.49, 0.008, 0.002), mat.frame, 0, 0.277, -0.226, true);
        add(T, rb(0.008, 0.49, 0.45, 0.002), mat.frame, 0.126, 0.277, 0, true);
        // glass: front and left, thick enough to show an edge
        const edgeMat = new THREE.LineBasicMaterial({ color: GREY, transparent: true, opacity: 0.7 });
        const glass = (w, h, d, x, y, z) => {
            const gm = add(T, rb(w, h, d, 0.0025), mat.glass, x, y, z);
            gm.renderOrder = 5;
            gm.receiveShadow = false;
            const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), edgeMat);
            e.position.set(x, y, z);
            T.add(e);
        };
        glass(0.262, 0.488, 0.006, -0.005, 0.277, 0.233);
        glass(0.006, 0.488, 0.46, -0.131, 0.277, 0.005);
        // motherboard plate on the right wall: designed circuitry (bundles, fan-outs, clear zones, hatch) as colour and bump
        add(T, rb(0.006, 0.4, 0.36, 0.002), mat.board, 0.117, 0.3, 0);
        {
            const sp = {
                x0: -0.18, y0: 0.1, w: 0.36, h: 0.4, laneW: 0.0009, pitch: 0.0034, hatchStep: 0.007, clear: 0.0006,
                zones: [{ x: -0.015, y: 0.295, w: 0.09, h: 0.09 }, { x: -0.121, y: 0.285, w: 0.06, h: 0.13 }, { x: -0.14, y: 0.2415, w: 0.28, h: 0.011 }, { x: -0.186, y: 0.145, w: 0.052, h: 0.062 }, { x: -0.181, y: 0.135, w: 0.012, h: 0.33 }, { x: 0.085, y: 0.255, w: 0.08, h: 0.17 }],
                bundles: [
                    { pts: [[-0.015, 0.36], [-0.04, 0.36], [-0.04, 0.43], [-0.062, 0.43]], n: 8, fan: "end" },
                    { pts: [[-0.015, 0.32], [-0.045, 0.32], [-0.045, 0.265], [-0.075, 0.265]], n: 8, fan: "end" },
                    { pts: [[0.03, 0.295], [0.03, 0.268]], n: 12, pitch: 0.0026, fan: "end", hi: true },
                    { pts: [[-0.169, 0.4], [-0.15, 0.4], [-0.15, 0.455], [-0.09, 0.455]], n: 6, fan: "end" },
                    { pts: [[0.075, 0.37], [0.082, 0.37], [0.082, 0.45], [0.16, 0.45]], n: 6, fan: "end" },
                    { pts: [[-0.134, 0.18], [-0.11, 0.18], [-0.09, 0.2], [-0.09, 0.225], [-0.05, 0.225]], n: 5, fan: "end", chamfer: 0.016 },
                ],
                chips: [{ x: -0.13, y: 0.14, w: 0.03, h: 0.03, kind: "qfp" }, { x: 0.14, y: 0.14, w: 0.04, h: 0.03, kind: "bga" }, { x: 0.12, y: 0.47, w: 0.022, h: 0.014, kind: "sot" }],
                vias: [[0.0, 0.275], [0.06, 0.275], [-0.03, 0.45], [0.1, 0.47], [-0.15, 0.3], [0.16, 0.3], [0.17, 0.225], [-0.1, 0.12], [0.02, 0.125], [0.09, 0.125]],
                bigPads: [[-0.17, 0.49], [0.17, 0.49], [-0.17, 0.11], [0.17, 0.11], [0.0, 0.1]],
            };
            const fx = Number(params.get("fx") ?? 1), fy = Number(params.get("fy") ?? -1);
            const col = cktTex(1024, 1138, sp, { bg: "#0c0d10", hatch: "#16191d", trace: "#3a4048", hi: "#5d656e", pad: "#7a838c", silk: "#30353b" }, true, fx, fy);
            const bmp = cktTex(1024, 1138, sp, { bg: "#404040", hatch: "#454545", trace: "#b0b0b0", hi: "#e0e0e0", pad: "#ffffff", silk: "#707070" }, false, fx, fy);
            mat.board.map = col;
            mat.board.bumpMap = bmp;
            mat.board.bumpScale = 1.5;
            mat.board.color.set(0xffffff);
            const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 8).rotateZ(Math.PI / 2), mat.sink, 24);
            const chokes = new THREE.InstancedMesh(rb(0.012, 0.01, 0.01, 0.002), mat.plasticDark, 14);
            const mm = new THREE.Matrix4();
            for (let i = 0; i < 24; i++) {
                mm.setPosition(0.107, 0.465, -0.12 + i * 0.0125);
                caps.setMatrixAt(i, mm);
            }
            for (let i = 0; i < 14; i++) {
                mm.setPosition(0.106, 0.44, -0.12 + i * 0.02);
                chokes.setMatrixAt(i, mm);
            }
            T.add(caps, chokes);
            add(T, rb(0.011, 0.008, 0.28, 0.002), mat.plasticDark, 0.107, 0.247, 0); // slot connector
        }
        add(T, rb(0.02, 0.06, 0.05, 0.004), mat.sink, 0.103, 0.18, -0.16); // chipset block
        add(T, rb(0.026, 0.02, 0.026, 0.004), mat.sink, 0.1, 0.28, 0.15);
        // VRM heat-sink: base + instanced fins
        add(T, rb(0.014, 0.33, 0.012, 0.002), mat.sink, 0.106, 0.3, -0.175);
        const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 0.0016, 0.034), mat.sink, 22);
        const m4 = new THREE.Matrix4();
        for (let i = 0; i < 22; i++) {
            m4.setPosition(0.1, 0.14 + i * 0.0145, -0.158);
            fins.setMatrixAt(i, m4);
        }
        fins.castShadow = false;
        T.add(fins);
        // memory sticks
        const ramMats = [];
        const stickGeo = rb(0.026, 0.13, 0.005, 0.0015);
        for (let i = 0; i < 4; i++) {
            const z = -0.115 + i * 0.0155;
            add(T, stickGeo, live.brushed ?? (live.brushed = std({ color: 0x6a7077, metalness: 1, roughness: 1 })), 0.101, 0.35, z);
            const rm = redMat(1);
            ramMats.push(rm);
            add(T, rb(0.027, 0.005, 0.0056, 0.0015), rm, 0.101, 0.417, z);
            add(T, rb(0.003, 0.12, 0.0036, 0.001), rm, 0.0875, 0.35, z);
        }
        T.userData.ram = ramMats;
        // pump head: body, recess, five red rings receding in depth
        const pump = new THREE.Group();
        pump.position.set(0.082, 0.34, 0.03);
        pump.rotation.y = -Math.PI / 2; // local +z faces -x (toward the glass)
        T.add(pump);
        const knurl = std({ color: 0x2c2f36, metalness: 0.9, roughness: 0.35, bumpMap: ctex(64, 16, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 64, 16); g.fillStyle = "#fff"; for (let x = 0; x < 64; x += 4)
                g.fillRect(x, 0, 2, 16); }, [48, 1]), bumpScale: 1.5 });
        add(pump, new THREE.CylinderGeometry(0.046, 0.046, 0.04, 40).rotateX(Math.PI / 2), knurl, 0, 0, -0.02);
        {
            const cap = add(pump, new THREE.CircleGeometry(0.039, 40), new THREE.MeshPhysicalMaterial({ color: GREY, transparent: true, opacity: 0.1, roughness: 0.03, clearcoat: 1, depthWrite: false, envMapIntensity: 2 }), 0, 0, 0.0015);
            cap.renderOrder = 5;
            cap.receiveShadow = false;
        }
        for (const zz of [0.045, 0.015])
            add(T, new THREE.CylinderGeometry(0.0105, 0.0105, 0.022, 20), knurl, 0.075, 0.392, zz);
        add(pump, new THREE.TorusGeometry(0.0425, 0.004, 10, 48), mat.metal, 0, 0, 0.0005);
        add(pump, new THREE.CylinderGeometry(0.039, 0.039, 0.03, 40, 1, true).rotateX(Math.PI / 2), std({ color: 0x0b0c0f, roughness: 0.3, metalness: 0.9, side: THREE.DoubleSide }), 0, 0, -0.014);
        add(pump, new THREE.CircleGeometry(0.039, 40), std({ color: 0x050506, roughness: 0.15, metalness: 1 }), 0, 0, -0.029);
        const pumpRings = [];
        [0.034, 0.0275, 0.021, 0.0145, 0.008].forEach((r, i) => {
            const m = redMat(3);
            pumpRings.push(m);
            add(pump, new THREE.TorusGeometry(r, 0.0016, 8, 56), m, 0, 0, i < 2 ? 0.0004 : -0.004 - i * 0.0055);
            add(pump, new THREE.TorusGeometry(r, 0.0006, 6, 56), coreMat, 0, 0, i < 2 ? 0.0004 : -0.004 - i * 0.0055);
        });
        T.userData.pumpRings = pumpRings;
        { // round screen on the pump cap: slow rotating ring gauge and four small bars
            const base = new THREE.Mesh(new THREE.CircleGeometry(0.0255, 40), new THREE.MeshBasicMaterial({ color: 0xcfd3d6, map: ctex(256, 256, (g) => {
                    g.fillStyle = "#07080a";
                    g.fillRect(0, 0, 256, 256);
                    g.strokeStyle = "#2c3036";
                    g.lineWidth = 3;
                    g.beginPath();
                    g.arc(128, 128, 118, 0, 6.29);
                    g.stroke();
                    [34, 58, 44, 72].forEach((h, i) => { g.fillStyle = i === 3 ? "#e5232c" : "#dfe5e8"; g.fillRect(70 + i * 33, 170 - h, 20, h); });
                    g.fillStyle = "#7c838a";
                    g.fillRect(70, 178, 119, 3);
                }, [1, 1], true) }));
            base.position.z = 0.0006;
            pump.add(base);
            const ringTex = ctex(256, 256, (g) => {
                g.clearRect(0, 0, 256, 256);
                g.lineCap = "butt";
                g.strokeStyle = "#dfe5e8";
                g.lineWidth = 7;
                g.beginPath();
                g.arc(128, 128, 112, 0.5, 4.3);
                g.stroke();
                g.strokeStyle = "#e5232c";
                g.lineWidth = 9;
                g.beginPath();
                g.arc(128, 128, 112, 4.5, 5.6);
                g.stroke();
                g.strokeStyle = "rgba(223,229,232,0.55)";
                g.lineWidth = 3;
                for (let i = 0; i < 36; i++) {
                    const a = i * 0.1745;
                    g.beginPath();
                    g.arc(128, 128, 98, a, a + 0.02);
                    g.stroke();
                }
            }, [1, 1], true);
            const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.0248, 40), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false }));
            gauge.position.z = 0.0009;
            gauge.renderOrder = 4;
            pump.add(gauge);
            live.gauge = gauge;
        }
        const weave = (() => {
            const c = document.createElement("canvas");
            c.width = 64;
            c.height = 64;
            const g = c.getContext("2d", { willReadFrequently: true });
            g.fillStyle = "#808080";
            g.fillRect(0, 0, 64, 64);
            g.strokeStyle = "#ffffff";
            g.lineWidth = 6;
            for (let i = -64; i < 128; i += 16) {
                g.beginPath();
                g.moveTo(i, 0);
                g.lineTo(i + 64, 64);
                g.stroke();
            }
            g.strokeStyle = "#101010";
            for (let i = -64; i < 128; i += 16) {
                g.beginPath();
                g.moveTo(i + 8, 64);
                g.lineTo(i + 72, 0);
                g.stroke();
            }
            const t = new THREE.CanvasTexture(c);
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(30, 3);
            return t;
        })();
        // rigid clear glass tubes pump -> radiator: visible wall, deep translucent red coolant with a slow streak and bubbles, lit from the fittings
        const glassTube = new THREE.MeshPhysicalMaterial({ color: GREY, transparent: true, opacity: 0.06, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, envMapIntensity: 3.2, side: THREE.DoubleSide });
        const fitRing = std({ color: 0x1a0204, emissive: RED, emissiveIntensity: 2.4, roughness: 0.4 });
        const bubbleMat = std({ color: 0xdfe5e8, roughness: 0.15, metalness: 0, emissive: GREY, emissiveIntensity: 0.15 });
        const bubbleGeo = new THREE.SphereGeometry(1, 8, 6);
        live.bubbles = [];
        const tubeAt = (pts) => {
            const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2])), false, "catmullrom", 0);
            const streak = ctex(128, 16, (g) => { g.fillStyle = "#34070b"; g.fillRect(0, 0, 128, 16); for (let i = 0; i < 2; i++) {
                const gr = g.createLinearGradient(i * 64, 0, i * 64 + 46, 0);
                gr.addColorStop(0, "#34070b");
                gr.addColorStop(0.5, "#ff5a62");
                gr.addColorStop(1, "#34070b");
                g.fillStyle = gr;
                g.fillRect(i * 64, 0, 46, 16);
            } }, [3, 1], true);
            (live.flow ??= []).push(streak);
            add(T, new THREE.TubeGeometry(curve, 120, 0.0072, 8), std({ color: 0x5a050a, emissive: RED, emissiveMap: streak, emissiveIntensity: 1.4, roughness: 0.2, transparent: true, opacity: 0.95, depthWrite: false })).renderOrder = 3;
            const o = add(T, new THREE.TubeGeometry(curve, 120, 0.0095, 10), glassTube);
            o.renderOrder = 5;
            o.receiveShadow = false;
            const w = add(T, new THREE.TubeGeometry(curve, 120, 0.0079, 8), glassTube);
            w.renderOrder = 5;
            w.receiveShadow = false;
            for (const u of [0.0, 1.0]) {
                const p = curve.getPointAt(u), q = curve.getPointAt(u === 0 ? 0.01 : 0.99);
                const r = new THREE.Mesh(new THREE.TorusGeometry(0.0108, 0.0013, 6, 18), fitRing);
                r.position.copy(p);
                r.lookAt(q.clone().add(p.clone().multiplyScalar(0)));
                r.position.copy(p).lerp(q, 0.0);
                T.add(r);
                r.lookAt(p.clone().add(q.clone().sub(p).normalize()));
            }
            const im = new THREE.InstancedMesh(bubbleGeo, bubbleMat, 5);
            im.frustumCulled = false;
            T.add(im);
            live.bubbles.push({ curve, im, ph: live.bubbles.length * 0.37 });
        };
        tubeAt([[0.075, 0.4, 0.045], [0.075, 0.46, 0.045], [0.075, 0.46, 0.205], [0.035, 0.46, 0.205], [0.035, 0.5, 0.205]]);
        tubeAt([[0.075, 0.4, 0.015], [0.075, 0.43, 0.015], [0.075, 0.43, 0.19], [0.0, 0.43, 0.19], [0.0, 0.5, 0.19]]);
        { // flat clear distribution plate on the tray with milled coolant channels
            const plate = add(T, rb(0.005, 0.17, 0.08, 0.002), new THREE.MeshPhysicalMaterial({ color: GREY, transparent: true, opacity: 0.12, roughness: 0.04, clearcoat: 1, envMapIntensity: 3, depthWrite: false }), 0.0975, 0.34, 0.125);
            plate.renderOrder = 5;
            plate.receiveShadow = false;
            const chan = ctex(256, 512, (g) => {
                g.clearRect(0, 0, 256, 512);
                g.lineJoin = "round";
                g.lineCap = "round";
                const P = (z, y) => [(z / 0.08) * 256, 512 - (y / 0.17) * 512]; // plate-local metres
                const paths = [[P(0.006, 0.16), P(0.006, 0.1), P(0.03, 0.1), P(0.03, 0.05), P(0.07, 0.05)], [P(0.074, 0.16), P(0.074, 0.12), P(0.05, 0.12), P(0.05, 0.075), P(0.034, 0.075)], [P(0.04, 0.16), P(0.04, 0.14), P(0.02, 0.14), P(0.02, 0.01)]];
                for (const pp of paths) {
                    const c = chamf(pp, 40);
                    for (const [w, st] of [[16, "rgba(223,229,232,0.55)"], [12, "#2a0408"], [8, "#7a0e15"]]) {
                        g.strokeStyle = st;
                        g.lineWidth = w;
                        g.beginPath();
                        c.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
                        g.stroke();
                    }
                    const e = pp[pp.length - 1], b0 = pp[0];
                    for (const q of [e, b0]) {
                        g.fillStyle = "#9aa2a8";
                        g.beginPath();
                        g.arc(q[0], q[1], 13, 0, 6.29);
                        g.fill();
                        g.fillStyle = "#101216";
                        g.beginPath();
                        g.arc(q[0], q[1], 6, 0, 6.29);
                        g.fill();
                    }
                }
            }, [1, 1], true);
            const dec = add(T, new THREE.PlaneGeometry(0.08, 0.17), std({ map: chan, transparent: true, roughness: 0.3, emissive: RED, emissiveMap: chan, emissiveIntensity: 0.3, depthWrite: false }), 0.0948, 0.34, 0.125);
            dec.rotation.y = -Math.PI / 2;
            dec.renderOrder = 4;
            dec.receiveShadow = false;
            for (const dz of [-0.034, 0.034])
                for (const dy of [-0.075, 0.075]) {
                    const sc = add(T, new THREE.CylinderGeometry(0.0035, 0.0035, 0.012, 10).rotateZ(Math.PI / 2), mat.metal, 0.1, 0.34 + dy, 0.125 + dz);
                    sc.receiveShadow = true;
                }
        }
        // radiator + three fans under the top
        for (const sx of [-1, 1])
            add(T, rb(0.008, 0.03, 0.4, 0.003), mat.frame, -0.005 + sx * 0.062, 0.505, 0);
        for (const sz of [-1, 1])
            add(T, rb(0.13, 0.03, 0.012, 0.003), mat.frame, -0.005, 0.505, sz * 0.194);
        {
            const rf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.118, 0.024, 0.0015), mat.sink, 38), m5 = new THREE.Matrix4();
            for (let i = 0; i < 38; i++) {
                m5.setPosition(-0.005, 0.505, -0.18 + i * 0.0097);
                rf.setMatrixAt(i, m5);
            }
            T.add(rf);
        }
        for (let i = 0; i < 3; i++) {
            const f = makeFan(T, 1, 5.2 + i * 0.7);
            f.position.set(-0.005, 0.491, -0.125 + i * 0.125);
            f.rotation.x = Math.PI / 2; // local +z -> down
        }
        // three intake fans on the back wall
        for (let i = 0; i < 3; i++) {
            const f = makeFan(T, 1, 4.6 + i * 0.55);
            f.position.set(-0.005, 0.18 + i * 0.125, -0.222);
        }
        // graphics card, vertical mount: slab, three small fans, red edge strips
        add(T, rb(0.034, 0.11, 0.32, 0.004), mat.frame, 0.083, 0.17, 0);
        add(T, rb(0.012, 0.004, 0.31, 0.0015), redGlow, 0.083, 0.2265, 0);
        add(T, rb(0.003, 0.004, 0.3, 0.001), redGlow, 0.0645, 0.2, 0);
        add(T, new THREE.CylinderGeometry(0.005, 0.005, 0.013, 12), mat.metal, 0.083, 0.1085, 0.15); // support bracket
        {
            const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.009), new THREE.MeshStandardMaterial({ color: 0x9aa2a8, metalness: 1, roughness: 0.4, transparent: true, alphaTest: 0.4, alphaMap: ctex(128, 40, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 128, 40); g.fillStyle = "#fff"; g.font = "700 34px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WP", 64, 22); }) }));
            wp.rotation.y = -Math.PI / 2;
            wp.position.set(0.0648, 0.2175, 0.12);
            T.add(wp);
        }
        { // riser ribbon from the slot to the vertical graphics card
            const path = new THREE.CatmullRomCurve3([new V3(0.1, 0.2485, -0.03), new V3(0.097, 0.258, -0.03), new V3(0.088, 0.266, -0.03), new V3(0.077, 0.258, -0.03), new V3(0.075, 0.228, -0.03)], false, "catmullrom", 0.5);
            const rp = [], ri = [];
            for (let i = 0; i <= 24; i++) {
                const p = path.getPointAt(i / 24);
                rp.push(p.x, p.y, p.z - 0.034, p.x, p.y, p.z + 0.034);
                if (i) {
                    const k = (i - 1) * 2;
                    ri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
                }
            }
            const rg = new THREE.BufferGeometry();
            rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
            rg.setIndex(ri);
            rg.computeVertexNormals();
            add(T, rg, std({ color: 0x454a53, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }));
            add(T, rb(0.012, 0.005, 0.072, 0.0015), mat.plasticDark, 0.1, 0.2495, -0.03);
            add(T, rb(0.012, 0.005, 0.072, 0.0015), mat.plasticDark, 0.075, 0.2275, -0.03);
            add(T, rb(0.003, 0.0012, 0.064, 0.0004), mat.metal, 0.1, 0.2525, -0.03);
        }
        { // raised, lit display stage along the bottom front with an engraved metal nameplate
            add(T, rb(0.19, 0.014, 0.05, 0.004), mat.frame, -0.005, 0.109, 0.182, true);
            add(T, rb(0.17, 0.0015, 0.002, 0.0006), std({ color: 0x111111, emissive: GREY, emissiveIntensity: 2.6 }), -0.005, 0.1167, 0.2055);
            add(T, rb(0.19, 0.0012, 0.0012, 0.0004), redGlow, -0.005, 0.1015, 0.2065);
            const plateTex = (draw, srgb) => ctex(256, 112, draw, [1, 1], srgb);
            const base = (g, bg) => { g.fillStyle = bg; g.fillRect(0, 0, 256, 112); };
            const np = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.0219), std({ color: 0xffffff, metalness: 1, roughness: 0.38,
                map: plateTex((g) => { base(g, "#8d959c"); g.strokeStyle = "#5a6168"; g.lineWidth = 3; g.strokeRect(6, 6, 244, 100); g.fillStyle = "#23272d"; g.font = "700 74px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WP", 128, 60); }, true),
                bumpMap: plateTex((g) => { base(g, "#c0c0c0"); g.fillStyle = "#202020"; g.font = "700 74px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WP", 128, 60); }, false), bumpScale: 2 }));
            np.position.set(-0.03, 0.1315, 0.1935);
            np.rotation.x = -0.55;
            np.castShadow = false; /* b7: its shadow-depth shader compiled on the first return from the top view */
            T.add(np);
            np.userData.keep = true;
        }
        const sleeve = std({ color: 0x1c1e23, roughness: 0.85, metalness: 0.1, bumpMap: weave, bumpScale: 1.5 });
        const bundle = (pts, n, rad, sp) => {
            const gs = [];
            for (let k = 0; k < n; k++) {
                const o = (k - (n - 1) / 2) * sp;
                gs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2] + o))), 40, rad, 6));
            }
            add(T, mergeGeometries(gs), sleeve);
        };
        bundle([[0.09, 0.228, -0.12], [0.095, 0.26, -0.14], [0.108, 0.3, -0.17], [0.112, 0.34, -0.19]], 6, 0.0022, 0.005); // GPU power strands
        bundle([[0.1, 0.105, 0.17], [0.108, 0.16, 0.19], [0.109, 0.3, 0.19], [0.109, 0.44, 0.17], [0.108, 0.465, 0.14]], 14, 0.0022, 0.0042); // main cable
        {
            const cb = new THREE.InstancedMesh(rb(0.007, 0.006, 0.065, 0.002), mat.plasticDark, 4), mc = new THREE.Matrix4();
            [[0.109, 0.2, 0.19], [0.109, 0.3, 0.19], [0.109, 0.4, 0.185], [0.104, 0.28, -0.15]].forEach((p, i) => { mc.setPosition(p[0], p[1], p[2]); cb.setMatrixAt(i, mc); });
            T.add(cb);
        }
        for (let i = 0; i < 3; i++) {
            const f = makeFan(T, 0.72, 6 + i * 0.5);
            f.position.set(0.066, 0.17, -0.1 + i * 0.1);
            f.rotation.y = -Math.PI / 2;
        }
        // power-supply shroud with vents
        add(T, rb(0.246, 0.07, 0.4, 0.005), mat.frame, 0, 0.067, 0);
        const vents = new THREE.InstancedMesh(rb(0.19, 0.002, 0.012, 0.0005), std({ color: 0x07080a, roughness: 0.8 }), 10);
        for (let i = 0; i < 10; i++) {
            m4.setPosition(0, 0.1035, -0.16 + i * 0.032);
            vents.setMatrixAt(i, m4);
        }
        T.add(vents);
        buildSpinners(T);
        // red light spilling out
        T.userData.lights = [redLight(0.66 + 0.06, 0.34, -0.12 + 0.04, 0.045, 1.0), redLight(0.66 - 0.02, 0.3, -0.12 - 0.12, 0.025, 0.9), redLight(0.66 + 0.02, 0.16, -0.12 + 0.02, 0.03, 0.8), redLight(0.66, 0.4, -0.12 + 0.17, 0.015, 0.8)];
        // spill onto the wall behind and the desk in front
        redLight(0.62, 0.3, -0.42, 0.09, 1.3);
        redLight(0.4, 0.03, 0.12, 0.03, 0.7);
    }
    blob(0.66, -0.12, 0.62, 0.75, 0, 1);
    blob(0.66, -0.12, 0.4, 0.55, 0, 1);
    for (const [fx, fz] of [[-0.1, -0.19], [0.1, -0.19], [-0.1, 0.19], [0.1, 0.19]])
        blob(0.66 + fx, -0.12 + fz, 0.07, 0.07);
    // ---------- monitor ----------
    // r14: a 21:9 ultrawide, curved like a 1900R panel (concave toward the viewer). Every part bends with sag(); the screen mesh is the portal door,
    // so the door is the bent panel itself (the portal child shares its geometry) and the ride-in lands on exactly the surface that is drawn.
    const MON = { x: -0.3, z: -0.22, y: 0.3, w: 0.78, h: 0.3343 };
    const SCREEN_Z = MON.z + 0.0085, CURVE_R = 1.9, ED_W = 1344, ED_H = 576; // the editor canvas has the panel's 7:3 aspect
    const sag = (dx) => CURVE_R - Math.sqrt(CURVE_R * CURVE_R - dx * dx);
    const yawAt = (dx) => -Math.asin(dx / CURVE_R); // rotation about y that makes a part sit square on the panel at dx
    function bend(g, dz = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++)
        p.setZ(i, p.getZ(i) + sag(p.getX(i)) + dz); g.computeVertexNormals(); return g; }
    const bentBox = (w, h, d, seg) => bend(new THREE.BoxGeometry(w, h, d, seg, 1, 1));
    {
        const m = new THREE.Group();
        scene.add(m);
        live.hot.push({ name: "monitor", obj: m });
        live.monBody = add(m, bentBox(MON.w + 0.012, MON.h + 0.012, 0.016, 64), mat.frame, MON.x, MON.y, MON.z, true);
        live.monBody.userData.keep = true;
        add(m, bentBox(MON.w - 0.05, MON.h - 0.07, 0.022, 32), mat.frame, MON.x, MON.y - 0.005, MON.z - 0.017, true); // back shell
        add(m, rb(0.034, 0.2, 0.012, 0.004), mat.metal, MON.x, 0.1, MON.z - 0.04, true);
        add(m, rb(0.3, 0.01, 0.15, 0.004), std({ color: 0x4d5459, roughness: 0.65, metalness: 0.35 }), MON.x, 0.005, MON.z - 0.02, true);
        const tex = (() => {
            const c = document.createElement("canvas");
            c.width = ED_W;
            c.height = ED_H;
            const g = c.getContext("2d");
            ed.ctx = g;
            edInit();
            drawDesktop(g);
            const t = new THREE.CanvasTexture(c);
            t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 4;
            ed.tex = t;
            return t;
        })();
        live.screenMat = std({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.95 });
        const screen = add(m, bend(new THREE.PlaneGeometry(MON.w, MON.h, 64, 1)), live.screenMat, MON.x, MON.y, SCREEN_Z);
        live.screen = screen;
        screen.userData.keep = true;
        screen.receiveShadow = false;
        // light bar
        add(m, bentBox(0.56, 0.014, 0.034, 24), mat.frame, MON.x, MON.y + MON.h / 2 + 0.012, MON.z + 0.008, true);
        live.barMat = std({ color: 0x222222, emissive: GREY, emissiveIntensity: 2.2 });
        add(m, bentBox(0.52, 0.003, 0.02, 24), live.barMat, MON.x, MON.y + MON.h / 2 + 0.0045, MON.z + 0.012);
        {
            const bt = MON.y + MON.h / 2;
            const led = new THREE.InstancedMesh(rb(0.004, 0.0032, 0.016, 0.0008), std({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 4 }), 24), ml = new THREE.Matrix4();
            for (let i = 0; i < 24; i++) {
                const dx = (i - 11.5) * 0.0217;
                ml.makeRotationY(yawAt(dx)).setPosition(MON.x + dx, bt + 0.0048, MON.z + 0.012 + sag(dx));
                led.setMatrixAt(i, ml);
            } // LED hot spots under the diffuser
            m.add(led);
            const pdx = 0.27, py = bt + 0.012, pz = MON.z + 0.027 + sag(pdx);
            add(m, new THREE.CylinderGeometry(0.008, 0.008, 0.004, 20).rotateX(Math.PI / 2).rotateY(yawAt(pdx)), mat.metal, MON.x + pdx, py, pz); // touch puck
            const ring = add(m, new THREE.TorusGeometry(0.0078, 0.0009, 6, 24).rotateY(yawAt(pdx)), redMat(3), MON.x + pdx, py, pz + 0.0025);
            ring.castShadow = false;
            add(m, rb(0.07, 0.034, 0.026, 0.004), mat.frame, MON.x, bt - 0.004, MON.z - 0.035, true); // counterweight clamp at the back
        }
        const spot = new THREE.SpotLight(GREY, 0.3, 1.4, 0.9, 1, 2);
        spot.position.set(MON.x, MON.y + MON.h / 2 + 0.01, MON.z + 0.03);
        spot.target.position.set(MON.x, 0, MON.z + 0.3);
        scene.add(spot, spot.target);
        live.spot = spot;
        const spill = new THREE.SpotLight(0xcfd8dc, 0.2, 1.6, 1.1, 1, 2); // screen light on keyboard and desk
        spill.position.set(MON.x, MON.y, MON.z + 0.06);
        spill.target.position.set(MON.x, 0, MON.z + 0.55);
        scene.add(spill, spill.target);
        live.spill = spill;
        const bias = new THREE.SpotLight(GREY, 0.3, 1.2, 1.0, 1, 2); // white bias light washing the wall behind the monitor; a spot aimed at the wall, so it leaves no glint on the glass desk
        bias.position.set(MON.x, MON.y, MON.z - 0.16);
        bias.target.position.set(MON.x, MON.y, -0.6);
        scene.add(bias, bias.target);
        live.bias = bias;
        const rim = new THREE.PointLight(GREY, 0.22, 1.1, 2); // faint grey rim for headphones and the monitor's left edge
        rim.position.set(-1.0, 0.32, -0.3);
        scene.add(rim);
        live.rim = rim;
        blob(MON.x, MON.z - 0.02, 0.44, 0.24);
    }
    // ---------- keyboard, mouse, mug, headphones, portrait display ----------
    {
        const kb = new THREE.Group();
        kb.position.set(-0.3, 0, 0.1);
        kb.rotation.y = 0.07;
        scene.add(kb);
        const row = (...a) => a;
        const ch = (str, st = 0) => str.split("").map((c) => [c, 1, st]);
        const LAYOUT = [
            row(["esc", 1, 2], ...ch("1234567890-="), ["bksp", 2, 1], ["del", 1, 1]),
            row(["tab", 1.5, 1], ...ch("QWERTYUIOP[]"), ["\\", 1.5, 0], ["pg", 1, 1]),
            row(["caps", 1.75, 1], ...ch("ASDFGHJKL;'"), ["enter", 2.25, 2], ["pg", 1, 1]),
            row(["shift", 2.25, 1], ...ch("ZXCVBNM,./"), ["shift", 1.75, 1], ["up", 1, 1], ["end", 1, 1]),
            row(["ctrl", 1.25, 1], ["", 1.25, 1], ["alt", 1.25, 1], ["", 6.25, 0], ["alt", 1, 1], ["fn", 1, 1], ["", 1, -1], ["left", 1, 1], ["down", 1, 1], ["right", 1, 1]),
        ];
        LAYOUT.forEach((r) => { const w = r.reduce((a, k) => a + k[1], 0); if (Math.abs(w - 16) > 1e-6)
            throw new Error("keyboard row is " + w + "u, not 16u"); });
        const U = 0.0228, rows = 5, GAP = 0.0013, KX = -0.0125; // 1.3 mm gaps; the key block sits left of centre, the knob takes the right end of the case
        const CASE_W = 0.43, CASE_D = 0.14, CASE_H = 0.014, PLATE_Y = 0.0118, CAP_Y = 0.0145, CAP_H = 0.0085;
        const rrPath = (p, x0, z0, x1, z1, r) => { p.moveTo(x0 + r, z0); p.lineTo(x1 - r, z0); p.quadraticCurveTo(x1, z0, x1, z0 + r); p.lineTo(x1, z1 - r); p.quadraticCurveTo(x1, z1, x1 - r, z1); p.lineTo(x0 + r, z1); p.quadraticCurveTo(x0, z1, x0, z1 - r); p.lineTo(x0, z0 + r); p.quadraticCurveTo(x0, z0, x0 + r, z0); return p; };
        // CNC aluminium case: a rounded tray with a chamfered edge, a key well, brushed along x (anisotropic sheen)
        {
            const bv = 0.0012, hw = CASE_W / 2 - bv, hd = CASE_D / 2 - bv, sh = rrPath(new THREE.Shape(), -hw, -hd, hw, hd, 0.008);
            const wx = 0.1875 + 0.0025, wz = 0.057 + 0.005, wcx = KX;
            sh.holes.push(rrPath(new THREE.Path(), wcx - wx + bv, -wz + bv, wcx + wx - bv, wz - bv, 0.003));
            let cg = new THREE.ExtrudeGeometry(sh, { depth: CASE_H - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 6 });
            cg.rotateX(-Math.PI / 2).translate(0, bv, 0);
            cg = toCreasedNormals(cg, 0.7);
            const caseMat = new THREE.MeshPhysicalMaterial({ color: 0x59606a, metalness: 1, roughness: 0.4, anisotropy: 0.7, anisotropyRotation: 0, envMapIntensity: 1.3 });
            add(kb, cg, caseMat, 0, 0, 0, true);
            add(kb, new THREE.BoxGeometry(2 * wx, 0.004, 2 * wz), std({ color: 0x08090b, roughness: 0.85, metalness: 0.2 }), wcx, PLATE_Y - 0.002, 0); // the switch plate the gaps show
            add(kb, rb(CASE_W - 0.012, 0.0016, 0.0016, 0.0006), redMat(3), 0, 0.0062, CASE_D / 2 + 0.0002); // thin red underglow line along the front
            // rotary knob, top right
            const kp = [[0, 0], [0.0088, 0], [0.0088, 0.0096], [0.0081, 0.0108], [0.0068, 0.0112], [0.0, 0.0106]].map((p) => new THREE.Vector2(p[0], p[1]));
            const kg = new THREE.LatheGeometry(kp, 36);
            kg.translate(0, CASE_H, 0);
            const knob = add(kb, kg, mat.metal, 0.19, 0, -2 * U, true);
            knob.rotation.y = 0.5;
            add(knob, rb(0.0012, 0.0006, 0.0052, 0.0003), redMat(3), 0, CASE_H + 0.0111, -0.0036);
        }
        // keycaps: one InstancedMesh per shape (1u, 1.5u, 2.25u, 6.25u); a sculpted body (flared sides, rounded rim, shallow dish); the legends sit in one atlas
        const dishN = ctx.tier >= 2 ? [0.7, 0.4] : [0.5], cs = ctx.tier >= 2 ? 4 : 3; // r15: 220 triangles a cap at tier 2 (was 312)
        function capGeo(wu) {
            const W = wu * U - GAP, D = U - GAP, rr = 0.0028, pos = [], uv = [], idx = [];
            const ringPts = (hw, hd, r) => {
                const pts = [];
                r = Math.min(r, hw - 1e-5, hd - 1e-5);
                [[hw - r, -hd + r, -Math.PI / 2], [hw - r, hd - r, 0], [-hw + r, hd - r, Math.PI / 2], [-hw + r, -hd + r, Math.PI]].forEach(([cx, cz, a0]) => { for (let i = 0; i <= cs; i++) {
                    const a = a0 + (i / cs) * (Math.PI / 2);
                    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
                } });
                return pts;
            };
            const rings = [
                { hw: W / 2, hd: D / 2, r: rr, y: 0, top: false }, { hw: W / 2 - 0.0005, hd: D / 2 - 0.0005, r: rr, y: CAP_H * 0.5, top: false },
                { hw: W / 2 - 0.0026, hd: D / 2 - 0.0026, r: rr * 0.8, y: CAP_H - 0.0009, top: true }, { hw: W / 2 - 0.0033, hd: D / 2 - 0.0033, r: rr * 0.7, y: CAP_H, top: true },
            ];
            const hw0 = W / 2 - 0.0033, hd0 = D / 2 - 0.0033, dish = 0.0009;
            for (const f of dishN)
                rings.push({ hw: hw0 * f, hd: hd0 * f, r: rr * 0.7 * f, y: CAP_H - dish * (1 - f * f), top: true });
            for (const R of rings)
                for (const [x, z] of ringPts(R.hw, R.hd, R.r)) {
                    pos.push(x, R.y, z);
                    uv.push(R.top ? x / W + 0.5 : 0.001, R.top ? 0.5 - z / D : 0.001);
                }
            const n = 4 * (cs + 1);
            for (let k = 0; k < rings.length - 1; k++)
                for (let i = 0; i < n; i++) {
                    const a = k * n + i, b = k * n + ((i + 1) % n), c = (k + 1) * n + i, d = (k + 1) * n + ((i + 1) % n);
                    idx.push(a, b, c, b, d, c);
                }
            const ctr = pos.length / 3;
            pos.push(0, CAP_H - dish, 0);
            uv.push(0.5, 0.5);
            const last = (rings.length - 1) * n;
            for (let i = 0; i < n; i++)
                idx.push(last + i, last + ((i + 1) % n), ctr);
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
            g.setIndex(idx);
            // triangles wind outward in this construction when viewed from outside; flip if the first face points inward
            g.computeVertexNormals();
            if (g.attributes.normal.getY(ctr) < 0) {
                g.setIndex(idx.reverse());
                g.computeVertexNormals();
            }
            return g;
        }
        const SHAPES = [1, 1.5, 2.25, 6.25], shapeOf = (w) => (w <= 1 ? 0 : w <= 1.75 ? 1 : w <= 2.25 ? 2 : 3);
        const nKeys = LAYOUT.reduce((a, r) => a + r.filter((k) => k[2] >= 0).length, 0);
        const counts = [0, 0, 0, 0];
        LAYOUT.forEach((r) => r.forEach((k) => { if (k[2] >= 0)
            counts[shapeOf(k[1])]++; }));
        // legend atlas: laid out like the board (128 px per unit), white glyphs on transparent, baked once; the shader tints per key style
        const placed = [];
        LAYOUT.forEach((r, ri) => { let x = 0; for (const k of r) {
            if (k[2] >= 0)
                placed.push({ r: ri, x, w: k[1], k });
            x += k[1];
        } });
        const atlas = ctex(2048, 640, (g) => {
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillStyle = "#fff";
            for (const p of placed) {
                const cx = (p.x + p.w / 2) * 128, cy = (p.r + 0.5) * 128, lab = p.k[0];
                if (lab === "up" || lab === "down" || lab === "left" || lab === "right") {
                    const d = lab === "up" ? [0, -1] : lab === "down" ? [0, 1] : lab === "left" ? [-1, 0] : [1, 0];
                    g.beginPath();
                    g.moveTo(cx + d[0] * 24, cy + d[1] * 24);
                    g.lineTo(cx - d[1] * 22 - d[0] * 18, cy + d[0] * 22 - d[1] * 18);
                    g.lineTo(cx + d[1] * 22 - d[0] * 18, cy - d[0] * 22 - d[1] * 18);
                    g.closePath();
                    g.fill();
                    continue;
                }
                if (!lab)
                    continue;
                g.font = (lab.length > 1 ? "600 34px" : "600 54px") + ' Inter, "Helvetica Neue", Arial, system-ui, sans-serif';
                g.fillText(lab, cx, cy + 3);
            }
        }, [1, 1]);
        atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
        atlas.anisotropy = 8;
        atlas.colorSpace = THREE.NoColorSpace;
        const capMat = std({ color: 0xffffff, roughness: 0.6, metalness: 0.04 });
        capMat.onBeforeCompile = (sh) => {
            sh.uniforms.uLeg = { value: atlas };
            sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCell; attribute float aSt; varying vec2 vLu; varying float vSt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLu = aCell.xy + uv * aCell.zw; vSt = aSt;");
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uLeg; varying vec2 vLu; varying float vSt;")
                .replace("#include <color_fragment>", "#include <color_fragment>\n float la = texture2D(uLeg, vLu).a; diffuseColor.rgb = mix(diffuseColor.rgb, vSt < 0.5 ? vec3(0.72, 0.76, 0.78) : vSt < 1.5 ? vec3(0.012, 0.013, 0.016) : vec3(0.9), la);");
        };
        const caps = SHAPES.map((wu, i) => { const m = new THREE.InstancedMesh(capGeo(wu), capMat, counts[i]); m.castShadow = true; m.receiveShadow = true; m.userData.nr = true; kb.add(m); return m; });
        const cell = counts.map((c) => new Float32Array(c * 4)), stA = counts.map((c) => new Float32Array(c));
        const TILT = [0.17, 0.09, 0.02, -0.05, -0.1], RH = [1.16, 1.07, 1.0, 0.96, 0.99]; // stepped profile: rows lean toward the typist and drop in height
        const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), ax = new V3(1, 0, 0), ksc = new V3(), pp = new V3(), c = new THREE.Color();
        const fill = [0, 0, 0, 0], K_mesh = [], K_idx = [], K_xc = [], K_base = [], K_kind = [];
        placed.forEach((p) => {
            const si = shapeOf(p.w), i = fill[si]++, m = caps[si];
            q4.setFromAxisAngle(ax, TILT[p.r]);
            ksc.set((p.w * U - GAP) / (SHAPES[si] * U - GAP), RH[p.r], 1);
            pp.set((p.x + p.w / 2 - 8) * U + KX, CAP_Y, (p.r - (rows - 1) / 2) * U);
            m4.compose(pp, q4, ksc);
            m.setMatrixAt(i, m4);
            m.setColorAt(i, c.set(p.k[2] === 2 ? 0xe5232c : p.k[2] === 1 ? 0x7e858c : 0x24272d));
            cell[si].set([p.x / 16, 1 - (p.r + 1) / rows, p.w / 16, 1 / rows], i * 4);
            stA[si][i] = p.k[2];
            K_mesh.push(m);
            K_idx.push(i);
            K_xc.push(p.x);
            K_base.push(m4.clone());
            K_kind.push(p.k[0] === "enter" ? 2 : p.k[0] === "" && p.w > 6 ? 1 : p.k[0].length === 1 && p.k[2] === 0 ? 0 : 3);
        });
        caps.forEach((m, i) => { m.geometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell[i], 4)); m.geometry.setAttribute("aSt", new THREE.InstancedBufferAttribute(stA[i], 1)); });
        live.keys = { mesh: K_mesh, idx: K_idx, n: nKeys, xc: Float32Array.from(K_xc), dip: new Float32Array(nKeys), base: K_base, byKind: [0, 1, 2, 3].map((k) => K_kind.flatMap((v, i) => (v === k ? [i] : []))) };
        live.hot.push({ name: "keys", obj: kb });
        {
            const pts = [];
            for (let i = 0; i <= 160; i++) {
                const u = i / 160, a = u * Math.PI * 2 * 9;
                pts.push(new V3(0.07 + Math.cos(a) * 0.006 * 1, 0.016 + Math.sin(a) * 0.006, -0.07 - u * 0.12));
            }
            add(kb, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.0014, 5), mat.rubber);
        } // coiled cable
        blob(-0.3, 0.1, 0.5, 0.2, 0.07);
        // ---------- mouse: an ergonomic right-hand shell (asymmetric, seam between buttons and palm), rubber wheel with a red ring, two side buttons, a red glow line at the base ----------
        const mg = new THREE.Group();
        mg.position.set(0.02, 0.0042, 0.13);
        mg.rotation.y = 0.15;
        scene.add(mg);
        {
            const L = 0.112, WH = 0.033, HM = 0.03, LIFT = 0.0034, SEAM_S = 0.36;
            const widthAt = (s) => WH * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(s, 1.4))));
            const hf = (s, phi) => {
                const w = widthAt(s), cs2 = Math.cos(phi), sn = Math.sin(phi), bump = Math.exp(-Math.pow((s - 0.62) / 0.34, 2));
                let y = HM * (0.38 + 0.62 * bump) * Math.pow(w / WH, 0.4) * Math.pow(Math.max(sn, 0), 0.55);
                y *= 1 + 0.11 * cs2; // right side higher, left slopes toward the thumb
                y *= 1 - 0.16 * Math.exp(-Math.pow((s - 0.5) / 0.16, 2)) * Math.max(0, -cs2); // thumb scoop
                const x = cs2 * w * (cs2 < 0 ? 1 + 0.07 * Math.exp(-Math.pow((s - 0.45) / 0.2, 2)) : 1) + 0.002 * (s - 0.5);
                return [x, y + LIFT, -L / 2 + s * L];
            };
            const NS = 64, NP = 56, pos = [], uv = [], idx = [];
            for (let i = 0; i <= NS; i++) {
                const s = 0.5 - 0.5 * Math.cos((i / NS) * Math.PI);
                for (let j = 0; j <= NP; j++) {
                    const p = hf(s, (j / NP) * Math.PI);
                    pos.push(p[0], p[1], p[2]);
                    uv.push(p[0] / (2 * WH) + 0.5, 1 - s);
                }
            }
            for (let i = 0; i < NS; i++)
                for (let j = 0; j < NP; j++) {
                    const a = i * (NP + 1) + j, b = a + 1, c2 = a + NP + 1, d = c2 + 1;
                    idx.push(a, c2, b, b, c2, d);
                }
            const sg = new THREE.BufferGeometry();
            sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
            sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
            sg.setIndex(idx);
            sg.computeVertexNormals();
            if (sg.attributes.normal.getY(Math.floor(NS * 0.6) * (NP + 1) + NP / 2) < 0) {
                sg.setIndex(idx.slice().reverse());
                sg.computeVertexNormals();
            }
            // matte top with a narrow gloss band along the palm, a seam between the buttons and the palm and down the middle (colour, bump, roughness; baked once)
            const sx = (u) => u * 256, sy = (s) => s * 512, sm = SEAM_S;
            const col = ctex(256, 512, (g) => { g.fillStyle = "#3b4048"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#07080a"; g.fillRect(0, sy(sm) - 2, 256, 4); g.fillRect(sx(0.5) - 2, 0, 4, sy(sm)); }, [1, 1], true);
            const bmp = ctex(256, 512, (g) => { g.fillStyle = "#b0b0b0"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#000"; g.fillRect(0, sy(sm) - 3, 256, 6); g.fillRect(sx(0.5) - 3, 0, 6, sy(sm)); }, [1, 1]);
            const rgh = ctex(256, 512, (g) => { g.fillStyle = "#d0d0d0"; g.fillRect(0, 0, 256, 512); const gr = g.createLinearGradient(sx(0.5), 0, sx(0.64), 0); gr.addColorStop(0, "rgba(40,40,40,0)"); gr.addColorStop(0.3, "rgba(40,40,40,1)"); gr.addColorStop(0.7, "rgba(40,40,40,1)"); gr.addColorStop(1, "rgba(40,40,40,0)"); g.fillStyle = gr; g.fillRect(sx(0.5), sy(sm + 0.05), sx(0.14), sy(0.5)); }, [1, 1]);
            for (const t of [col, bmp, rgh])
                t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
            const shell = new THREE.Mesh(sg, std({ color: 0xffffff, map: col, roughnessMap: rgh, roughness: 1, metalness: 0.05, bumpMap: bmp, bumpScale: 1.4 }));
            shell.castShadow = true;
            shell.receiveShadow = true;
            mg.add(shell);
            // footprint outline for the base plate and the glow line
            const out = [[0, -L / 2]];
            for (let i = 1; i < 24; i++) {
                const s = i / 24, w = widthAt(s);
                out.push([w + 0.002 * (s - 0.5), -L / 2 + s * L]);
            }
            out.push([0, L / 2]);
            for (let i = 23; i >= 1; i--) {
                const s = i / 24, w = widthAt(s) * (1 + 0.07 * Math.exp(-Math.pow((s - 0.45) / 0.2, 2)));
                out.push([-w + 0.002 * (s - 0.5), -L / 2 + s * L]);
            }
            const shp = new THREE.Shape(out.map((p) => new THREE.Vector2(p[0] * 0.96, -p[1] * 0.97))); // z is flipped by the rotateX below
            add(mg, new THREE.ExtrudeGeometry(shp, { depth: 0.0022, bevelEnabled: false }).rotateX(-Math.PI / 2), mat.rubber, 0, 0, 0);
            live.mouseInd = std({ color: 0x2a0204, emissive: RED, emissiveIntensity: 3, roughness: 0.4 });
            const gl = new THREE.CatmullRomCurve3(out.map((p) => new V3(p[0] * 0.985, 0.0028, p[1] * 0.985)), true, "centripetal");
            add(mg, new THREE.TubeGeometry(gl, 140, 0.0009, 5, true), live.mouseInd).castShadow = false;
            // scroll wheel in a slot between the buttons
            const ws = 0.27, wp = hf(ws, Math.PI / 2), wy = wp[1] + 0.0013 - 0.0062;
            const slot = add(mg, rb(0.0095, 0.0016, 0.016, 0.0004), std({ color: 0x050506, roughness: 0.6 }), wp[0], wp[1] + 0.0002, wp[2]);
            slot.rotation.x = -0.12;
            add(mg, new THREE.CylinderGeometry(0.0062, 0.0062, 0.0052, 22).rotateZ(Math.PI / 2), mat.rubber, wp[0], wy, wp[2]);
            add(mg, new THREE.TorusGeometry(0.0063, 0.00045, 6, 28).rotateY(Math.PI / 2), live.mouseInd, wp[0], wy, wp[2]).castShadow = false;
            // two thumb buttons on the left flank
            const sbMat = std({ color: 0x2f333a, roughness: 0.5, metalness: 0.05 });
            for (const [s, len] of [[0.34, 0.012], [0.5, 0.014]]) {
                const phi = Math.PI - 0.55, a = hf(s, phi - 0.05), b = hf(s, phi + 0.05), p = hf(s, phi), tx = b[0] - a[0], ty = b[1] - a[1];
                let nx = ty, ny = -tx;
                if (nx > 0) {
                    nx = -nx;
                    ny = -ny;
                }
                const nl = Math.hypot(nx, ny);
                nx /= nl;
                ny /= nl;
                const bt = add(mg, rb(0.0035, 0.0045, len, 0.0012), sbMat, p[0] + nx * 0.0006, p[1] + ny * 0.0006, p[2], true);
                bt.rotation.z = Math.atan2(ny, nx);
            }
        }
        blob(0.02, 0.13, 0.12, 0.15, 0.15);
        // mug
        const prof = [[0, 0], [0.034, 0], [0.039, 0.006], [0.041, 0.085], [0.0385, 0.09], [0.0345, 0.086], [0.0345, 0.01], [0, 0.01]].map((p) => new THREE.Vector2(p[0], p[1]));
        const mug = add(scene, new THREE.LatheGeometry(prof, 40), mat.ceramic, 0.4, 0, 0.2, true);
        mug.material.side = THREE.DoubleSide;
        mug.userData.keep = true;
        add(mug, new THREE.CircleGeometry(0.0345, 32).rotateX(-Math.PI / 2), std({ color: 0x0c0d10, roughness: 0.2 }), 0, 0.074, 0);
        add(mug, new THREE.TorusGeometry(0.024, 0.0055, 10, 24, Math.PI).rotateZ(-Math.PI / 2), mat.ceramic, 0.04, 0.048, 0, true);
        blob(0.4, 0.2, 0.15, 0.15);
        live.hot.push({ name: "mug", obj: mug });
        {
            const th = -0.72;
            const dc = new THREE.Mesh(new THREE.CylinderGeometry(0.0412, 0.0412, 0.05, 28, 1, true, th - 0.8, 1.6), std({ roughness: 0.55, metalness: 0, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, map: ctex(512, 320, (g, w, h) => {
                    g.fillStyle = "#111217";
                    g.fillRect(0, 0, w, h);
                    g.fillStyle = "#dfe5e8";
                    g.textAlign = "center";
                    g.font = '700 84px ui-monospace, "SF Mono", Menlo, monospace';
                    g.fillText(">_", w / 2, 120);
                    g.font = '700 44px "Bricolage Grotesque", system-ui, sans-serif';
                    g.fillText("built from scratch.", w / 2, 210);
                    g.fillStyle = "#e5232c";
                    g.fillRect(w / 2 - 170, 232, 340, 5);
                }, [1, 1], true) }));
            dc.position.y = 0.047;
            mug.add(dc);
        }
        // headphones: over-ear studio style on a weighted metal stand
        const hp = new THREE.Group();
        hp.position.set(-0.79, 0, -0.41);
        hp.rotation.y = 0.55;
        scene.add(hp);
        live.hot.push({ name: "hp", obj: hp });
        const leather = std({ color: 0x1b1c21, roughness: 0.5, metalness: 0.05, bumpMap: ctex(128, 128, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) {
                g.strokeStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},0.25)`;
                g.lineWidth = 1 + Math.random() * 2;
                g.beginPath();
                const x = Math.random() * w, y = Math.random() * h;
                g.moveTo(x, y);
                g.quadraticCurveTo(x + 20, y + 10, x + 40, y + Math.random() * 20);
                g.stroke();
            } }, [3, 3]), bumpScale: 1.2 });
        add(hp, new THREE.CylinderGeometry(0.056, 0.06, 0.014, 40), mat.frame, 0, 0.007, 0, true);
        add(hp, new THREE.CylinderGeometry(0.0045, 0.0045, 0.275, 16), mat.metal, 0, 0.1445, 0, true);
        add(hp, rb(0.06, 0.008, 0.018, 0.003), mat.metal, 0, 0.283, 0, true);
        const hs = new THREE.Group();
        hs.rotation.set(-0.05, 0, 0.06);
        hp.add(hs);
        live.hpSet = hs;
        hs.userData.dyn = true;
        add(hs, new THREE.TorusGeometry(0.0875, 0.003, 8, 48, Math.PI), mat.metal, 0, 0.19, 0, true);
        add(hs, new THREE.TorusGeometry(0.0785, 0.009, 10, 40, 1.6).rotateZ(Math.PI / 2 - 0.8), leather, 0, 0.19, 0, true);
        {
            const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0872, 0.0013, 6, 80, 1.6).rotateZ(Math.PI / 2 - 0.8), new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.7, alphaTest: 0.5, alphaMap: ctex(8, 16, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 8, 16); g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 8); }, [1, 40]) }));
            seam.position.set(0, 0.19, 0);
            hs.add(seam);
        }
        const perf = ctex(32, 32, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#000"; for (const [x, y] of [[8, 8], [24, 24]]) {
            g.beginPath();
            g.arc(x, y, 4.5, 0, 6.29);
            g.fill();
        } }, [10, 10]);
        for (const sg of [-1, 1]) {
            add(hs, rb(0.012, 0.008, 0.095, 0.002), mat.metal, sg * 0.094, 0.192, 0);
            for (const sz of [-1, 1]) {
                add(hs, rb(0.006, 0.056, 0.004, 0.0015), mat.metal, sg * 0.1, 0.165, sz * 0.0455);
                add(hs, new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 12).rotateX(Math.PI / 2), mat.metal, sg * 0.1, 0.14, sz * 0.0475);
            }
            const cup = new THREE.Group();
            cup.position.set(sg * 0.1, 0.14, 0);
            cup.scale.set(1, 1.08, 0.92);
            hs.add(cup);
            add(cup, new THREE.CylinderGeometry(0.042, 0.04, 0.03, 36).rotateZ(Math.PI / 2), mat.plasticDark, 0, 0, 0, true);
            add(cup, new THREE.CircleGeometry(0.036, 40).rotateY(sg * Math.PI / 2), std({ color: 0x15171b, metalness: 0.8, roughness: 0.4, alphaMap: perf, alphaTest: 0.5, side: THREE.DoubleSide }), sg * 0.0158, 0, 0);
            add(cup, new THREE.TorusGeometry(0.0385, 0.0008, 6, 48).rotateY(Math.PI / 2), redMat(3), sg * 0.0162, 0, 0);
            const cu = add(cup, new THREE.TorusGeometry(0.034, 0.0125, 14, 36).rotateY(Math.PI / 2), leather, -sg * 0.0215, 0, 0, true);
            cu.scale.set(1, 1.1, 0.95);
            add(cup, new THREE.CircleGeometry(0.031, 32).rotateY(-sg * Math.PI / 2), std({ color: 0x08080a, roughness: 0.9 }), -sg * 0.0265, 0, 0);
        }
        add(hs, new THREE.CylinderGeometry(0.0042, 0.0045, 0.014, 10), mat.rubber, -0.1, 0.087, 0); // strain relief
        add(hs, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(-0.1, 0.082, 0), new V3(-0.108, 0.04, 0.02), new V3(-0.09, 0.012, 0.07), new V3(-0.04, 0.007, 0.12)]), 30, 0.0025, 6), mat.rubber);
        blob(-0.74, -0.44, 0.2, 0.2);
        // smartphone (71 x 147 x 8 mm, shown at 1.15x) on a weighted aluminium stand with a hinged arm, tilted back about 20 degrees
        const pd = new THREE.Group();
        pd.position.set(0.25, 0, 0.0);
        pd.rotation.y = 0.4;
        scene.add(pd);
        live.hot.push({ name: "display", obj: pd });
        const body = new THREE.Group();
        body.scale.setScalar(1.15);
        pd.add(body);
        const squircle = (w, h, r) => {
            const s2 = new THREE.Shape(), x = w / 2, y = h / 2, k = 0.2 * r;
            s2.moveTo(-x + r, -y);
            s2.lineTo(x - r, -y);
            s2.bezierCurveTo(x - k, -y, x, -y + k, x, -y + r);
            s2.lineTo(x, y - r);
            s2.bezierCurveTo(x, y - k, x - k, y, x - r, y);
            s2.lineTo(-x + r, y);
            s2.bezierCurveTo(-x + k, y, -x, y - k, -x, y - r);
            s2.lineTo(-x, -y + r);
            s2.bezierCurveTo(-x, -y + k, -x + k, -y, -x + r, -y);
            return s2;
        };
        const flat = (w, h, r) => { const g = new THREE.ShapeGeometry(squircle(w, h, r), 10), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++)
            uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
        const tp = new THREE.Group();
        tp.position.set(0, 0.0225, 0.036);
        tp.rotation.x = -0.35;
        body.add(tp);
        const ph = new THREE.Group();
        ph.position.set(0, 0.0735, 0.0042);
        tp.add(ph);
        const polished = std({ color: 0xb9c0c6, roughness: 0.16, metalness: 1 });
        add(ph, new THREE.ExtrudeGeometry(squircle(0.071, 0.147, 0.0105), { depth: 0.0068, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -0.0034), polished, 0, 0, 0, true);
        add(ph, flat(0.0694, 0.1454, 0.0098), std({ color: 0x050607, roughness: 0.08, metalness: 0, envMapIntensity: 1.6 }), 0, 0, 0.00415);
        live.phoneMat = std({ color: 0x000000, emissive: 0xffffff, roughness: 0.1, metalness: 0, envMapIntensity: 2.4, emissiveIntensity: 0.9 });
        const scr = add(ph, flat(0.068, 0.144, 0.0092), live.phoneMat, 0, 0, 0.00425);
        scr.receiveShadow = false;
        add(ph, new THREE.CircleGeometry(0.0021, 16), std({ color: 0x000000, roughness: 0.2 }), 0, 0.0675, 0.0043);
        add(ph, new THREE.RingGeometry(0.0021, 0.0027, 16), std({ color: 0x222428, roughness: 0.3, metalness: 0.8 }), 0, 0.0675, 0.00432);
        const back = flat(0.0694, 0.1454, 0.0098).rotateY(Math.PI);
        back.translate(0, 0, -0.00415);
        add(ph, back, std({ color: 0x1c1f24, roughness: 0.55, metalness: 0.1 }));
        add(ph, rb(0.027, 0.027, 0.002, 0.006), std({ color: 0x14161a, roughness: 0.3, metalness: 0.6 }), 0.0185, 0.052, -0.0052);
        for (const [lx, ly] of [[0.0185, 0.0585], [0.0185, 0.0455]]) {
            add(ph, new THREE.CylinderGeometry(0.0055, 0.0055, 0.0016, 16).rotateX(Math.PI / 2), mat.metal, lx, ly, -0.0064);
            add(ph, new THREE.CylinderGeometry(0.0038, 0.0038, 0.0018, 16).rotateX(Math.PI / 2), std({ color: 0x020203, roughness: 0.05, metalness: 0.2 }), lx, ly, -0.0066);
        }
        add(ph, rb(0.0012, 0.012, 0.0024, 0.0005), polished, 0.0358, 0.025, 0); // side buttons
        add(ph, rb(0.0012, 0.008, 0.0024, 0.0005), polished, -0.0358, 0.03, 0);
        add(ph, rb(0.0012, 0.008, 0.0024, 0.0005), polished, -0.0358, 0.016, 0);
        const antenna = std({ color: 0x0b0c0f, roughness: 0.5 });
        for (const sx of [-1, 1])
            for (const yy of [0.048, -0.048])
                add(ph, new THREE.BoxGeometry(0.0006, 0.0014, 0.0069), antenna, sx * 0.0355, yy, 0);
        for (const sy of [-1, 1])
            for (const xx of [-0.021, 0.021])
                add(ph, new THREE.BoxGeometry(0.0014, 0.0006, 0.0069), antenna, xx, sy * 0.0733, 0);
        // stand: weighted base, ledge with a rubber pad, angled arm on a hinge with a rubber contact pad
        add(body, rb(0.1, 0.014, 0.09, 0.006), mat.metal, 0, 0.007, 0, true);
        add(body, rb(0.058, 0.007, 0.012, 0.002), mat.metal, 0, 0.0175, 0.036, true);
        add(body, rb(0.05, 0.0012, 0.007, 0.0004), mat.rubber, 0, 0.0211, 0.0375);
        for (const [fx, fz] of [[-0.04, -0.034], [0.04, -0.034], [-0.04, 0.034], [0.04, 0.034]])
            add(body, new THREE.CylinderGeometry(0.006, 0.006, 0.0012, 12), mat.rubber, fx, 0.0004, fz);
        add(body, new THREE.CylinderGeometry(0.0055, 0.0055, 0.022, 14).rotateZ(Math.PI / 2), mat.metal, 0, 0.0155, -0.045);
        const arm = new THREE.Group();
        arm.position.set(0, 0.0155, -0.045);
        arm.rotation.x = 0.62;
        body.add(arm);
        add(arm, rb(0.014, 0.0959, 0.006, 0.002), mat.metal, 0, 0.048, 0, true);
        add(arm, rb(0.03, 0.01, 0.0025, 0.001), mat.rubber, 0, 0.09, 0.0042);
        {
            const gt = ctex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, [1, 1], true);
            const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshBasicMaterial({ map: gt, color: 0xb8c2c8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
            glow.rotation.x = -Math.PI / 2;
            glow.position.set(0, 0.0012, 0.1);
            glow.renderOrder = 2;
            pd.add(glow);
            nr(glow);
        }
        {
            const pts = [[0.2334, 0.008, -0.039], [0.22, 0.006, -0.09], [0.19, 0.006, -0.14], [0.15, 0.006, -0.17], [0.13, 0.006, -0.22], [0.16, 0.006, -0.28], [0.2, 0.006, -0.33], [0.21, 0.006, -0.42], [0.2, 0.006, -0.49], [0.2, -0.25, -0.505]];
            add(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2]))), 60, 0.0025, 6), mat.rubber);
        }
        const sc = document.createElement("canvas");
        sc.width = 400;
        sc.height = 848;
        const statTex = new THREE.CanvasTexture(sc);
        statTex.colorSpace = THREE.SRGBColorSpace;
        statTex.anisotropy = 4;
        live.phoneMat.emissiveMap = statTex;
        const gridC = document.createElement("canvas");
        gridC.width = 400;
        gridC.height = 848; // screen-door: faint pixel grid, drawn once
        {
            const g = gridC.getContext("2d");
            g.fillStyle = "rgba(0,0,0,0.16)";
            for (let x = 0; x < 400; x += 3)
                g.fillRect(x, 0, 1, 848);
            for (let y = 0; y < 848; y += 3)
                g.fillRect(0, y, 400, 1);
            const vg = g.createRadialGradient(200, 424, 180, 200, 424, 520);
            vg.addColorStop(0, "rgba(0,0,0,0)");
            vg.addColorStop(1, "rgba(0,0,0,0.35)");
            g.fillStyle = vg;
            g.fillRect(0, 0, 400, 848);
        }
        const NUMS = [6, 4, 12], LABELS = ["YEARS", "PRODUCTS OWNED", "BACKEND MODULES"];
        const drawDisplay = (tt, pT) => {
            const g = sc.getContext("2d");
            g.fillStyle = "#08090c";
            g.fillRect(0, 0, 400, 848);
            if (pT < 2.0) {
                statTex.needsUpdate = true;
                return;
            }
            const card = Math.floor(tt / 4) % 3, e = tt % 4, enter = clamp01(e / 0.9), slide = (1 - clamp01(e / 0.35)) * 50;
            g.textBaseline = "alphabetic";
            g.textAlign = "left";
            g.fillStyle = "#dfe5e8";
            g.font = '600 40px ui-monospace, Menlo, monospace';
            const d = new Date(), hh = String(d.getHours()).padStart(2, "0"), mi = String(d.getMinutes()).padStart(2, "0");
            g.fillText(`${hh}:${mi}`, 36, 92);
            for (let i = 0; i < 3; i++) {
                g.fillStyle = i === card ? "#e5232c" : "rgba(223,229,232,0.3)";
                g.beginPath();
                g.arc(300 + i * 26, 78, 6, 0, 6.29);
                g.fill();
            }
            g.fillStyle = "#e5232c";
            g.fillRect(36, 116, 328, 2);
            g.save();
            g.beginPath();
            g.roundRect(28, 146, 344, 560, 30);
            g.fillStyle = "#12151a";
            g.fill();
            g.clip();
            g.translate(0, slide);
            const val = Math.round(NUMS[card] * (1 - Math.pow(1 - enter, 3)));
            g.fillStyle = "#dfe5e8";
            g.font = `700 ${card === 2 ? 270 : 340}px "Bricolage Grotesque", system-ui, sans-serif`;
            g.fillText(String(val), 52, 470);
            g.fillStyle = "rgba(223,229,232,0.7)";
            g.font = '600 30px "Geist", system-ui, sans-serif';
            g.fillText(LABELS[card], 58, 528);
            const gy = 566, w = enter;
            if (card === 0)
                for (let i = 0; i < 6; i++) {
                    const h = 22 + i * 12, f = clamp01(w * 7 - i);
                    g.fillStyle = i === Math.floor(e * 3) % 6 ? "#e5232c" : "rgba(223,229,232,0.35)";
                    g.beginPath();
                    g.roundRect(58 + i * 50, gy + 110 - h * f, 36, h * f, 6);
                    g.fill();
                }
            if (card === 1)
                for (let i = 0; i < 4; i++) {
                    const on = Math.floor(e * 2.2) % 5 > i;
                    g.fillStyle = on ? (i === Math.floor(e * 2.2) % 5 - 1 ? "#e5232c" : "#dfe5e8") : "rgba(223,229,232,0.18)";
                    g.beginPath();
                    g.roundRect(58 + i * 76, gy + 20, 62, 62, 12);
                    g.fill();
                }
            if (card === 2)
                for (let i = 0; i < 12; i++) {
                    const on = Math.floor(e * 6) % 13 > i, cx = 58 + (i % 4) * 76, cy = gy + Math.floor(i / 4) * 36;
                    g.fillStyle = on ? (i === Math.floor(e * 6) % 13 - 1 ? "#e5232c" : "#dfe5e8") : "rgba(223,229,232,0.18)";
                    g.beginPath();
                    g.roundRect(cx, cy, 62, 26, 7);
                    g.fill();
                }
            g.restore();
            const amp = live.waveAmp ?? 0;
            g.fillStyle = "rgba(223,229,232,0.5)";
            for (let i = 0; i < 40; i++) {
                const hgt = 4 + (3 + 30 * amp) * (0.5 + 0.5 * Math.sin(tt * 6 + i * 0.9)) * (0.4 + 0.6 * Math.sin(i * 1.7 + 1));
                g.fillRect(36 + i * 8.4, 776 - hgt / 2, 5, hgt);
            }
            g.drawImage(gridC, 0, 0);
            statTex.needsUpdate = true;
        };
        live.drawDisplay = drawDisplay;
        drawDisplay(0, o.instant ? 99 : 0);
        live.dispTick = -1;
        blob(0.25, 0.0, 0.2, 0.17, 0.4);
    }
    // white pot with a snake plant: the one natural exception to the three colours, kept dark and muted
    {
        const plant = new THREE.Group();
        plant.position.set(0.37, 0, -0.4);
        plant.scale.setScalar(0.9);
        plant.userData.nr = true;
        scene.add(plant);
        const white = new THREE.MeshPhysicalMaterial({ color: 0xc9cdcd, roughness: 0.34, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.18 }); // glazed ceramic (same program as the mug)
        plant.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.047, 0.007], [0.049, 0.0095], [0.0475, 0.0105], [0.045, 0.01], [0.034, 0.004], [0, 0.004]].map((p) => new THREE.Vector2(p[0], p[1])), 36), white));
        const pot = new THREE.Group();
        pot.position.y = 0.004;
        plant.add(pot);
        add(pot, new THREE.LatheGeometry([[0, 0], [0.027, 0], [0.0295, 0.004], [0.0385, 0.066], [0.0405, 0.0695], [0.0425, 0.0715], [0.041, 0.0735], [0.039, 0.0725], [0.0375, 0.0665], [0.0, 0.0665]].map((p) => new THREE.Vector2(p[0], p[1])), 36), white, 0, 0, 0, true).material.side = THREE.DoubleSide;
        const soil = add(pot, new THREE.CircleGeometry(0.0378, 28).rotateX(-Math.PI / 2), std({ color: 0x17120f, roughness: 1, bumpMap: ctex(128, 128, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) {
                const v = Math.floor(Math.random() * 255);
                g.fillStyle = `rgb(${v},${v},${v})`;
                g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
            } }, [2, 2]), bumpScale: 2 }), 0, 0.0675, 0);
        soil.receiveShadow = true;
        {
            const gr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0013, 6, 4), std({ color: 0x2b241e, roughness: 0.9 }), 70), mm = new THREE.Matrix4(), R = rng(7);
            for (let i = 0; i < 70; i++) {
                const a = R() * 6.283, r = Math.sqrt(R()) * 0.036;
                mm.makeScale(1, 0.7, 1).setPosition(Math.cos(a) * r, 0.0678, Math.sin(a) * r);
                gr.setMatrixAt(i, mm);
            }
            pot.add(gr);
        }
        // snake plant: 13 leaves, each a closed blade (front and back surface, real thickness at the edge, a centre fold, a tapered tip); neutral grey banding from one 32x256 texture
        const R = rng(21), parts = [], N = 13;
        const bandTex = ctex(32, 256, (g, w, h) => {
            g.fillStyle = "#1f2226";
            g.fillRect(0, 0, w, h);
            for (let y = 0; y < h; y += 3) {
                const v = 0.5 + 0.5 * Math.sin(y * 0.21 + Math.sin(y * 0.05) * 2.2);
                g.fillStyle = `rgba(${105 + v * 40},${108 + v * 40},${110 + v * 40},${0.05 + 0.22 * v * v})`;
                g.fillRect(4, y, w - 8, 3);
            }
            g.fillStyle = "rgba(120,124,128,0.45)";
            g.fillRect(0, 0, 3, h);
            g.fillRect(w - 3, 0, 3, h);
            for (let i = 0; i < 160; i++) {
                g.fillStyle = `rgba(${100 + R() * 120},${100 + R() * 120},${100 + R() * 120},0.08)`;
                g.fillRect(R() * w, R() * h, 1 + R() * 2, 3 + R() * 14);
            }
        }, [1, 1], true);
        bandTex.wrapS = bandTex.wrapT = THREE.ClampToEdgeWrapping;
        for (let b = 0; b < N; b++) {
            const ang = (b / N) * 6.283 * 1.618 + R() * 0.5, tall = b % 4 === 0, H = 0.06 + R() * 0.11 + (tall ? 0.07 : 0), W = (0.014 + R() * 0.012) * (tall ? 0.9 : 1), lean = 0.04 + R() * 0.3, twist = (R() - 0.5) * 1.8, r0 = 0.003 + R() * 0.012;
            const S = 16, C = 4, M = 2 * (C + 1), pos = [], uv = [], idx = [];
            const dir = new V3(Math.cos(ang), 0, Math.sin(ang)), cen = (u) => new V3(dir.x * (r0 + lean * u * u * H * 0.7), u * H * (1 - 0.25 * lean), dir.z * (r0 + lean * u * u * H * 0.7));
            for (let i = 0; i <= S; i++) {
                const u = i / S, c0 = cen(u), T = cen(Math.min(1, u + 0.02)).sub(cen(Math.max(0, u - 0.02))).normalize();
                const side = new V3().crossVectors(T, new V3(0, 1, 0)).normalize().applyAxisAngle(T, twist * u);
                const nrm = new V3().crossVectors(side, T).normalize(), w = W * Math.pow(1 - Math.pow(u, 1.9), 0.7) * (0.55 + 0.45 * Math.min(1, u * 6)), th = 0.0007 * (1 - u * u);
                for (let m = 0; m < M; m++) { // front j = 0..C, then back j = C..0: a closed ring
                    const front = m <= C, j = front ? m : M - 1 - m, v = (j / C) * 2 - 1, crease = (1 - Math.abs(v)) * w * 0.16 + 0.003 * v * v * (1 - u);
                    const p = c0.clone().addScaledVector(side, v * w / 2).addScaledVector(nrm, crease + (front ? th : -th));
                    pos.push(p.x, p.y, p.z);
                    uv.push(0.5 + v * 0.5, u);
                }
            }
            for (let i = 0; i < S; i++)
                for (let m = 0; m < M; m++) {
                    const a2 = i * M + m, b2 = i * M + ((m + 1) % M), c = a2 + M, d = b2 + M;
                    idx.push(a2, c, b2, b2, c, d);
                }
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
            g.setIndex(idx);
            g.computeVertexNormals();
            parts.push(g);
        }
        live.swayU = { uSw: { value: 0 } };
        const leafMat = new THREE.MeshPhysicalMaterial({ map: bandTex, color: 0xffffff, roughness: 0.5, metalness: 0, sheen: 0.25, sheenColor: new THREE.Color(0x606060), sheenRoughness: 0.6 });
        leafMat.onBeforeCompile = (sh) => { sh.uniforms.uSw = live.swayU.uSw; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uSw;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat hh = clamp(position.y * 7.0, 0.0, 1.6); transformed.x += sin(uSw * 0.35 + position.z * 90.0) * 0.0018 * hh * hh; transformed.z += cos(uSw * 0.28 + position.x * 90.0) * 0.0014 * hh * hh;"); }; // under 1 degree, slow, a phase per leaf (from where its base sits)
        const leaves = new THREE.Mesh(mergeGeometries(parts), leafMat);
        leaves.position.y = 0.0675 + 0.004;
        leaves.castShadow = true;
        leaves.receiveShadow = true;
        leaves.userData.keep = true;
        plant.add(leaves);
        {
            const pg = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.0034, 0), std({ color: 0x4a4d52, roughness: 0.85 }), 6), pm = new THREE.Matrix4(); // a few pebbles on the soil
            for (let i = 0; i < 6; i++) {
                const a = R() * 6.283, r = 0.018 + R() * 0.017;
                pm.makeScale(1 + R() * 0.5, 0.6, 1 + R() * 0.4).setPosition(Math.cos(a) * r, 0.0685, Math.sin(a) * r);
                pg.setMatrixAt(i, pm);
            }
            pg.receiveShadow = true;
            pot.add(pg);
        }
        blob(0.37, -0.4, 0.13, 0.13);
    }
    function ctex(w, h, draw, rep = [1, 1], srgb = false) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        draw(c.getContext("2d", { willReadFrequently: true }), w, h);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rep[0], rep[1]);
        t.anisotropy = 4;
        if (srgb)
            t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }
    function cktTex(w, h, spec, pal, srgb, fx, fy) {
        return ctex(w, h, (g) => { const k = w / spec.w; g.setTransform(fx * k, 0, 0, fy * k, fx > 0 ? -spec.x0 * k : (spec.x0 + spec.w) * k, fy > 0 ? -spec.y0 * k : (spec.y0 + spec.h) * k); drawCkt(g, pal, spec); }, [1, 1], srgb);
    }
    // dim, out-of-focus code-editor layout, typed live: gutter, tab strip, indented bars, no words
    function newLine() { return { ind: Math.floor(Math.random() * 4), segs: [] }; }
    function edInit() { for (let i = 0; i < 14; i++) {
        const l = newLine();
        for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++)
            l.segs.push(30 + Math.random() * 110);
        ed.lines.push(l);
    } ed.lines.push(newLine()); }
    function edTick() {
        const l = ed.lines[ed.lines.length - 1];
        if (l.segs.length >= 2 + Math.floor(Math.random() * 3)) {
            ed.lines.push(newLine());
            if (ed.lines.length > 20)
                ed.lines.shift();
        }
        else
            l.segs.push(30 + Math.random() * 110);
    }
    function edRedraw() { if (!ed.ctx)
        return; drawDesktop(ed.ctx); if (live.codeK > 0.002)
        drawCode(ed.ctx, live.codeK); ed.tex.needsUpdate = true; }
    // real code on the screen while the PC close-up is open: original, generic TypeScript (set dressing), pre-tokenised once, typed and scrolled live
    const CODE = [
        'import { setTimeout as sleep } from "node:timers/promises";', '',
        '// a small retry queue: bounded workers, backoff between attempts',
        'type Job<T> = { id: number; run: () => Promise<T>; tries: number };', '',
        'class RetryQueue<T> {', '  private pending: Job<T>[] = [];', '  private active = 0;', '',
        '  constructor(private limit = 4, private maxTries = 3) {}', '',
        '  add(run: () => Promise<T>): number {', '    const id = this.pending.length + 1;', '    this.pending.push({ id, run, tries: 0 });', '    return id;', '  }', '',
        '  async drain(onDone: (id: number, value: T) => void): Promise<void> {',
        '    while (this.pending.length > 0 || this.active > 0) {',
        '      while (this.active < this.limit && this.pending.length > 0) {', '        const job = this.pending.shift()!;', '        this.active++;',
        '        void this.attempt(job, onDone).finally(() => this.active--);', '      }', '      await sleep(10);', '    }', '  }', '',
        '  private async attempt(job: Job<T>, onDone: (id: number, value: T) => void) {', '    try {', '      onDone(job.id, await job.run());', '    } catch (err) {',
        '      if (++job.tries >= this.maxTries) throw err;', '      await sleep(2 ** job.tries * 100);', '      this.pending.push(job);', '    }', '  }', '}',
    ];
    const CODE_FONT = '19px ui-monospace, "SF Mono", Menlo, monospace', CODE_COL = ["#b8c1c7", "#f1f5f6", "#e5232c", "#8d979e", "#6c757d"]; // text, keyword, red keyword, string, comment
    const CODE_TOK = CODE.map((ln) => {
        const out = [];
        for (const m of ln.matchAll(/\/\/.*|"[^"]*"|\w+|\s+|./g)) {
            const w = m[0];
            out.push({ t: w, c: w[0] === "/" && w[1] === "/" ? 4 : w[0] === '"' ? 3 : /^(async|await|return|throw)$/.test(w) ? 2 : /^(import|from|const|new|class|type|private|while|try|catch|if|void)$/.test(w) ? 1 : 0 });
        }
        return out;
    });
    const CODE_LEN = CODE.map((l) => l.length), CODE_TOTAL = CODE_LEN.reduce((a, b) => a + b + 1, 0);
    const CODE_LOG = ["job %  ok    attempt 1   38 ms", "job %  retry attempt 2  212 ms", "job %  ok    attempt 1   41 ms", "job %  ok    attempt 3  104 ms"];
    const codeLog = ["", "", ""];
    let codeCW = 0;
    function drawCode(g, k) {
        const ROWS = 19, LH = 26, X0 = 62, Y0 = 62, PX = 1000; // the editor on the left, an output pane on the right (the panel is 7:3)
        g.globalAlpha = k;
        g.fillStyle = "#111217";
        g.fillRect(0, 0, ED_W, ED_H);
        g.font = CODE_FONT;
        g.textBaseline = "alphabetic";
        if (!codeCW)
            codeCW = g.measureText("M").width;
        g.fillStyle = "#1a1c22";
        g.fillRect(0, 0, ED_W, 34);
        g.fillStyle = "#23262e";
        g.fillRect(14, 4, 130, 30);
        g.fillStyle = "#dfe5e8";
        g.fillText("queue.ts", 30, 25);
        g.fillStyle = "#e5232c";
        g.fillRect(14, 4, 130, 2);
        g.fillStyle = "#15171c";
        g.fillRect(PX, 34, ED_W - PX, ED_H - 34);
        g.fillStyle = "rgba(223,229,232,0.1)";
        g.fillRect(PX, 34, 1, ED_H - 34);
        // typed position: line index and chars into it
        let rest = Math.floor(S.typed), cur = 0;
        while (cur < CODE.length - 1 && rest > CODE_LEN[cur]) {
            rest -= CODE_LEN[cur] + 1;
            cur++;
        }
        const first = Math.max(0, cur - ROWS + 1);
        for (let i = first; i <= cur; i++) {
            const y = Y0 + (i - first) * LH;
            let x = X0, left = i === cur ? rest : 1e9;
            g.fillStyle = "#4a535a";
            g.fillText(String(i + 1), 24, y);
            for (const tk of CODE_TOK[i]) {
                if (left <= 0)
                    break;
                g.fillStyle = CODE_COL[tk.c];
                g.fillText(left >= tk.t.length ? tk.t : tk.t.slice(0, left), x, y);
                x += tk.t.length * codeCW;
                left -= tk.t.length;
            }
            if (i === cur && S.caretOn) {
                g.fillStyle = "#e5232c";
                g.fillRect(x + 1, y - 16, 2.5, 21);
            }
        }
        g.fillStyle = "#6c757d";
        g.font = '600 12px ui-monospace, "SF Mono", Menlo, monospace';
        g.fillText("OUTPUT", PX + 20, 62);
        g.font = '13px ui-monospace, "SF Mono", Menlo, monospace';
        g.fillStyle = "#8d979e";
        for (let i = 0; i < 3; i++)
            g.fillText(codeLog[i], PX + 20, 92 + i * 22);
        g.fillStyle = "rgba(223,229,232,0.12)";
        g.fillRect(0, 548, ED_W, 1);
        g.font = '12px ui-monospace, "SF Mono", Menlo, monospace';
        g.fillStyle = "#6c757d";
        g.fillText(`Ln ${cur + 1}, Col ${rest + 1}      TypeScript      UTF-8`, 24, 568);
        g.globalAlpha = 1;
        g.font = "10px sans-serif";
    }
    function codeTick(dt, t) {
        if (S.hold > 0) {
            S.hold -= dt;
            if (S.hold <= 0)
                S.typed = 0;
        }
        else {
            S.typed += dt * 85 * (0.6 + 0.8 * Math.abs(Math.sin(t * 1.7)));
            if (S.typed >= CODE_TOTAL) {
                S.typed = CODE_TOTAL;
                S.hold = 3;
            }
        }
        S.caretOn = Math.floor(t * 2) % 2 === 0;
        S.logT -= dt;
        if (S.logT <= 0) {
            S.logT = 0.7;
            S.jobs++;
            codeLog[0] = codeLog[1];
            codeLog[1] = codeLog[2];
            codeLog[2] = CODE_LOG[S.jobs & 3].replace("%", String(S.jobs).padStart(3, " "));
        }
    }
    // The desktop is drawn 3-7 times a second (typing, caret). Blurring ~100 rects one by one (a canvas filter each) stalled the GPU process 40-60 ms per redraw
    // and showed up as steady long frames at rest; now the blurred static part and the vignette are cached once and the typed lines get one blur pass.
    function drawDesktop(g) {
        const W = ED_W, H = ED_H, EX = 940; // explorer 0-200, editor 200-940, a second pane 940-W
        if (!deskBot) {
            deskBot = mkCv();
            deskTop = mkCv();
            deskLines = mkCv();
            const b = deskBot.getContext("2d");
            b.fillStyle = "#23282e";
            b.fillRect(0, 0, W, H);
            b.filter = "blur(2px)";
            b.fillStyle = "#1b1f24";
            b.fillRect(0, 0, W, 34);
            b.fillRect(0, 34, 200, H - 34);
            for (let i = 0; i < 4; i++) {
                b.fillStyle = i === 1 ? "#2d333a" : "#20252a";
                b.fillRect(210 + i * 120, 4, 110, 26);
            }
            for (let i = 0; i < 18; i++) {
                b.fillStyle = "#2c3238";
                b.fillRect(16, 60 + i * 26, 100 + (i % 3) * 20, 8);
            }
            b.fillStyle = "#1e2328";
            b.fillRect(220, 34, 44, H - 34);
            b.fillStyle = "#1e2328";
            b.fillRect(EX, 34, W - EX, H - 34);
            b.fillStyle = "#1b1f24";
            b.fillRect(EX, 34, 2, H - 34);
            for (let i = 0; i < 14; i++) {
                b.fillStyle = i % 5 === 0 ? "#3a4148" : "#2c3238";
                b.fillRect(EX + 26, 62 + i * 30, 70 + ((i * 53) % 190), 8);
            }
            const t = deskTop.getContext("2d");
            const gr = t.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 820);
            gr.addColorStop(0, "rgba(0,0,0,0)");
            gr.addColorStop(1, "rgba(0,0,0,0.7)");
            t.fillStyle = gr;
            t.fillRect(0, 0, W, H);
            t.fillStyle = "rgba(0,0,0,0.12)";
            for (let y = 0; y < H; y += 3)
                t.fillRect(0, y, W, 1);
        }
        const l = deskLines.getContext("2d");
        l.clearRect(220, 34, EX - 220, H - 34);
        ed.lines.forEach((ln, i) => {
            l.fillStyle = "#2a3036";
            l.fillRect(226, 62 + i * 25, 22, 6);
            let x = 280 + ln.ind * 30;
            ln.segs.forEach((w, k) => { l.fillStyle = k === 0 ? "#444b53" : "#363d44"; l.fillRect(x, 60 + i * 25, w, 10); x += w + 12; });
            if (i === ed.lines.length - 1 && ed.caret) {
                l.fillStyle = "#8a939b";
                l.fillRect(x, 58, 3, 14);
            }
        });
        g.filter = "none";
        g.drawImage(deskBot, 0, 0);
        g.filter = "blur(2px)";
        g.drawImage(deskLines, 220, 34, EX - 220, H - 34, 220, 34, EX - 220, H - 34);
        g.filter = "none";
        g.drawImage(deskTop, 0, 0);
    }
    // ---------- surface detail, reflection, light character ----------
    const rnd = Math.random;
    const desk = { w: 2.6 };
    mat.desk.roughness = 1;
    mat.desk.roughnessMap = ctex(512, 512, (g, w, h) => {
        g.fillStyle = "#464646";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 600; i++) {
            g.fillStyle = `rgba(255,255,255,${rnd() * 0.07})`;
            g.fillRect(rnd() * w - 100, rnd() * h, 100 + rnd() * 300, 1);
        }
        for (let i = 0; i < 8; i++) {
            const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, "rgba(255,255,255,0.3)");
            gr.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
    }, [3, 1.2]);
    mat.wall.roughness = 1;
    mat.wall.roughnessMap = mat.wall.bumpMap = ctex(512, 512, (g, w, h) => {
        g.fillStyle = "#d8d8d8";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
            const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r);
            const v = rnd() < 0.5 ? "0,0,0" : "255,255,255";
            gr.addColorStop(0, `rgba(${v},0.08)`);
            gr.addColorStop(1, `rgba(${v},0)`);
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
    }, [4, 2]);
    mat.wall.bumpScale = 0.4;
    mat.metal.roughness = 1;
    mat.metal.roughnessMap = ctex(256, 256, (g, w, h) => {
        g.fillStyle = "#484848";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
            const v = 50 + Math.floor(rnd() * 70);
            g.fillStyle = `rgba(${v},${v},${v},0.5)`;
            g.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 120, 1);
        }
    }, [1, 1]);
    live.brushed.roughnessMap = mat.metal.roughnessMap;
    mat.rubber.bumpMap = ctex(128, 128, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) {
        const v = Math.floor(rnd() * 255);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
    } }, [6, 6]);
    mat.rubber.bumpScale = 0.8;
    mat.glass.roughness = 1;
    mat.glass.roughnessMap = ctex(512, 512, (g, w, h) => {
        g.fillStyle = "#0b0b0b";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 400; i++) {
            g.fillStyle = `rgba(255,255,255,${rnd() * 0.1})`;
            g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
        }
        for (let i = 0; i < 5; i++) {
            const x = rnd() * w, y = rnd() * h, r = 25 + rnd() * 25, gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, "rgba(255,255,255,0.35)");
            gr.addColorStop(1, "rgba(255,255,255,0)");
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
    }, [1, 1]);
    // desk mat with fabric weave and stitched edge
    {
        const weave = ctex(64, 64, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++)
            for (let j = 0; j < 8; j++) {
                g.fillStyle = (i + j) % 2 ? "#d4d4d4" : "#2c2c2c";
                if ((i + j) % 2)
                    g.fillRect(i * 8, j * 8 + 2, 8, 4);
                else
                    g.fillRect(i * 8 + 2, j * 8, 4, 8);
            } }, [70, 26]);
        const m = add(scene, rb(0.59, 0.004, 0.2, 0.0018), std({ color: 0x1c1e24, roughness: 0.95, metalness: 0, bumpMap: weave, bumpScale: 1.5 }), -0.225, 0.002, 0.11);
        m.castShadow = false;
        const st = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.19), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.55, map: ctex(1024, 384, (g, w, h) => { g.strokeStyle = "#5a5f66"; g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeRect(12, 12, w - 24, h - 24); }, [1, 1], true) }));
        st.rotation.x = -Math.PI / 2;
        st.position.set(-0.225, 0.0043, 0.11);
        scene.add(st);
        live.matItems = [m, st];
        m.userData.keep = true;
        st.userData.keep = true; // shrunk away in the top view
    }
    // wall: acoustic slats and a low shelf with simple grey objects, kept dark
    {
        const slatMat = std({ color: 0x131519, roughness: 0.8, metalness: 0.05 });
        const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 1.25, 0.02), slatMat, 70);
        const m4 = new THREE.Matrix4();
        for (let i = 0; i < 70; i++) {
            m4.setPosition(-1.55 + i * 0.045, 0.85, -0.505);
            slats.setMatrixAt(i, m4);
        }
        slats.receiveShadow = true;
        scene.add(slats);
        add(scene, rb(0.9, 0.025, 0.16, 0.004), mat.frame, -0.7, 0.92, -0.43);
        [[0.22, 0.03, 0x2a2d33], [0.2, 0.026, 0x3a3e45], [0.19, 0.022, 0x23262b]].forEach(([w, h, c], i) => { const b = add(scene, rb(w, h, 0.14, 0.003), std({ color: c, roughness: 0.7 }), -1.0, 0.9325 + 0.015 + i * 0.03 - 0.014, -0.43); b.rotation.y = 0.04 * i; });
        add(scene, rb(0.11, 0.17, 0.1, 0.008), mat.plasticDark, -0.45, 1.02, -0.43);
        add(scene, new THREE.CylinderGeometry(0.03, 0.03, 0.006, 24).rotateX(Math.PI / 2), mat.frame, -0.45, 1.0, -0.378);
    }
    // tower details: perforated top, thumb screws, power button, haze, cables
    {
        const T = tower;
        for (const sx of [-1, 1])
            add(T, new THREE.CylinderGeometry(0.0075, 0.0075, 0.007, 16), mat.metal, sx * 0.105, 0.5455, -0.2);
        add(T, new THREE.CylinderGeometry(0.0085, 0.0085, 0.005, 24), mat.metal, 0.09, 0.5435, 0.2);
        live.ind = std({ color: 0x111111, emissive: GREY, emissiveIntensity: 3 });
        add(T, new THREE.CylinderGeometry(0.0015, 0.0015, 0.0016, 10), live.ind, 0.09, 0.5472, 0.2);
        const hazeTex = ctex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, [1, 1], true);
        const hazeMat = new THREE.MeshBasicMaterial({ map: hazeTex, color: RED, transparent: true, opacity: 0.01, blending: THREE.AdditiveBlending, depthWrite: false });
        [[0, 0.3, 0.12, 0], [0, 0.3, -0.06, 0], [0.04, 0.3, 0, Math.PI / 2]].forEach(([x, y, z, ry]) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), hazeMat); h.position.set(x, y, z); h.rotation.y = ry; h.renderOrder = 4; h.raycast = () => { }; T.add(h); });
        const cable = (pts, r, parent = scene) => { add(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2]))), 40, r, 8), mat.rubber); };
        cable([[0.62, 0.1, -0.356], [0.6, 0.02, -0.4], [0.58, 0.008, -0.48], [0.58, -0.2, -0.505]], 0.0045);
        cable([[0.7, 0.12, -0.356], [0.72, 0.02, -0.42], [0.74, 0.008, -0.49], [0.74, -0.25, -0.505]], 0.004);
        cable([[-0.3, 0.1, -0.245], [-0.31, 0.01, -0.3], [-0.3, 0.012, -0.46], [-0.3, -0.25, -0.506]], 0.0045); // monitor
        cable([[-0.3, 0.012, 0.04], [-0.3, 0.006, -0.06], [-0.4, 0.006, -0.2], [-0.42, 0.006, -0.4], [-0.42, -0.25, -0.505]], 0.0035); // keyboard
    }
    // mug steam
    const steam = (() => {
        const n = 40, a = new Float32Array(n * 3), seed = new Float32Array(n);
        for (let i = 0; i < n; i++)
            seed[i] = Math.random();
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(a, 3));
        g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
        const m = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 }, uPr: kitPr, uAmp: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: `attribute float aSeed; uniform float uTime, uPr, uAmp; varying float vA;
      void main(){ float l = fract(aSeed + uTime * 0.12); float s = aSeed * 40.0;
        vec3 p = vec3(0.4 + sin(l*6.0+s)*0.012*l, 0.08 + l*0.14, 0.2 + cos(l*5.0+s)*0.012*l);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = uPr * (10.0 + l*22.0) * 1.8 / -mv.z; vA = sin(3.14159*l) * 0.05 * uAmp; }`,
            fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5)*2.0; gl_FragColor = vec4(vec3(0.74,0.78,0.81), smoothstep(1.0,0.0,d)*vA); }`,
        });
        const p = new THREE.Points(g, m);
        p.frustumCulled = false;
        p.renderOrder = 9;
        p.layers.set(1);
        scene.add(p);
        return m;
    })();
    // planar reflection of the desk top (additive, fresnel-weighted, smudge-masked); skipped on the low tier
    const reflector = new Reflector(new THREE.PlaneGeometry(2.6, 1.0), {
        textureWidth: 512, textureHeight: 512, multisample: 4, clipBias: 0.001, // multisample 4 + depth texture: the same target kind as the composer's, so the GPU pipelines are shared
        shader: {
            name: "DeskReflect",
            uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tMask: { value: null }, uFade: { value: 1 } },
            vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      void main(){ vUv = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `uniform sampler2D tDiffuse, tMask; uniform float uFade; varying vec4 vUv; varying vec3 vW;
      void main(){
        float cosT = clamp(normalize(cameraPosition - vW).y, 0.0, 1.0);
        float f = 0.01 + 0.75 * pow(1.0 - cosT, 4.0); // a steep view shows almost none
        float mk = texture2D(tMask, vW.xz * 0.5).r;
        float m = 0.45 + 0.55 * mk;
        vec2 uv = vUv.xy / vUv.w;
        float rad = 0.004 + 0.012 * (1.0 - mk) + 0.01 * (1.0 - cosT);
        vec3 r = vec3(0.0);
        for (int i = 0; i < 8; i++) { float a = float(i) * 2.39996; float q = sqrt((float(i) + 0.5) / 8.0); r += texture2D(tDiffuse, uv + vec2(cos(a), sin(a)) * q * rad).rgb; }
        r /= 8.0;
        float edge = smoothstep(0.0, 0.08, 0.5 - abs(vW.z)) * smoothstep(0.0, 0.15, 1.3 - abs(vW.x));
        gl_FragColor = vec4(r * f * m * edge * 0.75 * uFade, 1.0); }`,
        },
    });
    reflector.userData.keep = true;
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = 0.0012;
    reflector.renderOrder = 2;
    reflector.material.transparent = true;
    reflector.material.blending = THREE.AdditiveBlending;
    reflector.material.depthWrite = false;
    reflector.material.uniforms.tMask.value = ctex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) {
        const x = rnd() * w, y = rnd() * h, r = 15 + rnd() * 35, gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, "rgba(0,0,0,0.6)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
    } for (let i = 0; i < 80; i++) {
        g.fillStyle = `rgba(0,0,0,${rnd() * 0.25})`;
        g.fillRect(rnd() * w, rnd() * h, 40 + rnd() * 80, 1);
    } }, [1, 1]);
    scene.add(reflector);
    reflector.getRenderTarget().depthTexture = new THREE.DepthTexture(512, 512);
    reflector.getRenderTarget().texture.minFilter = THREE.LinearFilter;
    reflector.getRenderTarget().texture.magFilter = THREE.LinearFilter;
    { // keep particles, steam, glass edge lines and small detail out of the reflection pass; refresh it every third frame (b8; was every second), and not while gliding
        // b8: parts too small to show in a half-res reflection at 1-4% strength are left out too (fewer draw calls); window.__heroFull restores the full pass (A/B tests)
        const orig = reflector.onBeforeRender;
        let full = null, lite = null, rf = 1; // rf phase: keeps the reflection frame off the shadow-refresh frame
        reflector.onBeforeRender = (rr, sc, cam, ...rest) => {
            if (live.gliding || live.ride || window.__x?.noRefl || rf++ % (window.__heroFull ? 2 : 3))
                return;
            if (!full) {
                full = [];
                scene.traverse((o) => { if (o.isPoints || o.isLineSegments || o.userData.nr)
                    full.push(o); });
                lite = full.slice();
                scene.updateMatrixWorld(true);
                const sp = new THREE.Sphere(), minR = +(window.__reflMin ?? 0.02);
                scene.traverse((o) => { if (!o.isMesh || o === reflector || o.isInstancedMesh || !o.geometry || full.includes(o))
                    return; if (!o.geometry.boundingSphere)
                    o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (sp.radius < minR)
                    lite.push(o); });
            }
            const hide = window.__heroFull ? full : lite;
            const vis = hide.map((o) => o.visible);
            hide.forEach((o) => (o.visible = false));
            orig.call(reflector, rr, sc, cam, ...rest);
            hide.forEach((o, i) => (o.visible = vis[i]));
        };
    }
    // ---------- under the glass: a map of the machine (drawn only when the camera looks down through the glass) ----------
    const BOARD_Y = -0.0615, BTW = 3072, BTH = 1155;
    const PATHS = [], STATIONS = [], gears = [], lmAcc = [];
    let stationF = [];
    const cavG = new THREE.Group();
    scene.add(cavG);
    live.cavG = cavG;
    if (o.cavity) {
        live.ud = buildUnderdesk(scene.environment, ctx.tier);
        scene.add(live.ud.group, live.ud.sun, live.ud.sun.target); // b6/b7: the watch movement (underdesk.ts)
        {
            live.glassDesk.roughness = 1;
            live.glassDesk.roughnessMap = ctex(512, 256, (g, w, h) => { g.fillStyle = "#141414"; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) {
                const x = Math.random() * w, y = Math.random() * h, r = 15 + Math.random() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r);
                gr.addColorStop(0, "rgba(255,255,255,0.25)");
                gr.addColorStop(1, "rgba(255,255,255,0)");
                g.fillStyle = gr;
                g.fillRect(x - r, y - r, 2 * r, 2 * r);
            } }, [2, 1]);
        }
    }
    // dust motes in the case and in the light bar's beam, visible only where light reaches them
    {
        const n = 200, pos = new Float32Array(n * 3), sd = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
            sd[i * 2] = Math.random();
            sd[i * 2 + 1] = i < 36 ? 0 : i < 56 ? 1 : 2;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("aD", new THREE.BufferAttribute(sd, 2));
        live.dustU = { uTime: { value: 0 }, uPr: kitPr, uDay: { value: 0 }, uFade: { value: 1 } };
        const m = new THREE.ShaderMaterial({ uniforms: live.dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: `attribute vec2 aD; uniform float uTime, uPr, uDay, uFade; varying float vA;
      float h(float n) { return fract(sin(n * 91.3) * 43758.5); }
      void main() {
        float k = aD.x * 50.0; vec3 p;
        if (aD.y > 1.5) p = vec3(-1.0 + 2.0 * h(k), 0.03 + 0.8 * h(k + 1.0), -0.45 + 1.1 * h(k + 2.0));
        else if (aD.y < 0.5) p = vec3(0.54 + 0.24 * h(k), 0.06 + 0.44 * h(k + 1.0), -0.32 + 0.42 * h(k + 2.0));
        else p = vec3(-0.5 + 0.4 * h(k), 0.08 + 0.42 * h(k + 1.0), -0.2 + 0.4 * h(k + 2.0));
        p += (aD.y > 1.5 ? 0.04 : 0.012) * vec3(sin(uTime * 0.3 + k), sin(uTime * 0.23 + k * 2.0), cos(uTime * 0.27 + k * 3.0));
        float lit = aD.y > 1.5 ? uDay * (0.25 + 0.75 * smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(p.y * 13.0 + p.x * 4.5 - uTime * 0.12))) : (1.0 - uDay) * (aD.y < 0.5 ? exp(-length(p - vec3(0.72, 0.34, -0.09)) * 4.0) : exp(-abs(p.x + 0.3) * 5.0) * 0.5);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(uPr * 3.0 * 1.8 / -mv.z, 1.5 * uPr);
        vA = lit * uFade * (0.5 + 0.5 * sin(uTime * 0.8 + k * 5.0)) * 0.5;
      }`,
            fragmentShader: `varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.85, 0.75, 0.75), smoothstep(1.0, 0.0, d) * vA); }`,
        });
        const dm = new THREE.Points(g, m);
        dm.frustumCulled = false;
        dm.renderOrder = 9;
        dm.layers.set(1);
        scene.add(dm);
        g.setDrawRange(0, o.day ? n : 56);
        live.dust = dm;
    }
    // ---------- particles ----------
    const COUNT = o.count;
    const LINES = 48; // stream lines the grains are assigned to
    const PATH = [
        [0.72, 0.34, -0.09], [0.64, 0.4, -0.08], [0.5, 0.44, -0.04], [0.34, 0.5, 0.04],
        [0.14, 0.48, 0.08], [-0.06, 0.42, 0.02], [-0.2, 0.36, -0.06], [-0.3, 0.31, -0.12],
    ];
    const pu = {
        uNx: { value: MON.x }, uCycle: { value: o.instant ? 18 : 0 }, uClock: { value: 0 }, uPx: { value: 1500 }, uPr: kitPr, uFade: { value: 1 },
        uP: { value: PATH.map((p) => new V3(p[0], p[1], p[2])) },
    };
    let particles = null;
    {
        const W = 2400, H = 600, FAM = '"Bricolage Grotesque", system-ui, sans-serif';
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.fillStyle = "#fff";
        g.textAlign = "center";
        g.textBaseline = "middle";
        const nl = o.lines.length, base = nl === 1 ? 440 : 300;
        g.font = `700 ${base}px ${FAM}`;
        const fit = Math.min(1, ...o.lines.map((l) => (W * 0.9) / g.measureText(l).width)), size = Math.floor(base * fit);
        g.font = `700 ${size}px ${FAM}`;
        o.lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (nl === 1 ? 12 : (i - (nl - 1) / 2) * size * 1.0 + size * 0.04)));
        const px = g.getImageData(0, 0, W, H).data;
        const lit = [];
        for (let i = 0; i < W * H; i++)
            if (px[i * 4 + 3] > 160)
                lit.push(i);
        const nameW = 0.56, k = nameW / W;
        const R = () => Math.random();
        const aR = new Float32Array(COUNT * 4), aT = new Float32Array(COUNT * 4), aS = new Float32Array(COUNT * 4), aL = new Float32Array(COUNT);
        for (let i = 0; i < COUNT; i++) {
            aR[i * 4] = R();
            aR[i * 4 + 1] = R();
            aR[i * 4 + 2] = R();
            aR[i * 4 + 3] = R();
            const p = lit[Math.floor(R() * lit.length)];
            let x = MON.x + (((p % W) + R()) - W / 2) * k;
            let y = MON.y + 0.01 + (H / 2 - (Math.floor(p / W) + R())) * k;
            let z = SCREEN_Z + sag(x - MON.x) + 0.004 + R() * 0.0008; // on the bent panel
            const halo = R() < 0.15; // 85% sit exactly on the glyphs
            if (halo) {
                x += (R() - 0.5) * 0.03;
                y += (R() - 0.5) * 0.03;
                z += R() < 0.5 ? Math.pow(R(), 1.5) * 0.1 : R() * 0.01; // part of the halo leaves the screen toward the viewer
            }
            aT[i * 4] = x;
            aT[i * 4 + 1] = y;
            aT[i * 4 + 2] = z;
            aT[i * 4 + 3] = halo ? 1 : 0;
            aS[i * 4] = R() * 2 - 1;
            aS[i * 4 + 1] = R() * 2 - 1;
            aS[i * 4 + 2] = R() * 2 - 1;
            aS[i * 4 + 3] = R();
            aL[i] = Math.floor(R() * LINES);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
        geo.setAttribute("aR", new THREE.BufferAttribute(aR, 4));
        geo.setAttribute("aT", new THREE.BufferAttribute(aT, 4));
        geo.setAttribute("aS", new THREE.BufferAttribute(aS, 4));
        geo.setAttribute("aL", new THREE.BufferAttribute(aL, 1));
        const m = new THREE.ShaderMaterial({
            uniforms: pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
            vertexShader: /* glsl */ `
      attribute vec4 aR; attribute vec4 aT; attribute vec4 aS; attribute float aL;
      uniform float uCycle, uClock, uPx, uPr, uFade, uNx; uniform vec3 uP[8];
      varying vec3 vCol; varying float vA; varying vec2 vDir; varying vec2 vSeg;
      vec3 cr(vec3 a, vec3 b, vec3 c, vec3 d, float t) {
        return 0.5 * ((2.0*b) + (-a + c)*t + (2.0*a - 5.0*b + 4.0*c - d)*t*t + (-a + 3.0*b - 3.0*c + d)*t*t*t);
      }
      vec3 path(float s) {
        float f = clamp(s, 0.0, 1.0) * 7.0;
        int i = int(min(floor(f), 6.0));
        return cr(uP[max(i-1, 0)], uP[i], uP[i+1], uP[min(i+2, 7)], f - float(i));
      }
      // divergence-free field: curl of A = (sin(k y + a), sin(k z + b), sin(k x + c))
      vec3 curl(vec3 p, float t) {
        vec3 r = vec3(-cos(3.1*p.z + t*0.7), -cos(3.1*p.x + t*0.5), -cos(3.1*p.y + t*0.9));
        r += 0.5 * vec3(-cos(7.3*p.z - t*1.1 + 1.7), -cos(7.3*p.x + t*0.8 + 4.1), -cos(7.3*p.y - t*0.6 + 2.3));
        return r;
      }
      float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
      // b6: position is a pure function of (cycle, clock): the shader differences it for the screen velocity
      vec3 place(float cyc, float clk, out float s, out float hold, out float q, out float e) {
        float mist = step(0.58, aS.w);                        // 42% mist: wider and slower; the rest is the dense core
        float tau = cyc - aR.x * 9.0;
        s = tau * mix(1.0, 0.82, mist) / 7.0;
        float sc = clamp(s, 0.0, 1.0);
        e = clamp(mix(sc, sc*sc*(3.0 - 2.0*sc), 0.25) + 0.05 * sin(6.28318 * sc) + 0.012 * sin(12.566 * sc - clk * 0.5), 0.0, 1.0);
        vec3 base = path(e);
        vec3 T = normalize(path(min(e + 0.005, 1.0)) - path(max(e - 0.005, 0.0)));
        vec3 N = normalize(cross(T, vec3(0.0, 1.0, 0.0)));
        vec3 B = cross(T, N);
        float env = pow(sin(3.14159 * sc), 0.6);
        float width = (0.004 + 0.03 * env) * (1.0 + 0.18 * sin(e * 9.0 - clk * 0.8)); // thickness breathes slowly
        float lr = (0.3 + 0.7 * hash(aL + 1.0)) * mix(0.5, 1.45, mist);
        float ang = aL * 6.28318 / ${LINES}.0 + hash(aL) * 0.8 + e * 7.5 + clk * 0.12;
        vec3 pos = base + (N * cos(ang) + B * sin(ang)) * lr * width;
        pos += aS.xyz * 0.0016 * (0.4 + env);
        // slow coherent swirls and folds: one smooth divergence-free field in stream coordinates, drifting along the flow
        vec3 sw = curl(vec3(e * 5.0 - clk * 0.35, lr * 1.7, ang * 0.35), clk * 0.25) * 0.011 * env;
        pos += T * sw.x * 0.6 + N * sw.y + B * sw.z;
        float wx = clamp(0.5 - (aT.x - uNx) / 0.5, 0.0, 1.0);   // pours in from the tower side, wave across the letters
        float arr = smoothstep(0.82 + 0.14 * wx, 0.98 + 0.14 * wx, s);
        pos = mix(pos, aT.xyz, arr);
        hold = smoothstep(0.95 + 0.14 * wx, 1.4 + 0.14 * wx, s);
        float shim = 0.0005 + 0.002 * aT.w;
        pos += vec3(sin(clk*1.7 + aS.w*40.0), cos(clk*1.3 + aS.w*31.0), sin(clk*2.1 + aS.w*17.0)) * shim * hold;
        q = clamp((cyc - (20.0 + aR.w * 1.5)) / 3.0, 0.0, 1.0);
        pos += (curl(aT.xyz*3.0, clk*0.5) * 0.12 + vec3(0.0, 0.05, 0.1)) * q * q;
        return pos;
      }
      void main() {
        float s, hold, q, e, s0, h0, q0, e0;
        vec3 pos = place(uCycle, uClock, s, hold, q, e);
        vec3 pos0 = place(max(uCycle - 0.04, 0.0), uClock - 0.04, s0, h0, q0, e0);
        float tau = uCycle - aR.x * 9.0;
        float vis = smoothstep(0.0, 0.7, tau) * (1.0 - smoothstep(0.1, 0.95, q));
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vec4 mv0 = modelViewMatrix * vec4(pos0, 1.0);
        gl_Position = projectionMatrix * mv;
        vec2 sv = (mv.xy / -mv.z - mv0.xy / -mv0.z) * uPx;      // px moved in 0.04 s
        float L = min(length(sv) * (0.02 / 0.04), 3.5 * uPr);   // streak = about 25 ms of motion, a few px at most
        vDir = length(sv) > 1e-4 ? normalize(vec2(sv.x, -sv.y)) : vec2(1.0, 0.0);
        float red = step(aR.y, 0.1);
        vCol = mix(vec3(0.74, 0.78, 0.81), vec3(0.85, 0.03, 0.04), red);
        float css = aR.z > 0.97 ? 3.0 : mix(1.0, 2.0, aR.z / 0.97);
        float base = clamp(css * uPr * 1.8 / -mv.z, uPr, 3.5 * uPr);
        float S = base + L;
        gl_PointSize = vis > 0.003 ? S : 0.0;
        vSeg = vec2(L / S, base / S);
        float mist = step(0.58, aS.w);
        float sheen = mix(0.55 + 0.4 * pow(0.5 + 0.5 * sin(e * 16.0 - uClock * 1.7), 2.0), 1.0, hold); // light slides along the ribbon
        float core = mix(1.0, 0.45, mist);
        vA = uFade * vis * mix(0.3 * sheen * core, 0.07, hold) * (1.0 + 0.3 * sin(uClock*1.5 + aS.w*50.0) * hold) * (base / (base + L)) * 0.6;
        if (vis <= 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
            fragmentShader: /* glsl */ `
      varying vec3 vCol; varying float vA; varying vec2 vDir; varying vec2 vSeg;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * 2.0;
        float a = dot(p, vDir), b = dot(p, vec2(-vDir.y, vDir.x));
        float d = length(vec2(max(abs(a) - vSeg.x, 0.0), b)) / max(vSeg.y, 1e-3); // capsule: round when still, a streak when fast
        gl_FragColor = vec4(vCol, smoothstep(1.0, 0.15, d) * vA);
      }`,
        });
        particles = new THREE.Points(geo, m);
        particles.frustumCulled = false;
        particles.renderOrder = 10;
        particles.layers.set(1); // not drawn in the desk reflection (cost)
        scene.add(particles);
    }
    // ---------- daylight (contact): one sun through blinds; slats cast the bars as real shadows ----------
    let sun = null, blinds = null;
    const BN = 14, bm4 = new THREE.Matrix4(), bq = new THREE.Quaternion(), bs = new V3(), bp = new V3(), bAx = new V3(1, 0, 0);
    if (o.day) {
        scene.background.set(0x1d2025);
        scene.fog.color.set(0x1d2025);
        scene.fog.near = 2.4;
        scene.fog.far = 6;
        mat.wall.color.set(0x34383f);
        key.castShadow = false;
        sun = new THREE.DirectionalLight(GREY, 2.5);
        sun.position.set(-2.4, 1.05, 0.95);
        sun.target.position.set(0.05, 0.22, -0.12);
        sun.castShadow = true;
        sun.shadow.mapSize.set(tierN ? 2048 : 1024, tierN ? 2048 : 1024);
        Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.5, bottom: -1.5, near: 0.3, far: 6 });
        sun.shadow.bias = -0.0004;
        sun.shadow.normalBias = 0.012;
        scene.add(sun, sun.target);
        const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
        blinds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ghost, BN);
        blinds.castShadow = true;
        blinds.frustumCulled = false;
        blinds.position.copy(sun.position).lerp(sun.target.position, 0.18);
        blinds.lookAt(sun.target.position);
        scene.add(blinds);
    }
    function animateBlinds(t) {
        if (!blinds)
            return;
        const pitch = 0.19;
        for (let i = 0; i < BN; i++) {
            const tilt = 0.3 + 0.22 * Math.sin(t * 0.15 + i * 0.35), y = (i - (BN - 1) / 2) * pitch + 0.05 * Math.sin(t * 0.1 + 0.8);
            bq.setFromAxisAngle(bAx, tilt);
            bp.set(0, y, 0);
            bs.set(4.2, 0.1, 0.012);
            blinds.setMatrixAt(i, bm4.compose(bp, bq, bs));
        }
        blinds.instanceMatrix.needsUpdate = true;
    }
    animateBlinds(0);
    // ---------- animate ----------
    const ramMats = tower.userData.ram;
    const pumpRings = tower.userData.pumpRings;
    const towerLights = tower.userData.lights;
    const S = { edT: 0, caretT: 0, dispT: 0, boost: 0, mugAmp: 1, rip: 0, codeAcc: 0, codeWas: false, typed: 0, hold: 0, logT: 0, jobs: 40, caretOn: true, lastCol: -1, lastBurst: -9, swing: 0, rflKey: "", t: 0 };
    const lerp = (a, b, k) => a + (b - a) * k;
    function mapAnim(tt) {
        if (!o.cavity)
            return;
        live.ud.update(tt);
        return;
        for (let i = 0; i < lmAcc.length; i++) {
            let b = 0;
            for (let k = 0; k < 3; k++) {
                const d = ((tt * 0.09 + k / 3) % 1) - 0.025 - stationF[i];
                b += Math.exp(-(d * d) / (2 * 0.03 * 0.03));
            }
            lmAcc[i].emissiveIntensity = 0.35 + 3.4 * Math.min(1, b);
        }
        gears.forEach((g) => { g.m.rotation.y = g.m.userData.r0 - tt * g.sp; });
        if (live.gyro) {
            live.gyro[0].rotation.y = tt * 0.4;
            live.gyro[1].rotation.x = tt * 0.55;
            live.gyro[2].rotation.z = tt * 0.7;
        }
        live.chanMat.emissiveIntensity = 1.1 + 0.4 * Math.sin(tt * 1.3);
    }
    function dipKeys(n, t) {
        const K = live.keys;
        if (!K)
            return;
        for (let j = 0; j < n; j++) {
            const r = Math.random(), l = K.byKind[r < 0.07 ? 1 : r < 0.13 ? 2 : r < 0.2 ? 3 : 0];
            K.dip[l[Math.floor(Math.random() * l.length)]] = 1;
        }
        if (t - S.lastBurst > 0.5) {
            live.burst.value = t;
            S.lastBurst = t;
        }
        live.waveAmp = 1;
    }
    const CAVL = 0.03, CAVE = 0.9; // cavity light and board glow at full clarity
    function sizeReflector(tier) {
        const r = ctx.renderer, pr = r.getPixelRatio(), v = r.getSize(new THREE.Vector2()), f = tier === 2 ? 0.4 : 0.25, key2 = `${v.x}|${v.y}|${pr}|${tier}`;
        if (key2 === S.rflKey)
            return;
        S.rflKey = key2;
        reflector.getRenderTarget().setSize(Math.max(64, Math.round(v.x * pr * f)), Math.max(64, Math.round(v.y * pr * f)));
    }
    function step(s) {
        S.stepAt = performance.now();
        const { t, dt, powerT, hover, tier } = s, D = o.day ? 1 : 0;
        const pwr = (a, b) => clamp01((powerT - a) / (b - a));
        sizeReflector(tier);
        const frac = [0.25, 0.5, 1][tier];
        particles.geometry.setDrawRange(0, Math.floor(o.count * frac));
        pu.uCycle.value = s.cycle;
        pu.uClock.value = reduced ? 0 : t;
        pu.uFade.value = s.fade * (1 - (live.codeK ?? 0)); // the floating name steps aside so the code reads
        live.dustU.uFade.value = s.fade;
        live.dustU.uDay.value = D;
        // power-on: dark room, indicator, fans spin up, rings ignite one by one, light bar flickers on, monitor wakes
        const room = 0.1 + 0.9 * pwr(0, 2.4);
        key.intensity = lerp(1.0 * room, 0.28, D);
        scene.environmentIntensity = lerp(0.26 * room, 0.5, D);
        if (sun)
            sun.intensity = 2.5 * (0.55 + 0.45 * pwr(0, 1.2));
        const wake = pwr(1.5, 2.1);
        live.screenMat.emissiveIntensity = 0.9 * wake * (1 + 0.04 * Math.sin(t * 1.3) + 0.05 * (live.waveAmp ?? 0)) * (1 - 0.35 * D);
        const bf = pwr(1.2, 1.7), flick = bf < 1 ? (Math.sin(powerT * 80) > 0.1 ? 1 : 0.15) * bf : 1;
        live.barMat.emissiveIntensity = 2.2 * flick * (1 - D);
        live.spot.intensity = 0.3 * flick * (1 - D);
        live.spill.intensity = 0.2 * wake * (1 - 0.5 * D);
        live.bias.intensity = 0.3 * wake * (1 - D);
        live.rim.intensity = 0.22 * room;
        live.ind.emissiveIntensity = powerT > 0.15 ? 3 : 0;
        S.boost += ((hover === "tower" ? 1 : 0) - S.boost) * 0.08;
        const spin = Math.pow(pwr(0.25, 1.3), 2) * (1 + S.boost) * (1 - 0.8 * D);
        if (!reduced)
            spinFans(dt, spin, t);
        const redK = 1 - 0.68 * D;
        ringMat.emissiveIntensity = 5 * (1 + 0.5 * S.boost) * redK;
        ringU.uPT.value = powerT;
        redGlow.emissiveIntensity = 5 * pwr(0.9, 1.5) * redK;
        ramMats.forEach((m, i) => { m.emissiveIntensity = (0.35 + 3.2 * Math.pow(Math.max(0, Math.cos(t * 3.2 - i * 1.15)), 3)) * pwr(1.0, 1.6) * (1 - 0.7 * D); });
        const ph = (t % 4.8) / 4.8;
        pumpRings.forEach((m, i) => { m.emissiveIntensity = (1.6 + 4.5 * Math.pow(Math.max(0, Math.sin(Math.PI * ((ph - i * 0.035 + 1) % 1))), 8)) * pwr(0.6 + 0.08 * i, 0.9 + 0.08 * i) * (1 - 0.55 * D); });
        towerLights[0].intensity = 0.045 * (0.8 + 0.6 * Math.pow(Math.sin(Math.PI * ph), 8)) * pwr(0.5, 1.2) * redK;
        if (D)
            for (const l of live.reds)
                if (l !== towerLights[0])
                    l.intensity = l.userData.base * redK;
        // the screen types, the keyboard types with it
        const ck = live.codeK ?? 0, codeOn = ck > 0.002;
        if (codeOn || S.codeWas) { // real code layer: cross-fades over the skeleton, redrawn at ~12 fps, nothing at all otherwise
            S.codeAcc += dt;
            if (S.codeAcc > 1 / 12) {
                if (reduced)
                    S.typed = CODE_TOTAL;
                else if (codeOn)
                    codeTick(S.codeAcc, t);
                S.codeAcc = 0;
                S.codeWas = codeOn;
                edRedraw();
                if (codeOn && !reduced)
                    dipKeys(1, t);
            }
        }
        if (!reduced && s.typing && powerT > 2.0 && !codeOn) {
            S.edT -= dt;
            S.caretT += dt;
            if (S.edT <= 0) {
                S.edT = 0.14 + Math.random() * 0.18;
                edTick();
                edRedraw();
                dipKeys(Math.random() < 0.25 ? 2 : 1, t);
            }
            else if (S.caretT > 0.5) {
                S.caretT = 0;
                ed.caret = !ed.caret;
                edRedraw();
            }
        }
        const K = live.keys;
        if (K) {
            if (hover === "keys") {
                S.rip += dt * 14;
                const col = Math.floor(S.rip) % 22;
                if (col !== S.lastCol && col < 16)
                    for (let i = 0; i < K.n; i++)
                        if (Math.floor(K.xc[i]) === col)
                            K.dip[i] = 1;
                S.lastCol = col;
            }
            const mm = live.tmp ?? (live.tmp = new THREE.Matrix4());
            for (let j = 0; j < K.dip.length; j++)
                if (K.dip[j] > 0) {
                    K.dip[j] = Math.max(0, K.dip[j] - dt * 9);
                    mm.copy(K.base[j]);
                    mm.elements[13] -= 0.0015 * Math.sin(K.dip[j] * Math.PI);
                    K.mesh[j].setMatrixAt(K.idx[j], mm);
                    K.mesh[j].instanceMatrix.needsUpdate = true;
                } // only moving keys touch their buffer
        }
        live.waveAmp = Math.max(0, (live.waveAmp ?? 0) - dt * 2.5);
        // side display counts up and cycles
        S.dispT += dt;
        if (live.drawDisplay && (!reduced || S.dispT < 0.2) && Math.floor(S.dispT * 6) !== live.dispTick) {
            live.dispTick = Math.floor(S.dispT * 6);
            live.drawDisplay(S.dispT, powerT);
        }
        // ambient and hover answers
        steam.uniforms.uTime.value = t;
        S.mugAmp += ((hover === "mug" ? 2.2 : 1) - S.mugAmp) * 0.08;
        steam.uniforms.uAmp.value = S.mugAmp * (1 + 1.6 * D);
        live.dustU.uTime.value = t;
        if (live.pulseU)
            live.pulseU.uTime.value = t;
        live.mouseInd.emissiveIntensity = 3 + 0.8 * Math.sin(t * 1.6);
        S.swing *= Math.exp(-dt * 1.5);
        if (live.swing) {
            S.swing = 1;
            live.swing = 0;
        }
        live.hpSet.rotation.z = 0.06 + 0.07 * S.swing * Math.sin(t * 7);
        mapAnim(t);
        {
            const upd = !live.gliding && !live.ride && !window.__x?.noShadow && ++shFr % 3 === 0;
            key.shadow.needsUpdate = key.shadow.needsUpdate || upd;
        } // b6 (the under-desk shadow is scheduled in underdesk.setLevel)
        animateBlinds(reduced ? 0 : t);
        if (!reduced)
            live.swayU.uSw.value = t;
        if (live.flow)
            for (const f of live.flow)
                f.offset.x -= dt * 0.12;
        if (!reduced) {
            live.gauge.rotation.z = -t * 0.35;
        }
        {
            const bmx = live.tmp ?? (live.tmp = new THREE.Matrix4()), bpp = new V3();
            for (const b of live.bubbles) {
                for (let k = 0; k < 5; k++) {
                    const u = Math.min(0.999, Math.max(0.001, (b.ph + k / 5 + t * 0.018 * (0.8 + 0.1 * k)) % 1));
                    b.curve.getPointAt(u, bpp);
                    const sc = 0.0013 + 0.0005 * ((k * 7) % 3);
                    bmx.makeScale(sc, sc, sc).setPosition(bpp.x + 0.0025 * Math.sin(k * 2.3), bpp.y + 0.0025 * Math.cos(k * 1.7), bpp.z);
                    b.im.setMatrixAt(k, bmx);
                }
                b.im.instanceMatrix.needsUpdate = true;
            }
        }
        { // elevation drives the glass, the cavity lights, the reflection and the desk mat
            const cp = s.camPos, el = cp.y / cp.length(), ss = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
            const lvl = o.cavity ? ss(0.45, 0.9, el) : 0, topK = ss(0.82, 0.96, el), vis = lvl > 0.01 && tier > 0;
            live.clearU.uClear.value = lvl;
            live.cavG.visible = vis;
            live.glassDesk.specularIntensity = (1 - 0.95 * lvl) * (1 - 0.65 * D);
            live.glassDesk.clearcoat = 0.001 + 0.6 * (1 - lvl) * (1 - 0.6 * D); /* b6: never 0 (a recompile) */
            if (live.cl)
                live.cl.forEach((l) => (l.intensity = vis ? CAVL * lvl : 0));
            if (o.cavity)
                live.ud.setLevel(vis ? lvl : 0);
            for (const m of live.matItems) {
                const k = 1 - 0.6 * topK;
                m.scale.set(k, 1, k);
                m.visible = k > 0.04;
            }
            live.fade = 1 - lvl;
            reflector.visible = tier > 0 && live.fade > 0.02;
            reflector.material.uniforms.uFade.value = live.fade;
        }
    }
    // ---------- hover / click picking ----------
    const raycaster = new THREE.Raycaster(), _hit = new V3();
    // pick volumes: invisible padded boxes (not the detailed meshes), tested with ray.intersectBox: no allocation per pick; nearest wins, the monitor always beats the tower
    function pick(nx, ny, camera) {
        _ndc.set(nx, ny);
        raycaster.setFromCamera(_ndc, camera);
        const ray = raycaster.ray;
        let best = 1e9, name = null, mon = false;
        const ppu = innerHeight * 0.5 * camera.projectionMatrix.elements[5]; // pixels per world unit at distance 1
        for (const h of live.hot) {
            h.box.getCenter(_c);
            _b.copy(h.box);
            const mh = (24 * _c.distanceTo(camera.position)) / ppu; // every target is at least 48 px across, whatever the window
            _b.min.set(Math.min(_b.min.x, _c.x - mh), Math.min(_b.min.y, _c.y - mh), Math.min(_b.min.z, _c.z - mh));
            _b.max.set(Math.max(_b.max.x, _c.x + mh), Math.max(_b.max.y, _c.y + mh), Math.max(_b.max.z, _c.z + mh));
            if (!ray.intersectBox(_b, _hit))
                continue;
            const d = _hit.distanceToSquared(ray.origin);
            if (h.name === "monitor")
                mon = true;
            if (d < best) {
                best = d;
                name = h.name;
            }
        }
        return mon && name === "tower" ? "monitor" : name;
    }
    const _ndc = new THREE.Vector2(), _c = new V3(), _b = new THREE.Box3();
    // ---------- merge static meshes that share a material ----------
    const KEEP_ATTR = ["position", "normal", "uv", "aI"];
    function bake(root) {
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(), buckets = new Map();
        const visit = (oo) => {
            for (const c of oo.children.slice()) {
                if (c.userData.keep || c.userData.dyn || c.isLight || c.isPoints || c.isLine || c.isInstancedMesh)
                    continue;
                if (c.isMesh && !c.isSkinnedMesh && c.children.length === 0 && c.visible && !Array.isArray(c.material) && (!c.material.transparent || c.userData.bakeT)) {
                    const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
                    for (const k of Object.keys(g.attributes))
                        if (!KEEP_ATTR.includes(k))
                            g.deleteAttribute(k);
                    if (!g.attributes.uv)
                        g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
                    g.groups = [];
                    g.applyMatrix4(inv.clone().multiply(c.matrixWorld));
                    const key2 = [c.material.uuid, c.castShadow, c.receiveShadow, c.renderOrder, !!c.userData.nr, c.layers.mask, Object.keys(g.attributes).join()].join("|");
                    let b = buckets.get(key2);
                    if (!b)
                        buckets.set(key2, (b = { m: c.material, src: [], geos: [], proto: c }));
                    b.src.push(c);
                    b.geos.push(g);
                }
                else if (!oo.isScene || !c.isGroup)
                    visit(c);
            }
        };
        visit(root);
        for (const b of buckets.values()) {
            if (b.src.length < 2)
                continue;
            const merged = mergeGeometries(b.geos);
            if (!merged) {
                console.warn("bake: could not merge", b.m.name || b.m.type);
                continue;
            }
            const mesh = new THREE.Mesh(merged, b.m);
            mesh.castShadow = b.proto.castShadow;
            mesh.receiveShadow = b.proto.receiveShadow;
            mesh.renderOrder = b.proto.renderOrder;
            mesh.userData.nr = b.proto.userData.nr;
            mesh.layers.mask = b.proto.layers.mask;
            root.add(mesh);
            for (const c of b.src)
                c.parent.remove(c);
        }
    }
    scene.updateMatrixWorld(true);
    { // hit boxes in world space (padded), built once
        const PAD = { mug: 0.022, hp: 0.04, display: 0.025, keys: 0.015 };
        for (const h of live.hot) {
            if (h.name === "tower")
                h.box = new THREE.Box3(new V3(0.52, 0, -0.34), new V3(0.8, 0.52, 0.1)); // the case only
            else if (h.name === "monitor")
                h.box = new THREE.Box3(new V3(MON.x - MON.w / 2 - 0.035, 0, MON.z - 0.04), new V3(MON.x + MON.w / 2 + 0.035, MON.y + MON.h / 2 + 0.03, MON.z + 0.075)); // panel, bezel, stand and the gap under the panel
            else if (h.name === "display")
                h.box = new THREE.Box3(new V3(0.17, 0, -0.07), new V3(0.34, 0.2, 0.08));
            else
                h.box = new THREE.Box3().setFromObject(h.obj).expandByScalar(PAD[h.name]);
            h.obj = null;
        }
        const top = MON.y + MON.h / 2 + 0.03;
        live.hot.push({ name: "top", box: new THREE.Box3(new V3(MON.x - MON.w / 2 - 0.05, top, MON.z - 0.04), new V3(MON.x + MON.w / 2 + 0.05, top + 0.2, MON.z + 0.06)) }); // the empty band above the monitor
    }
    {
        const groups = scene.children.filter((c) => c.isGroup && !c.userData.keep);
        for (const g of groups) {
            bake(g);
            if (g === groups.find((x) => x.children.includes(live.hpSet)))
                bake(live.hpSet);
        }
        bake(scene);
    }
    reflector.userData.kitDispose = () => reflector.dispose();
    // Keep-alive: Chrome parks a 2D canvas that has not been drawn for a while, and the first redraws + texture uploads after the hero had been
    // off-screen stalled 100-200 ms each on the ride back from contact. While nobody steps the desk, both screens are redrawn and uploaded every 0.3 s (the text cache is dropped after about a second without drawing; a slower tick stalls every time).
    if (!reduced) {
        let kaPhase = 0; // one job per tick (about 100 ms apart) so no single frame carries the whole redraw + upload
        const ka = setInterval(() => {
            if (document.hidden || !window.__world?.wrapSoon || performance.now() - (S.stepAt ?? 0) < 400 || !ed.tex)
                return; // wrapSoon: the core sets it while the last section is up and settled
            const r = ctx.renderer, k = kaPhase++ & 3;
            if (k === 0)
                edRedraw();
            else if (k === 1)
                live.drawDisplay?.(S.dispT, 99);
            else if (k === 2)
                r.initTexture(ed.tex);
            else if (live.phoneMat?.emissiveMap)
                r.initTexture(live.phoneMat.emissiveMap);
        }, 100);
        const kd = reflector.userData.kitDispose;
        reflector.userData.kitDispose = () => { clearInterval(ka); kd?.(); };
    }
    const build = (ms) => (live.ud ? live.ud.build(ms) : true); // the under-desk movement is built after the hero is live (see core: warmLazy)
    return { scene, live, MON, SCREEN_Z, SCREEN_C: new V3(MON.x, MON.y, SCREEN_Z), screen: live.screen, monBody: live.monBody, particles, pu, step, pick, sun, dipKeys, build };
}
