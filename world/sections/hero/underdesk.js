// b8: the machine's clockwork, a rectangular "form" calibre filling the desk cavity (replaces the b7 scattered cogs, see underdesk.bak-v2.ts.txt).
// Levels above the floor (m): plate 0.003 | low wheels 0.010 | high wheels 0.0175 | bridges 0.026..0.034 | balance cock 0.034.
// One scalar (the escape-wheel angle, stepped by the 3 Hz balance) drives every wheel through the tooth ratios.
// Bridges are the iso-contours of signed-distance fields (S-curve cuts, window holes) so every gap is a constant 8 mm.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const FLOOR_Y = -0.0615;
const RED = 0xe5232c, TAU = Math.PI * 2, M = 0.0028; // gear module
const LB = 0.010, LT = 0.0175, HB = 0.026, BT = 0.008, HC = 0.034, SF = 1.0, KB = 1.5; // low/high wheel level, bridge bottom and thickness, cock, escape/fork scale, balance scale
const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function* maps(w, h, hf, rf, k, clamp, due) {
    const n = new Uint8Array(w * h * 4), r = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            if (x === 0 && (y & 15) === 15 && due())
                yield;
            const i = y * w + x, dx = hf[y * w + ((x + 1) % w)] - hf[y * w + ((x + w - 1) % w)], dy = hf[((y + 1) % h) * w + x] - hf[((y + h - 1) % h) * w + x];
            const l = Math.hypot(dx * k, dy * k, 1);
            n[i * 4] = 127.5 - (dx * k / l) * 127.5;
            n[i * 4 + 1] = 127.5 - (dy * k / l) * 127.5;
            n[i * 4 + 2] = (1 / l) * 127.5 + 127.5;
            n[i * 4 + 3] = 255;
            r[i * 4] = r[i * 4 + 1] = r[i * 4 + 2] = Math.max(0, Math.min(255, rf[i] * 255));
            r[i * 4 + 3] = 255;
        }
    const mk = (d) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
    return { nrm: mk(n), rough: mk(r) };
}
function* perlage(S, due) {
    const R = 9 * S / 512, hf = new Float32Array(S * S), rf = new Float32Array(S * S).fill(0.42), rnd = rng(7), st = R * 1.0;
    for (let row = 0, y = 0; y < S; row++, y += st * 0.86)
        for (let x = (row & 1) * st * 0.5; x < S; x += st) {
            if (x < st && due())
                yield;
            const cx = x + (rnd() - 0.5) * 2, cy = y + (rnd() - 0.5) * 2, tilt = (rnd() - 0.5) * 0.3;
            for (let j = -R; j <= R; j++)
                for (let i = -R; i <= R; i++) {
                    const d = Math.hypot(i, j) / R;
                    if (d > 1)
                        continue;
                    const idx = (((Math.round(cy) + j) % S + S) % S) * S + (((Math.round(cx) + i) % S + S) % S);
                    hf[idx] = 0.25 * d * d + 0.55 * Math.exp(-Math.pow((d - 0.9) / 0.12, 2)) + tilt * (i / R);
                    rf[idx] = 0.42 - 0.14 * Math.exp(-Math.pow((d - 0.9) / 0.14, 2)) + 0.06 * rnd();
                }
        }
    return yield* maps(S, S, hf, rf, 1.6, false, due);
}
function splitSides(g, capIdx, sideIdx) {
    const out = [], src = g.index ? g.toNonIndexed() : g;
    for (const gr of g.groups) {
        const o = new THREE.BufferGeometry();
        for (const k of ["position", "normal", "uv"]) {
            const a = src.attributes[k];
            o.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize));
        }
        out.push([o, gr.materialIndex === 0 ? capIdx : sideIdx]);
    }
    return out;
}
const prep = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes))
    if (!["position", "normal", "uv"].includes(k))
        o.deleteAttribute(k); if (!o.attributes.uv)
    o.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); o.clearGroups(); return o; };
function planarUV(g, ang, s, o = 0) { const p = g.attributes.position, uv = g.attributes.uv, c = Math.cos(ang), sn = Math.sin(ang); for (let i = 0; i < p.count; i++)
    uv.setXY(i, (p.getX(i) * c - p.getZ(i) * sn) * s + o, (p.getX(i) * sn + p.getZ(i) * c) * s + o); return g; }
function mergeBy(parts, nMat) {
    const by = Array.from({ length: nMat }, () => []);
    parts.forEach(([g, i]) => by[i].push(prep(g)));
    const keep = [];
    by.forEach((a, i) => { if (a.length)
        keep.push([mergeGeometries(a), i]); });
    const m = mergeGeometries(keep.map(([g]) => g), true);
    m.groups.forEach((gr, k) => (gr.materialIndex = keep[k][1]));
    return m;
}
function rrect(w, d, r) { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); return s; }
function* geneva(due) {
    const W = 128, H = 4, hf = new Float32Array(W * H), rf = new Float32Array(W * H), rnd = rng(11), nz = new Float32Array(W).map(() => rnd());
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            const f = (x + 0.5) / W;
            hf[y * W + x] = 3.2 * (0.5 - 0.5 * Math.cos(f * TAU));
            rf[y * W + x] = 0.42 + 0.1 * nz[x] + 0.04 * Math.cos(f * TAU);
        }
    return yield* maps(W, H, hf, rf, 0.7, false, due);
}
function* sunburst(S, due) {
    const f = 512 / S, hf = new Float32Array(S * S), rf = new Float32Array(S * S);
    for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
            if (x === 0 && (y & 15) === 15 && due())
                yield;
            const dx = x - S / 2, dy = y - S / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), v = Math.sin(a * 90 + r * 0.045 * f);
            hf[y * S + x] = 1.6 * v;
            rf[y * S + x] = 0.3 + 0.12 * v;
        }
    return yield* maps(S, S, hf, rf, 0.7, true, due);
}
function* snail(S, due) {
    const f = 512 / S, hf = new Float32Array(S * S), rf = new Float32Array(S * S), rnd = rng(3), ring = new Float32Array(400).map(() => rnd());
    for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
            if (x === 0 && (y & 15) === 15 && due())
                yield;
            const r = Math.hypot(x - S / 2, y - S / 2) * f, k = Math.floor(r / 1.1);
            hf[y * S + x] = 2.2 * ring[k % 400] + 1.4 * Math.sin(r * 0.5);
            rf[y * S + x] = 0.3 + 0.1 * ring[(k * 7) % 400];
        }
    return yield* maps(S, S, hf, rf, 0.6, true, due);
}
function studioEnv(W) {
    const H = W / 2, cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const c = cv.getContext("2d", { willReadFrequently: true });
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#565e65");
    bg.addColorStop(0.35, "#262a2f");
    bg.addColorStop(1, "#050607");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    const blur = (px, f) => { c.save(); c.filter = `blur(${px}px)`; f(); c.restore(); };
    blur(7, () => { c.fillStyle = "#c6ced3"; for (const u of [0.18, 0.68])
        c.fillRect(u * W - 9, 0, 18, H * 0.5); c.fillStyle = "#c4ccd1"; for (const u of [0.43, 0.93])
        c.fillRect(u * W - 4, 0, 8, H * 0.42); }); // strips: meridians run through the zenith
    blur(14, () => { c.fillStyle = "#ffffff"; c.fillRect(0.30 * W, 0.07 * H, 0.1 * W, 0.1 * H); c.fillStyle = "#aab3b9"; c.fillRect(0.80 * W, 0.12 * H, 0.12 * W, 0.08 * H); c.fillStyle = "#e5232c"; c.fillRect(0.05 * W, 0.16 * H, 0.05 * W, 0.05 * H); c.fillStyle = "#7d868d"; c.fillRect(0.55 * W, 0.2 * H, 0.14 * W, 0.12 * H); });
    const t = new THREE.CanvasTexture(cv);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}
function coil(r0, r1, turns, t, h, y) {
    const n = Math.round(turns * 48), pos = [], nr = [];
    const P = (i, k) => { const u = i / n, r = r0 + (r1 - r0) * u + k * t / 2, a = u * turns * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
    for (let i = 0; i < n; i++)
        for (const [ka, kb, ya, yb, nx] of [[-1, 1, h, h, 0], [1, 1, h, 0, 1], [-1, -1, h, 0, -1]]) {
            const a0 = P(i, ka), a1 = P(i + 1, ka), b0 = P(i, kb), b1 = P(i + 1, kb);
            const q = [[a0, ya], [a1, ya], [b0, yb], [a1, ya], [b1, yb], [b0, yb]];
            for (const [v, yy] of q) {
                pos.push(v[0], y + yy, v[1]);
                if (nx === 0)
                    nr.push(0, 1, 0);
                else {
                    const l = Math.hypot(v[0], v[1]) || 1;
                    nr.push(nx * v[0] / l, 0, nx * v[1] / l);
                }
            }
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    return g;
}
function bslab(shape, y0, depth, bev) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 48 });
    g.rotateX(Math.PI / 2);
    g.translate(0, y0 + depth - bev, 0);
    return g;
}
function xslab(shape, y0, depth) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 });
    g.rotateX(Math.PI / 2);
    g.translate(0, y0 + depth, 0);
    return g;
}
const cyl = (r, h, y0, seg = 20) => new THREE.CylinderGeometry(r, r, h, seg).translate(0, y0 + h / 2, 0);
function gearOutline(N, rp, spokes, rimW, hubR, holeR, tw = 0.5, m = M) {
    const al = (20 * Math.PI) / 180, rb = rp * Math.cos(al), ra = rp + m, rr = rp - 1.25 * m, inv = (a) => Math.tan(a) - a, half0 = Math.PI / (2 * N) + inv(al);
    const flank = (r) => half0 - inv(Math.acos(Math.min(1, rb / r)));
    const sh = new THREE.Shape(), da = TAU / N, r0 = Math.max(rr, rb * 1.0001), rs = [r0, ra];
    let first = true;
    const P = (r, a) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (first) {
        sh.moveTo(x, y);
        first = false;
    }
    else
        sh.lineTo(x, y); };
    for (let i = 0; i < N; i++) {
        const c = i * da;
        P(rr, c - half0);
        for (const r of rs)
            P(r, c - flank(r));
        for (let k = rs.length - 1; k >= 0; k--)
            P(rs[k], c + flank(rs[k]));
        P(rr, c + half0);
        P(rr, c + da / 2);
    }
    if (spokes > 0) {
        const ri = rr - rimW, sw = 0.003, q = 8, seg = TAU / spokes; // slender curved spokes: constant width, edges twisted by tw rad from rim to hub
        const ang = (c, r, side) => c + side * (sw / 2 / r) + tw * (ri - r) / (ri - hubR);
        for (let s = 0; s < spokes; s++) {
            const c = s * seg, h = new THREE.Path();
            let f = true;
            const pt = (r, a) => { f ? h.moveTo(Math.cos(a) * r, Math.sin(a) * r) : h.lineTo(Math.cos(a) * r, Math.sin(a) * r); f = false; };
            const aO0 = ang(c, ri, 1), aO1 = ang(c + seg, ri, -1), aI0 = ang(c, hubR, 1), aI1 = ang(c + seg, hubR, -1);
            for (let k = 0; k <= q; k++)
                pt(ri, aO0 + ((aO1 - aO0) * k) / q);
            for (let k = 1; k <= q; k++) {
                const r = ri + ((hubR - ri) * k) / q;
                pt(r, ang(c + seg, r, -1));
            }
            for (let k = 1; k <= q; k++)
                pt(hubR, aI1 + ((aI0 - aI1) * k) / q);
            for (let k = 1; k < q; k++) {
                const r = hubR + ((ri - hubR) * k) / q;
                pt(r, ang(c, r, 1));
            }
            sh.holes.push(h);
        }
    }
    else {
        const h = new THREE.Path();
        h.absarc(0, 0, holeR, 0, TAU, true);
        sh.holes.push(h);
    }
    return sh;
}
// ---------- signed-distance fields and their contours (the bridges) ----------
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const sdBox = (x, z, bx, bz, r) => { const qx = Math.abs(x) - bx + r, qz = Math.abs(z) - bz + r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; };
const sdCap = (x, z, a, ra, b, rb) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) - (ra + t * (rb - ra)); };
const vcut = (sg, f) => (x, z) => { const d = (f(z + 0.002) - f(z - 0.002)) / 0.004; return (sg * (x - f(z))) / Math.sqrt(1 + d * d); };
const hcut = (sg, f) => (x, z) => { const d = (f(x + 0.002) - f(x - 0.002)) / 0.004; return (sg * (z - f(x))) / Math.sqrt(1 + d * d); };
// All levels come from one sampling of the field. A block of cells whose centre is farther from every level than the block can reach (the fields are 1-Lipschitz) is filled with the centre value instead of being sampled: only a band around the lines is evaluated.
function* contours(f, lvls, X, Z, h, tols, due) {
    const nx = Math.ceil((X[1] - X[0]) / h), nz = Math.ceil((Z[1] - Z[0]) / h), W = nx + 1, raw = new Float32Array(W * (nz + 1)), B = 8, R = 0.12, // R: 0.1 reproduces the full sampling exactly (smin makes the fields up to ~2-Lipschitz), 0.12 keeps a margin
    lo = Math.min(...lvls) - R, hi = Math.max(...lvls) + R;
    for (let bj = 0; bj <= nz; bj += B) {
        for (let bi = 0; bi <= nx; bi += B) {
            const i1 = Math.min(nx, bi + B - 1), j1 = Math.min(nz, bj + B - 1), c = f(X[0] + (bi + i1) / 2 * h, Z[0] + (bj + j1) / 2 * h);
            for (let j = bj; j <= j1; j++)
                for (let i = bi; i <= i1; i++)
                    raw[j * W + i] = c < lo || c > hi ? c : f(X[0] + i * h, Z[0] + j * h);
        }
        if (due())
            yield;
    }
    const res = [];
    for (let li = 0; li < lvls.length; li++) {
        const lvl = lvls[li], pts = new Map(), adj = new Map();
        const edge = (i, j, hz) => { const k = (j * W + i) * 2 + (hz ? 0 : 1); if (!pts.has(k)) {
            const a = raw[j * W + i] - lvl, b = (hz ? raw[j * W + i + 1] : raw[(j + 1) * W + i]) - lvl, t = a / (a - b);
            pts.set(k, hz ? [X[0] + (i + t) * h, Z[0] + j * h] : [X[0] + i * h, Z[0] + (j + t) * h]);
        } return k; };
        const link = (a, b) => { (adj.get(a) ?? adj.set(a, []).get(a)).push(b); (adj.get(b) ?? adj.set(b, []).get(b)).push(a); };
        for (let j = 0; j < nz; j++) {
            if ((j & 31) === 31 && due())
                yield;
            for (let i = 0; i < nx; i++) {
                const a = raw[j * W + i] > lvl, b = raw[j * W + i + 1] > lvl, c = raw[(j + 1) * W + i + 1] > lvl, d = raw[(j + 1) * W + i] > lvl, n = +a + +b + +c + +d;
                if (n === 0 || n === 4)
                    continue;
                const bo = () => edge(i, j, true), ri = () => edge(i + 1, j, false), to = () => edge(i, j + 1, true), le = () => edge(i, j, false);
                if (n === 2 && a === c) {
                    if (a) {
                        link(le(), bo());
                        link(ri(), to());
                    }
                    else {
                        link(bo(), ri());
                        link(to(), le());
                    }
                    continue;
                }
                const m = [a, b, c, d].map(Number).join("");
                const sw = { "1000": [le, bo], "0111": [le, bo], "0100": [bo, ri], "1011": [bo, ri], "0010": [ri, to], "1101": [ri, to], "0001": [to, le], "1110": [to, le], "1100": [le, ri], "0011": [le, ri], "0110": [bo, to], "1001": [bo, to] };
                const e = sw[m];
                if (e)
                    link(e[0](), e[1]());
            }
        }
        const seen = new Set(), out = [];
        for (const k0 of adj.keys()) {
            if (seen.has(k0))
                continue;
            const loop = [];
            let prev = -1, k = k0;
            do {
                seen.add(k);
                loop.push(pts.get(k));
                const nb = adj.get(k);
                const nx2 = nb[0] !== prev ? nb[0] : nb[1];
                if (nx2 === undefined)
                    break;
                prev = k;
                k = nx2;
            } while (k !== k0 && !seen.has(k));
            if (loop.length > 8)
                out.push(simplify(loop, tols[li]));
        }
        res.push(out);
        if (due())
            yield;
    }
    return res;
}
function simplify(p, tol) {
    const n = p.length, q = [...p, p[0]], keep = q.map(() => false);
    const dp = (a, b) => {
        let md = 0, mi = -1;
        const [ax, az] = q[a], dx = q[b][0] - ax, dz = q[b][1] - az, L = Math.hypot(dx, dz) || 1e-9;
        for (let i = a + 1; i < b; i++) {
            const d = Math.abs((q[i][0] - ax) * dz - (q[i][1] - az) * dx) / L;
            if (d > md) {
                md = d;
                mi = i;
            }
        }
        if (md > tol && mi > 0) {
            keep[mi] = true;
            dp(a, mi);
            dp(mi, b);
        }
    };
    let far = 0, fd = 0;
    q.forEach((r, i) => { const d = Math.hypot(r[0] - q[0][0], r[1] - q[0][1]); if (d > fd) {
        fd = d;
        far = i;
    } });
    keep[0] = keep[far] = keep[n] = true;
    dp(0, far);
    dp(far, n);
    return q.filter((_, i) => keep[i] && i < n);
}
const area = (p) => { let s = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; s += q[0] * r[1] - r[0] * q[1]; }); return s / 2; };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
        c = !c; return c; };
function toShape(loops) {
    const sorted = [...loops].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))), sh = new THREE.Shape(sorted[0].map(([x, z]) => new THREE.Vector2(x, z)));
    for (const l of sorted.slice(1))
        if (inside(sorted[0], l[0][0], l[0][1]))
            sh.holes.push(new THREE.Path(l.map(([x, z]) => new THREE.Vector2(x, z))));
    return sh;
}
function lineStrip(loop, w, y) {
    const n = loop.length, pos = [], ix = [];
    for (let i = 0; i < n; i++) {
        const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * w / 2, nz = (dx / l) * w / 2;
        pos.push(loop[i][0] + nx, y, loop[i][1] + nz, loop[i][0] - nx, y, loop[i][1] - nz);
    }
    for (let i = 0; i < n; i++) {
        const a = i * 2, b = ((i + 1) % n) * 2;
        ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 4), 2));
    return g;
}
// The movement is built in slices (a generator) after the hero is live: it is invisible at the wide shot. The light is created at once and stays in the scene
// graph (switched by intensity), so the scene's light counts never change and no material is recompiled.
export function buildUnderdesk(env, tier = 2) {
    const Y = FLOOR_Y, g = new THREE.Group();
    g.userData.keep = true;
    const sun = new THREE.DirectionalLight(0xe8ecef, 0);
    sun.position.set(-1.35, 0.8, 0.55);
    sun.target.position.set(0.0, Y, 0.0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(tier >= 2 ? 2048 : 1024, tier >= 2 ? 2048 : 1024);
    Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 0.9, bottom: -0.9, near: 0.6, far: 3.0 });
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.001;
    sun.shadow.radius = 4;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true; /* one initial render so the shadow sampler is never unbound; the caller adds sun + target to the scene */
    const tex = [];
    const mats = [];
    let impl = null, ruby = null, on = false, lvl = 0, deadline = 0, done = false;
    const due = () => performance.now() > deadline;
    function* gen() {
        const PS = tier >= 2 ? 512 : 256, K = PS / 512; // K: map size relative to full
        const pl = yield* perlage(PS, due);
        yield;
        const gv = yield* geneva(due), sn = yield* snail(PS, due);
        yield;
        void env;
        const ENV = studioEnv(tier >= 2 ? 1024 : 512);
        yield;
        const common = { metalness: 0.9, envMap: ENV, envMapIntensity: 1 };
        const mFloor = new THREE.MeshPhysicalMaterial({ ...common, metalness: 0.5, color: 0x14171a, roughness: 0.6, envMapIntensity: 0.3 });
        const mPlate = new THREE.MeshPhysicalMaterial({ ...common, metalness: 0.5, color: 0xa4adb4, envMapIntensity: 1.2, roughnessMap: pl.rough, roughness: 1, normalMap: pl.nrm, normalScale: new THREE.Vector2(0.75, 0.75) });
        mPlate.normalMap.repeat.set(1 / 0.4, 1 / 0.4);
        mPlate.roughnessMap.repeat.set(1 / 0.4, 1 / 0.4);
        const mBridge = new THREE.MeshPhysicalMaterial({ ...common, color: 0x969fa6, roughnessMap: gv.rough, roughness: 1, envMapIntensity: 0.75, normalMap: gv.nrm, normalScale: new THREE.Vector2(0.9, 0.9) });
        const mPol = new THREE.MeshPhysicalMaterial({ ...common, color: 0xdfe5e8, metalness: 0.7, roughness: 0.18, envMapIntensity: 1.4, emissive: 0x24282c });
        const sb = yield* sunburst(PS, due);
        yield;
        const mSnail = new THREE.MeshPhysicalMaterial({ ...common, color: 0xb4bdc3, metalness: 0.65, envMapIntensity: 1.1, roughnessMap: sb.rough, roughness: 1, normalMap: sb.nrm, normalScale: new THREE.Vector2(0.7, 0.7) });
        const mGear = new THREE.MeshPhysicalMaterial({ ...common, color: 0xc2cad0, metalness: 0.6, envMapIntensity: 1.0, roughnessMap: sn.rough, roughness: 1, normalMap: sn.nrm, normalScale: new THREE.Vector2(0.45, 0.45) });
        const mLine = new THREE.MeshPhysicalMaterial({ ...common, color: 0x14171a, roughness: 0.5 });
        const mScrew = new THREE.MeshPhysicalMaterial({ ...common, color: 0xdde2e6, roughness: 0.4, emissive: 0x3a3f45, vertexColors: true, envMapIntensity: 1.4 });
        const mRuby = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x2a0003, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMap: ENV, envMapIntensity: 4 });
        mats.push(mFloor, mPlate, mBridge, mPol, mSnail, mGear, mLine, mScrew, mRuby);
        tex.push(ENV, pl.nrm, pl.rough, gv.nrm, gv.rough, sn.nrm, sn.rough, sb.nrm, sb.rough);
        if (due())
            yield;
        // ---------- the train: compound arbors, centre distances from tooth counts ----------
        const NW = [114, 108, 102, 96, 90, 84, 18], NP = [0, 39, 37, 34, 31, 28, 25], LAST = 6;
        let crown = [];
        const TOP0 = Y + HB + BT; // wheel and pinion tooth counts per arbor (arbor LAST: escape wheel + pinion)
        const HEAD = [3.3, 3.02, 3.26, 3.04, 3.24, 3.08];
        const A = [[0.76, 0.27]];
        for (let k = 1; k <= LAST; k++) {
            const d = (M * (NW[k - 1] + NP[k])) / 2;
            A.push([A[k - 1][0] + Math.cos(HEAD[k - 1]) * d, A[k - 1][1] + Math.sin(HEAD[k - 1]) * d]);
        }
        const HW = [LB], HP = [LB];
        for (let k = 1; k <= LAST; k++) {
            HP[k] = HW[k - 1];
            HW[k] = HW[k - 1] === LB ? LT : LB;
        }
        const FD = 0.098 * SF, FH = Math.PI + 0.1, Fp = [A[LAST][0] + Math.cos(FH) * FD, A[LAST][1] + Math.sin(FH) * FD];
        const Bp = [Fp[0] - 0.115, Fp[1] + 0.0];
        const phase = [0.3], rate = [];
        const meshPh = (a, phA, nA, b, nB) => { const ph = Math.atan2(b[1] - a[1], b[0] - a[0]), fa = ((((ph - phA) * nA) / TAU) % 1 + 1) % 1; return ph + Math.PI - ((0.5 - fa) * TAU) / nB; };
        rate[LAST] = 1;
        for (let k = LAST - 1; k >= 0; k--)
            rate[k] = (-rate[k + 1] * NP[k + 1]) / NW[k];
        for (let k = 1; k <= LAST; k++) {
            phase[k] = meshPh(A[k - 1], phase[k - 1], NW[k - 1], A[k], NP[k]);
            const d = Math.hypot(A[k][0] - A[k - 1][0], A[k][1] - A[k - 1][1]), ph = Math.atan2(A[k][1] - A[k - 1][1], A[k][0] - A[k - 1][0]);
            const fa = ((((ph - phase[k - 1]) * NW[k - 1]) / TAU) % 1 + 1) % 1, fb = ((((ph + Math.PI - phase[k]) * NP[k]) / TAU) % 1 + 1) % 1;
            console.assert(Math.abs(d - (M * (NW[k - 1] + NP[k])) / 2) < 1e-6 && Math.abs(rate[k - 1] * NW[k - 1] + rate[k] * NP[k]) < 1e-9 && Math.abs(((fa + fb) % 1) - 0.5) < 1e-6, "underdesk: gear mesh", k);
        }
        const rpOf = (n) => (M * n) / 2;
        const arbors = [], cs = [];
        const gp = (geo, cap, side) => splitSides(geo, cap, side).map(([q, i]) => [planarUV(prep(q), 0, 1 / 0.32, 0.5), i]);
        const disc = (r, y0, d, cap = 0, side = 1) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU, false); return gp(xslab(s, y0, d), cap, side); };
        const addArbor = (parts, p, ph, rt) => { const m = new THREE.Mesh(mergeBy(parts, 3), [mGear, mPol, mSnail]); m.position.set(p[0], 0, p[1]); m.userData.keep = true; g.add(m); arbors.push({ m, ph, rt }); };
        const whl = (n, y0, d, sp, rim, hub, hole, m = M) => bslab(gearOutline(n, (m * n) / 2, sp, rim, hub, hole, 0.5, m), y0, d, 0.0005);
        const hubTop = (k) => Y + Math.max(HW[k] + 0.0028, HP[k] + 0.0056) + 0.0016;
        for (let k = 0; k <= LAST; k++) {
            const parts = [], hw = HW[k], hp = HP[k];
            if (k === 0) {
                parts.push(...gp(whl(NW[0], Y + hw, 0.0036, 0, 0, 0, 0.012), 2, 1));
                if (due())
                    yield;
                parts.push(...gp(xslab((() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.118, 0, TAU, false); for (let w = 0; w < 3; w++) {
                    const q = new THREE.Path(), a0 = (w / 3) * TAU + 0.22, a1 = ((w + 1) / 3) * TAU - 0.22;
                    for (let i = 0; i <= 10; i++) {
                        const t = a0 + ((a1 - a0) * i) / 10;
                        i ? q.lineTo(Math.cos(t) * 0.094, Math.sin(t) * 0.094) : q.moveTo(Math.cos(t) * 0.094, Math.sin(t) * 0.094);
                    }
                    for (let i = 10; i >= 0; i--) {
                        const t = a0 + ((a1 - a0) * i) / 10;
                        q.lineTo(Math.cos(t) * 0.07, Math.sin(t) * 0.07);
                    }
                    sh.holes.push(q);
                } return sh; })(), Y + hw + 0.0036, 0.0016), 2, 1), [coil(0.02, 0.098, 9, 0.0009, 0.0016, Y + hw + 0.0036), 1], [new THREE.TorusGeometry(0.1, 0.0014, 6, 96).rotateX(Math.PI / 2).translate(0, Y + hw + 0.0054, 0), 1], [cyl(0.02, 0.012, Y + hw + 0.0036, 24), 1]);
            }
            else if (k < LAST) {
                parts.push(...gp(whl(NW[k], Y + hw, 0.0028, 5, 0.008, 0.03, 0), 0, 1));
                if (due())
                    yield;
                parts.push(...gp(whl(NP[k], Y + hp, 0.0056, 0, 0, 0, 0.007), 1, 1), [cyl(0.004, 0.027, Y + 0.003, 10), 1], ...disc(0.02, Y + Math.min(hw, hp) + 0.0028, 0.0028, 1, 1));
            }
            else { // escape wheel: 18 long hooked teeth, five slender spokes
                const r = 0.05, N = NW[LAST], sh = new THREE.Shape();
                for (let i = 0; i < N; i++) {
                    const a = (i / N) * TAU, d = TAU / N;
                    [[0.62, 0], [1.0, 0.28], [0.96, 0.36], [0.64, 0.95]].forEach(([f, o], j) => { const x = Math.cos(a + o * d) * r * f, y = Math.sin(a + o * d) * r * f; i === 0 && j === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y); });
                }
                for (let s = 0; s < 5; s++) {
                    const h = new THREE.Path(), a0 = (s / 5) * TAU + 0.2, a1 = ((s + 1) / 5) * TAU - 0.2;
                    for (let q = 0; q <= 8; q++) {
                        const t = a0 + ((a1 - a0) * q) / 8;
                        q ? h.lineTo(Math.cos(t) * 0.027, Math.sin(t) * 0.027) : h.moveTo(Math.cos(t) * 0.027, Math.sin(t) * 0.027);
                    }
                    for (let q = 8; q >= 0; q--) {
                        const t = a0 + ((a1 - a0) * q) / 8;
                        h.lineTo(Math.cos(t) * 0.0125, Math.sin(t) * 0.0125);
                    }
                    sh.holes.push(h);
                }
                parts.push(...gp(bslab(sh, Y + hw, 0.0028, 0.0005), 0, 1));
                if (due())
                    yield;
                parts.push(...gp(whl(NP[LAST], Y + hp, 0.0056, 0, 0, 0, 0.006), 1, 1), [cyl(0.004, 0.027, Y + 0.003, 10), 1], ...disc(0.013, Y + hw + 0.0028, 0.0016, 1, 1));
            }
            addArbor(parts, A[k], phase[k], rate[k]);
            if (due())
                yield;
            if (k === 0) { /* ratchet cap carries it */ }
            else if (k === 1 || k === 3 || k === 5)
                cs.push({ p: A[k], y: TOP0, ruby: true, s: 1 });
            else
                cs.push({ p: A[k], y: hubTop(k), ruby: true, s: 1 });
        }
        // ratchet wheel (fine saw teeth) with its click and click spring, static on top of the barrel
        {
            const R = 0.058, N = 56, sh = new THREE.Shape();
            for (let i = 0; i < N; i++) {
                const a = (i / N) * TAU, d = TAU / N;
                [[0.9, 0], [1.0, 0.1], [0.9, 0.96]].forEach(([f, o], j) => { const x = Math.cos(a + o * d) * R * f, y = Math.sin(a + o * d) * R * f; i === 0 && j === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y); });
            }
            const h = new THREE.Path();
            h.absarc(0, 0, 0.012, 0, TAU, true);
            sh.holes.push(h);
            for (let s = 0; s < 5; s++) {
                const q = new THREE.Path(), a0 = (s / 5) * TAU + 0.22, a1 = ((s + 1) / 5) * TAU - 0.22;
                for (let i = 0; i <= 8; i++) {
                    const t = a0 + ((a1 - a0) * i) / 8;
                    i ? q.lineTo(Math.cos(t) * 0.042, Math.sin(t) * 0.042) : q.moveTo(Math.cos(t) * 0.042, Math.sin(t) * 0.042);
                }
                for (let i = 8; i >= 0; i--) {
                    const t = a0 + ((a1 - a0) * i) / 8;
                    q.lineTo(Math.cos(t) * 0.022, Math.sin(t) * 0.022);
                }
                sh.holes.push(q);
            }
            const pawl = new THREE.Shape();
            [[0.079, 0.05], [0.087, 0.045], [0.06, 0.016], [0.051, 0.021]].forEach(([x, y], i) => (i ? pawl.lineTo(x, y) : pawl.moveTo(x, y)));
            const sp = [], spr = new THREE.Shape();
            for (let i = 0; i <= 12; i++) {
                const t = i / 12, x = (1 - t) * (1 - t) * 0.087 + 2 * t * (1 - t) * 0.135 + t * t * 0.125, y = (1 - t) * (1 - t) * 0.047 + 2 * t * (1 - t) * 0.085 + t * t * 0.01;
                sp.push([x, y]);
            }
            sp.forEach(([x, y]) => spr.lineTo(x, y + 0.0011));
            [...sp].reverse().forEach(([x, y]) => spr.lineTo(x, y - 0.0011));
            const pv = new THREE.Shape();
            pv.absarc(0.083, 0.0475, 0.0055, 0, TAU, false);
            const parts = [...gp(bslab(sh, Y + LT, 0.0035, 0.0005), 0, 1), [cyl(0.02, 0.005, Y + LT, 24), 1], ...splitSides(xslab(pawl, Y + LT, 0.0035), 1, 1), ...splitSides(xslab(spr, Y + LT, 0.0022), 1, 1), ...splitSides(xslab(pv, Y + LT, 0.0045), 1, 1)];
            const m = new THREE.Mesh(mergeBy(parts, 2), [mGear, mPol]);
            m.position.set(A[0][0], 0, A[0][1]);
            m.userData.keep = true;
            g.add(m);
            cs.push({ p: A[0], y: Y + LT + 0.005 + 0.0016, ruby: true, s: 1 });
        }
        // crown wheel and winding wheel pair (upper window), turning slowly
        {
            const M2 = 0.0026, N1 = 70, N2 = 58, C1 = [0.28, -0.2], d = (M2 * (N1 + N2)) / 2, C2 = [C1[0] + Math.cos(0.1) * d, C1[1] + Math.sin(0.1) * d], p1 = 0.4, p2 = meshPh(C1, p1, N1, C2, N2);
            for (const [n, c, ph, rt] of [[N1, C1, p1, 0.12], [N2, C2, p2, -0.12 * N1 / N2]]) {
                addArbor([...gp(whl(n, Y + LB, 0.0028, 5, 0.007, 0.024, 0, M2), 0, 1), ...disc(0.016, Y + LB + 0.0028, 0.0016, 1, 1), [cyl(0.004, 0.02, Y + 0.003, 10), 1]], c, ph, rt);
                cs.push({ p: c, y: Y + LB + 0.0044 + 0.0016, ruby: true, s: 1 });
            }
            crown = [C1, C2];
        }
        // r14b: a three-wheel winding/setting train in the open lower-left (meshed, spoked, jewelled), turning very slowly
        const M3 = 0.0026, N3a = 52, N3b = 44, N3c = 34, E1 = [-1.0, 0.02], E2 = [E1[0] + Math.cos(1.45) * (M3 * (N3a + N3b)) / 2, E1[1] + Math.sin(1.45) * (M3 * (N3a + N3b)) / 2], E3 = [E2[0] + Math.cos(0.35) * (M3 * (N3b + N3c)) / 2, E2[1] + Math.sin(0.35) * (M3 * (N3b + N3c)) / 2];
        {
            const q1 = 0.7, q2 = meshPh(E1, q1, N3a, E2, N3b), q3 = meshPh(E2, q2, N3b, E3, N3c);
            for (const [n, c, ph, rt] of [[N3a, E1, q1, 0.09], [N3b, E2, q2, -0.09 * N3a / N3b], [N3c, E3, q3, 0.09 * N3a / N3c]]) {
                addArbor([...gp(whl(n, Y + LB, 0.0028, 5, 0.006, 0.02, 0, M3), 0, 1), ...disc(0.014, Y + LB + 0.0028, 0.0016, 1, 1), [cyl(0.004, 0.02, Y + 0.003, 10), 1]], c, ph, rt);
                cs.push({ p: c, y: Y + LB + 0.0044 + 0.0016, ruby: true, s: 0.9 });
            }
        }
        if (due())
            yield;
        // ---------- pallet fork (short, between balance and escape wheel) and balance ----------
        const fork = (() => {
            const sh = new THREE.Shape(), pa = (34 * Math.PI) / 180, pt = (s) => [0.098 + Math.cos(Math.PI + s * pa) * 0.048, Math.sin(Math.PI + s * pa) * 0.048];
            const P1 = pt(1), P2 = pt(-1), w = 0.0038;
            const arm = (P) => { const l = Math.hypot(P[0], P[1]), nx = -P[1] / l, ny = P[0] / l; return [[nx * w, ny * w], [P[0] + nx * w * 0.6, P[1] + ny * w * 0.6], [P[0] - nx * w * 0.6, P[1] - ny * w * 0.6], [-nx * w, -ny * w]]; };
            const a1 = arm(P1), a2 = arm(P2);
            sh.moveTo(a1[0][0], a1[0][1]);
            sh.lineTo(a1[1][0], a1[1][1]);
            sh.lineTo(a1[2][0], a1[2][1]);
            sh.lineTo(a1[3][0], a1[3][1]);
            sh.lineTo(-0.03, -0.0042);
            sh.lineTo(-0.042, 0);
            sh.lineTo(-0.03, 0.0042);
            sh.lineTo(a2[0][0], a2[0][1]);
            sh.lineTo(a2[1][0], a2[1][1]);
            sh.lineTo(a2[2][0], a2[2][1]);
            sh.lineTo(a2[3][0], a2[3][1]);
            sh.lineTo(0.0, 0.0);
            const hub = new THREE.Shape();
            hub.absarc(0, 0, 0.0085, 0, TAU, false);
            return { geo: [xslab(sh, Y + HW[LAST], 0.0028), xslab(hub, Y + HW[LAST], 0.0046), cyl(0.004, 0.026, Y + 0.003, 10)], P1, P2 };
        })();
        const forkM = new THREE.Mesh(mergeBy([...splitSides(fork.geo[0], 1, 1), ...splitSides(fork.geo[1], 1, 1), [fork.geo[2], 1]], 2), [mGear, mPol]);
        forkM.scale.set(SF, 1, SF);
        forkM.position.set(Fp[0], 0, Fp[1]);
        forkM.userData.keep = true;
        g.add(forkM);
        if (due())
            yield;
        const forkBase = Math.atan2(A[LAST][1] - Fp[1], A[LAST][0] - Fp[0]);
        cs.push({ p: Fp, y: Y + HW[LAST] + 0.0046 + 0.0016, ruby: true, s: 0.8 });
        const bal = (() => {
            const parts = [], ring = new THREE.Shape();
            ring.absarc(0, 0, 0.066, 0, TAU, false);
            const h = new THREE.Path();
            h.absarc(0, 0, 0.0575, 0, TAU, true);
            ring.holes.push(h);
            parts.push(...splitSides(bslab(ring, Y + 0.016, 0.005, 0.0007), 1, 1));
            {
                const a = 0.5, c = Math.cos(a), sn2 = Math.sin(a), w = 0.0032, L = 0.062, s = new THREE.Shape();
                s.moveTo(c * L - sn2 * w, sn2 * L + c * w);
                s.lineTo(-c * L - sn2 * w, -sn2 * L + c * w);
                s.lineTo(-c * L + sn2 * w, -sn2 * L - c * w);
                s.lineTo(c * L + sn2 * w, sn2 * L - c * w);
                parts.push(...splitSides(xslab(s, Y + 0.0165, 0.0026), 1, 1));
            }
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * TAU + 0.2;
                parts.push([cyl(0.0032, 0.0062, Y + 0.0165, 12).translate(Math.cos(a) * 0.0618, 0, Math.sin(a) * 0.0618), 1]);
            }
            parts.push([cyl(0.0075, 0.0036, Y + 0.0165, 16), 1], [cyl(0.004, 0.03, Y + 0.003, 10), 1]);
            const m = new THREE.Mesh(mergeBy(parts, 2), [mGear, mPol]);
            m.scale.set(KB, 1, KB);
            m.position.set(Bp[0], 0, Bp[1]);
            m.userData.keep = true;
            g.add(m);
            return m;
        })();
        const spiral = (() => {
            const T = 12, S = 40, n = T * S + 1, pos = new Float32Array(n * 2 * 3), idx = [];
            for (let i = 0; i < n - 1; i++) {
                const a = i * 2;
                idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            geo.setIndex(idx);
            {
                const nm = new Float32Array(n * 6);
                for (let i = 1; i < nm.length; i += 3)
                    nm[i] = 1;
                geo.setAttribute("normal", new THREE.BufferAttribute(nm, 3));
            }
            const mat = new THREE.MeshPhysicalMaterial({ ...common, color: 0xb4bbc1, roughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 1.4, emissive: 0x101316 });
            mats.push(mat);
            const m = new THREE.Mesh(geo, mat);
            m.frustumCulled = false;
            m.userData.keep = true;
            m.scale.set(KB, 1, KB);
            m.position.set(Bp[0], Y + 0.0235, Bp[1]);
            g.add(m);
            return { n, T, set(al) { const P = geo.attributes.position, br = 1 + 0.05 * (al / 4.7); for (let i = 0; i < n; i++) {
                    const u = i / (n - 1), r = (0.009 + 0.047 * u) * br, th = u * T * TAU + 0.4 + al * (1 - u), rw = 0.0006 / KB * 1.4;
                    P.setXYZ(i * 2, Math.cos(th) * (r - rw), 0, Math.sin(th) * (r - rw));
                    P.setXYZ(i * 2 + 1, Math.cos(th) * (r + rw), 0, Math.sin(th) * (r + rw));
                } P.needsUpdate = true; } };
        })();
        spiral.set(0);
        if (due())
            yield;
        // ---------- plate, floor ----------
        const plateSrc = bslab(rrect(2.5, 0.92, 0.06), Y, 0.003, 0.0012);
        const plate = new THREE.Mesh(mergeBy(splitSides(plateSrc, 0, 1).map(([a, i]) => [planarUV(prep(a), 0, 1), i]), 2), [mPlate, mPol]);
        plate.receiveShadow = true;
        plate.userData.keep = true;
        g.add(plate);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 0.98).rotateX(-Math.PI / 2).translate(0, Y, 0), mFloor);
        floor.receiveShadow = true;
        floor.userData.keep = true;
        g.add(floor);
        // ---------- bridges: iso-contours of S-curve cut fields, windows as holes ----------
        const mEF = [(A[LAST][0] + Fp[0]) / 2, (A[LAST][1] + Fp[1]) / 2];
        const wR = (k) => (M * NW[k]) / 2 + 0.012;
        const wins = [
            (x, z) => sdCap(x, z, Bp, 0.15, mEF, 0.09), (x, z) => Math.hypot(x - A[0][0], z - A[0][1]) - 0.172,
            (x, z) => Math.hypot(x - A[2][0], z - A[2][1]) - wR(2), (x, z) => Math.hypot(x - A[4][0], z - A[4][1]) - wR(4),
            (x, z) => sdCap(x, z, crown[0], 0.105, crown[1], 0.09), (x, z) => Math.min(sdCap(x, z, E1, (M3 * N3a) / 2 + 0.012, E2, (M3 * N3b) / 2 + 0.012), sdCap(x, z, E2, (M3 * N3b) / 2 + 0.012, E3, (M3 * N3c) / 2 + 0.012)),
        ];
        const winD = (x, z) => Math.min(...wins.map((w) => w(x, z)));
        const x1 = (mEF[0] + 0.09 + A[4][0] - wR(4)) / 2, x2 = (A[4][0] + wR(4) + A[2][0] - wR(2)) / 2; // cuts run between the windows
        const V1 = (z) => x1 - 0.12 * sstep(0.22, -0.2, z);
        const V2c = (z) => x2 - 0.15 * sstep(0.22, -0.2, z);
        const HR = (x) => 0.045 - 0.1 * sstep(0.1, 0.5, x);
        const HL = (x) => -0.1 + 0.12 * sstep(-1.15, -0.45, x);
        const dom = (x, z) => -sdBox(x, z, 1.215, 0.425, 0.05);
        const FL = (x) => 0.255 + 1.2 * sstep(-0.74, -0.7, x); // separates the engraved bridge from the train bridge
        const cuts = [vcut(-1, V1), vcut(1, V1), vcut(-1, V2c), vcut(1, V2c), hcut(-1, HL), hcut(1, HL), hcut(-1, HR), hcut(1, HR), vcut(-1, () => -0.62), vcut(1, () => -0.62), hcut(-1, FL), hcut(1, FL)];
        const mk = (ia) => (x, z) => { let v = smin(dom(x, z), winD(x, z), 0.02); for (const i of ia)
            v = smin(v, cuts[i](x, z), 0.02); return v; };
        const regions = [mk([0, 4, 8]), mk([0, 4, 9]), mk([0, 5, 10]), mk([0, 5, 11]), mk([1, 2]), mk([3, 6]), mk([3, 7])];
        const gAny = (x, z) => Math.max(...regions.map((r) => r(x, z)));
        const X = [-1.26, 1.26], Z = [-0.47, 0.47], TOP = Y + HB + BT;
        const bridgeParts = [], regLoops = [];
        for (const f of regions) {
            const [loops, ...lines] = yield* contours(f, [0.007, 0.0135, 0.0185], X, Z, 0.003, [0.0001, 0.00012, 0.00012], due);
            if (!loops.length)
                continue;
            regLoops.push(loops);
            const bg = bslab(toShape(loops), Y + HB, BT, 0.003);
            for (const [pg, mi] of splitSides(bg, 0, 1))
                bridgeParts.push([planarUV(prep(pg), 0.2, 1 / 0.0065), mi]);
            for (const ll of lines)
                for (const l of ll)
                    bridgeParts.push([lineStrip(l, 0.0011, TOP + 0.0003), 2]);
            if (due())
                yield;
        }
        // slender curved balance cock: foot on the left bridge, boss over the balance staff
        const ck = [[Bp[0] - 0.27, Bp[1] - 0.2], [Bp[0] - 0.15, Bp[1] - 0.215], [Bp[0] - 0.05, Bp[1] - 0.12], [Bp[0], Bp[1]]];
        const ckCurve = new THREE.CatmullRomCurve3(ck.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), cp = ckCurve.getPoints(40);
        const ckD = (x, z) => { let d = 1e9; for (let i = 0; i < cp.length - 1; i++) {
            const u = i / (cp.length - 1);
            d = Math.min(d, sdCap(x, z, [cp[i].x, cp[i].z], 0.009 - 0.003 * u, [cp[i + 1].x, cp[i + 1].z], 0.009 - 0.003 * (u + 0.025)));
        } return d; };
        const ckF = (x, z) => -smin(smin(ckD(x, z), Math.hypot(x - ck[0][0], z - ck[0][1]) - 0.032, 0.015), Math.hypot(x - Bp[0], z - Bp[1]) - 0.03, 0.015);
        {
            const ls = (yield* contours(ckF, [0], [Bp[0] - 0.4, Bp[0] + 0.08], [Bp[1] - 0.3, Bp[1] + 0.05], 0.002, [0.00008], due))[0];
            if (ls.length) {
                const cg = bslab(toShape(ls), Y + HC, 0.0065, 0.002);
                for (const [pg, mi] of splitSides(cg, 0, 1))
                    bridgeParts.push([planarUV(prep(pg), 0.2, 1 / 0.0065), mi]);
            }
        }
        if (due())
            yield;
        const bridges = new THREE.Mesh(mergeBy(bridgeParts, 3), [mBridge, mPol, mLine]);
        bridges.castShadow = bridges.receiveShadow = true;
        bridges.userData.keep = true;
        g.add(bridges);
        { // r14: real engraving: letters recessed (normal map from a blurred mask), filled dark; serif caps
            const W = 1024 * K, H = 256 * K, mk = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return [cv, cv.getContext("2d", { willReadFrequently: true })]; };
            const [mc, c] = mk();
            c.fillStyle = "#000";
            c.fillRect(0, 0, W, H);
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillStyle = "#fff";
            const put = (t, fit, y) => { let px = 80; for (let i = 0; i < 2; i++) {
                c.font = `600 ${px}px Georgia, "Times New Roman", serif`;
                c.letterSpacing = `${px * 0.12}px`;
                px = (px * fit * W) / c.measureText(t).width;
            } c.fillText(t, W / 2 + px * 0.06, y); }; // sized to fill the plate
            put("WILSON PATRO", 0.82, 82 * H / 256);
            put("LEAD SOFTWARE ENGINEER", 0.78, 182 * H / 256);
            yield;
            const [bc, b] = mk();
            b.filter = `blur(${1.5 * H / 256}px)`;
            b.drawImage(mc, 0, 0);
            const m0 = c.getImageData(0, 0, W, H).data, m1 = b.getImageData(0, 0, W, H).data;
            const hf = new Float32Array(W * H), rf = new Float32Array(W * H), [cc, cx] = mk(), im = cx.createImageData(W, H);
            yield;
            for (let i = 0; i < W * H; i++) {
                if ((i & 16383) === 16383 && due())
                    yield;
                hf[i] = -m1[i * 4] / 255 * 5;
                rf[i] = 0.4;
                const d = Math.max(m0[i * 4], m1[i * 4] > 8 ? 255 : 0) / 255;
                im.data[i * 4] = 8;
                im.data[i * 4 + 1] = 10;
                im.data[i * 4 + 2] = 12;
                im.data[i * 4 + 3] = m1[i * 4] > 8 ? Math.min(255, m1[i * 4] * 3) : 0;
                void d;
            }
            cx.putImageData(im, 0, 0);
            void bc;
            yield;
            yield;
            const en = yield* maps(W, H, hf, rf, 1.0, true, due), tt = new THREE.CanvasTexture(cc);
            tt.colorSpace = THREE.SRGBColorSpace;
            tt.anisotropy = 16;
            tex.push(tt, en.nrm);
            const em = new THREE.MeshPhysicalMaterial({ ...common, map: tt, color: 0xffffff, normalMap: en.nrm, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.4, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
            mats.push(em);
            const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.115).rotateX(-Math.PI / 2).translate(-0.945, TOP + 0.0004, 0.337), em);
            tm.renderOrder = 1;
            tm.userData.keep = true;
            g.add(tm);
        }
        yield;
        { // baked contact shadow: one canvas on the plate's albedo (bridge outlines and wheel footprints, blurred, offset away from the key light)
            const W = 1024 * K, H = 384 * K, cv = document.createElement("canvas");
            cv.width = W;
            cv.height = H;
            const c = cv.getContext("2d", { willReadFrequently: true });
            c.fillStyle = "#fff";
            c.fillRect(0, 0, W, H);
            const px = (x) => ((x + 1.28) / 2.56) * W, pz = (z) => (0.5 - z / 0.98) * H, sc = W / 2.56;
            c.shadowColor = "#000";
            c.shadowOffsetX = 5 * K;
            c.shadowOffsetY = -4 * K;
            c.fillStyle = "#000";
            c.shadowBlur = 9 * K;
            c.globalAlpha = 0.3;
            for (const [p, r] of [...A.map((a, k) => [a, rpOf(NW[k]) + M]), [Bp, 0.1], [crown[0], 0.095], [crown[1], 0.08]]) {
                c.beginPath();
                c.arc(px(p[0]), pz(p[1]), r * sc, 0, TAU);
                c.fill();
            }
            yield;
            c.shadowBlur = 14 * K;
            c.globalAlpha = 0.45;
            for (const loops of regLoops) {
                c.beginPath();
                for (const l of loops)
                    l.forEach(([x, z], i) => (i ? c.lineTo(px(x), pz(z)) : c.moveTo(px(x), pz(z))));
                c.closePath();
                c.fill("evenodd");
            }
            const ao = new THREE.CanvasTexture(cv);
            ao.colorSpace = THREE.SRGBColorSpace;
            ao.repeat.set(1 / 2.56, 1 / 0.98);
            ao.offset.set(0.5, 0.5);
            ao.anisotropy = 4;
            mPlate.map = ao;
            mFloor.map = null;
            tex.push(ao);
        }
        // ---------- screws, countersinks, rubies (instanced) ----------
        const rr = rng(5);
        cs.push({ p: Bp, y: Y + HC + 0.0065, ruby: true, s: 1.1 });
        for (const p of [[-1.14, -0.34], [-1.14, 0.34], [1.14, -0.34], [1.14, 0.34], [x1 + 0.0, -0.38], [x1, 0.38], [x2, -0.38], [x2 + 0.0, 0.38], [0.62, 0.38], [-0.62, -0.38], [-1.12, -0.35], [-0.66, -0.34], [-0.66, -0.2], [-1.14, 0.0]])
            if (gAny(p[0], p[1]) > 0.02)
                cs.push({ p, y: TOP, ruby: false, s: 1 });
        const ringG = prep(new THREE.LatheGeometry([[0.0, 0.0006], [0.0105, 0.0006], [0.0128, 0.0016], [0.0152, 0.0003], [0.0153, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 36));
        const sg = (() => {
            const prof = [[0, 0.0013], [0.0055, 0.0012], [0.0073, 0.0004], [0.0073, 0]].map(([r, y]) => new THREE.Vector2(r, y));
            const hh = prep(new THREE.LatheGeometry(prof, 20)), slot = prep(new THREE.BoxGeometry(0.0125, 0.0006, 0.0016).translate(0, 0.0013, 0));
            const col = (geo, v) => { geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(v), 3)); return geo; };
            col(hh, 1.0);
            col(slot, 0.02);
            return mergeGeometries([hh, slot]);
        })();
        const gem = (() => {
            const gg = prep(new THREE.LatheGeometry([[0, 0.0001], [0.0062, 0.0001], [0.0064, 0.0006], [0.006, 0.0013], [0.0048, 0.002], [0.003, 0.0025], [0, 0.0027]].map(([r, y]) => new THREE.Vector2(r, y)), 20)), P = gg.attributes.position, c = new Float32Array(P.count * 3);
            for (let i = 0; i < P.count; i++) {
                const r = Math.hypot(P.getX(i), P.getZ(i)), y = P.getY(i), ring = Math.exp(-Math.pow((r - 0.0055) / 0.0012, 2)) * (y < 0.0016 ? 1 : 0.4), k = 0.1 + 0.25 * (1 - y / 0.0027);
                c[i * 3] = k + 0.7 * ring;
                c[i * 3 + 1] = 0.01 + 0.04 * ring;
                c[i * 3 + 2] = 0.02 + 0.05 * ring;
            }
            gg.setAttribute("color", new THREE.BufferAttribute(c, 3));
            return gg;
        })();
        const nS0 = cs.filter((c) => !c.ruby).length, nS = nS0 + 3 * cs.filter((c) => c.ruby).length, nR = cs.filter((c) => c.ruby).length, nJ = nR + 3;
        const ringM = new THREE.InstancedMesh(ringG, mPol, cs.length), screwM = new THREE.InstancedMesh(sg, mScrew, nS), gemM = new THREE.InstancedMesh(gem, mRuby, nJ);
        const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3();
        let si = 0, gi = 0;
        cs.forEach((c, i) => {
            const rs = c.ruby ? 1.62 * c.s : 2.2;
            mm.compose(v3.set(c.p[0], c.y + 0.0001, c.p[1]), q.identity(), new THREE.Vector3(rs, 1, rs));
            ringM.setMatrixAt(i, mm);
            if (c.ruby) {
                const gs = 2.0 * c.s;
                mm.compose(v3.set(c.p[0], c.y + 0.0008, c.p[1]), q.identity(), new THREE.Vector3(gs, gs, gs));
                gemM.setMatrixAt(gi++, mm);
            }
            else {
                q.setFromEuler(e.set(0, rr() * TAU, 0));
                mm.compose(v3.set(c.p[0], c.y + 0.0006, c.p[1]), q, new THREE.Vector3(2.4, 1, 2.4));
                screwM.setMatrixAt(si++, mm);
            }
        });
        cs.forEach((c) => { if (!c.ruby)
            return; const a0 = rr() * TAU; for (let k = 0; k < 3; k++) {
            const a = a0 + (k * TAU) / 3, rs = 0.0215 * c.s;
            q.setFromEuler(e.set(0, rr() * TAU, 0));
            mm.compose(v3.set(c.p[0] + Math.cos(a) * rs, c.y + 0.0003, c.p[1] + Math.sin(a) * rs), q, new THREE.Vector3(0.6, 1, 0.6));
            screwM.setMatrixAt(si++, mm);
        } });
        const gemSet = (i, x, y, z, s) => { mm.compose(v3.set(x, y, z), q.identity(), new THREE.Vector3(s, s, s)); gemM.setMatrixAt(i, mm); };
        const nj0 = gi;
        for (const m of [ringM, screwM, gemM]) {
            m.receiveShadow = true;
            m.userData.keep = true;
            g.add(m);
        }
        const stepE = (t) => { const h = t * 6, k = Math.floor(h), f = h - k; return (k + sstep(0.0, 0.3, f)) * (TAU / NW[LAST]) * 0.5; };
        impl = (t) => {
            const dr = t * TAU / 26;
            for (const m of mats) {
                m.envMapRotation.y = dr;
                m.envMapRotation.x = 0.35 * Math.sin(dr * 0.5);
            }
            sun.intensity = (0.62 + 0.12 * Math.sin(dr)) * lvl; // 26 s drift: reflections travel across the bridges
            const s = stepE(t), ba = 4.7 * Math.sin(t * TAU * 3), fsw = 0.085 * (sstep(-0.16, 0.16, Math.sin(t * TAU * 3 + 0.2)) * 2 - 1);
            arbors.forEach((a) => { a.m.rotation.y = -(a.ph + a.rt * s); });
            forkM.rotation.y = -(forkBase + fsw);
            bal.rotation.y = -ba;
            spiral.set(ba);
            const ca = Math.cos(forkBase + fsw), sa = Math.sin(forkBase + fsw), rot = (P) => [Fp[0] + (P[0] * ca - P[1] * sa) * SF, Fp[1] + (P[0] * sa + P[1] * ca) * SF];
            const p1 = rot(fork.P1), p2 = rot(fork.P2);
            gemSet(nj0, p1[0], Y + HW[LAST] + 0.0062, p1[1], 1.0);
            gemSet(nj0 + 1, p2[0], Y + HW[LAST] + 0.0062, p2[1], 1.0);
            const ia = -ba + 0.9;
            gemSet(nj0 + 2, Bp[0] + Math.cos(ia) * 0.012 * KB, Y + 0.0207, Bp[1] + Math.sin(ia) * 0.012 * KB, 1.0);
            gemM.instanceMatrix.needsUpdate = true;
        };
        ruby = mRuby;
    }
    const it = gen();
    const apply = () => { const v = lvl > 0.01; if (v && !on)
        sun.shadow.needsUpdate = true; /* only bridges cast and they never move: one shadow render when it appears, not one per frame */ /* only bridges cast and they never move: one shadow render when it appears, not one per frame */ on = v; g.visible = v; sun.shadow.autoUpdate = false; sun.intensity = 0.62 * lvl; if (ruby)
        ruby.emissiveIntensity = 0.5 + 0.5 * lvl; };
    return {
        group: g, tex, stats: {}, sun,
        build(ms) { if (done)
            return true; deadline = performance.now() + ms; if (it.next().done) {
            done = true;
            if (on)
                sun.shadow.needsUpdate = true;
            apply();
        } return done; },
        setLevel(l) { lvl = l; apply(); },
        update(t) { if (g.visible && impl)
            impl(t); },
    };
}
