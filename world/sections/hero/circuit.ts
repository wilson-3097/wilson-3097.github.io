// Designed circuitry for canvas textures: parallel trace bundles with 45 degree corners, fan-outs to pad rows,
// clear zones, a low-contrast ground hatch, vias. Units are metres; the caller sets the canvas transform.
export type Pt = [number, number];
export interface Pal { bg: string; hatch: string; trace: string; hi: string; pad: string; silk: string; groove?: string }
export interface Bundle { pts: Pt[]; n: number; hi?: boolean; fan?: "start" | "end" | "both"; pitch?: number; padPitch?: number; chamfer?: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface Chip { x: number; y: number; w: number; h: number; kind: "qfp" | "bga" | "sot" }
export interface Spec {
  x0: number; y0: number; w: number; h: number; // extent
  laneW: number; pitch: number; hatchStep: number; clear: number;
  zones: Rect[]; // component footprints: cleared of hatch and traces, outlined
  bundles: Bundle[]; chips: Chip[];
  vias: Pt[]; bigPads: Pt[];
  rings?: { x: number; y: number; r: number[] }[]; // concentric machining marks
  groove?: Pt[]; // engraved channel (centre line, already chamfered)
}

export const rng = (seed: number): (() => number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function chamf(P: Pt[], c: number): Pt[] {
  const out: Pt[] = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], d = P[i + 1];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(d[0] - b[0], d[1] - b[1]), cc = Math.min(c, l1 / 2, l2 / 2);
    out.push([b[0] + ((a[0] - b[0]) / l1) * cc, b[1] + ((a[1] - b[1]) / l1) * cc], [b[0] + ((d[0] - b[0]) / l2) * cc, b[1] + ((d[1] - b[1]) / l2) * cc]);
  }
  out.push(P[P.length - 1]);
  return out;
}

export function offs(P: Pt[], d: number): Pt[] {
  const nrm = (a: Pt, b: Pt): Pt => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  return P.map((p, i) => {
    const n2 = i < P.length - 1 ? nrm(p, P[i + 1]) : nrm(P[i - 1], p), n1 = i > 0 ? nrm(P[i - 1], p) : n2;
    const k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [p[0] + ((n1[0] + n2[0]) / k) * d, p[1] + ((n1[1] + n2[1]) / k) * d] as Pt;
  });
}

// equal arc-length resampling, so a shader that steps uniformly per segment moves at constant speed
export function resample(P: Pt[], n: number): Pt[] {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const out: Pt[] = []; let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (k / (n - 1)) * L[L.length - 1];
    while (j < P.length - 2 && L[j + 1] < s) j++;
    const t = (s - L[j]) / ((L[j + 1] - L[j]) || 1);
    out.push([P[j][0] + (P[j + 1][0] - P[j][0]) * t, P[j][1] + (P[j + 1][1] - P[j][1]) * t]);
  }
  return out;
}

interface Lane { pts: Pt[]; hi: boolean; pads: Pt[] }
function lanes(b: Bundle, s: Spec): Lane[] {
  const pitch = b.pitch ?? s.pitch, pp = b.padPitch ?? pitch * 2, base = chamf(b.pts, b.chamfer ?? 0.03), res: Lane[] = [];
  const fanEnd = (pts: Pt[], c: number, pads: Pt[]): Pt[] => { // 45 degree jog from bundle pitch to pad pitch, pad row aligned
    const a = pts[pts.length - 2], z = pts[pts.length - 1], l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, d: Pt = [(z[0] - a[0]) / l, (z[1] - a[1]) / l], nn: Pt = [-d[1], d[0]];
    const dl = c * (pp - pitch), mx = ((b.n - 1) / 2) * (pp - pitch);
    const q1: Pt = [z[0] + d[0] * 0.008, z[1] + d[1] * 0.008], q2: Pt = [q1[0] + d[0] * Math.abs(dl) + nn[0] * dl, q1[1] + d[1] * Math.abs(dl) + nn[1] * dl];
    const rest = mx - Math.abs(dl) + 0.008, q3: Pt = [q2[0] + d[0] * rest, q2[1] + d[1] * rest];
    pads.push(q3);
    return pts.concat([q1, q2, q3]);
  };
  for (let k = 0; k < b.n; k++) {
    const c = k - (b.n - 1) / 2, pads: Pt[] = [];
    let pts = offs(base, c * pitch);
    if (b.fan === "end" || b.fan === "both") pts = fanEnd(pts, c, pads);
    if (b.fan === "start" || b.fan === "both") pts = fanEnd(pts.slice().reverse(), -c, pads).reverse();
    res.push({ pts, hi: !!b.hi, pads });
  }
  return res;
}

const line = (g: CanvasRenderingContext2D, P: Pt[]): void => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
const inflate = (r: Rect, m: number): Rect => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m });

export function draw(g: CanvasRenderingContext2D, pal: Pal, s: Spec): void {
  g.save(); g.lineJoin = "round"; g.lineCap = "butt";
  g.fillStyle = pal.bg; g.fillRect(s.x0, s.y0, s.w, s.h);
  // ground-plane hatch, very low contrast
  g.strokeStyle = pal.hatch; g.lineWidth = s.laneW * 0.55; g.beginPath();
  for (let d = -s.h; d < s.w; d += s.hatchStep) { g.moveTo(s.x0 + d, s.y0); g.lineTo(s.x0 + d + s.h, s.y0 + s.h); }
  g.stroke();
  // clear zones around components
  g.fillStyle = pal.bg;
  for (const z of s.zones) { const r = inflate(z, s.clear * 5); g.fillRect(r.x, r.y, r.w, r.h); }
  for (const c of s.chips) { const r = inflate({ x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h }, s.clear * 7); g.fillRect(r.x, r.y, r.w, r.h); }
  const all: Lane[] = s.bundles.flatMap((b) => lanes(b, s));
  if (s.groove) { g.strokeStyle = pal.bg; g.lineWidth = s.laneW * 9; line(g, s.groove); }
  g.strokeStyle = pal.bg; g.lineWidth = s.laneW + s.clear * 2; for (const l of all) line(g, l.pts);
  g.lineWidth = s.laneW;
  for (const l of all) { g.strokeStyle = l.hi ? pal.hi : pal.trace; line(g, l.pts); }
  g.fillStyle = pal.pad;
  const pr = s.laneW * 1.7;
  for (const l of all) for (const p of l.pads) g.fillRect(p[0] - pr, p[1] - pr * 0.8, pr * 2, pr * 1.6);
  if (s.groove && pal.groove) { g.strokeStyle = pal.groove; g.lineWidth = s.laneW * 0.9; line(g, offs(s.groove, s.laneW * 3.2)); line(g, offs(s.groove, -s.laneW * 3.2)); }
  // concentric machining marks
  if (s.rings) for (const r of s.rings) { g.strokeStyle = pal.silk; g.lineWidth = s.laneW * 0.5; for (const rr of r.r) { g.beginPath(); g.arc(r.x, r.y, rr, 0, 6.2832); g.stroke(); } }
  // component footprints: outline, corner brackets, pad rows along the long edges
  g.strokeStyle = pal.silk; g.lineWidth = s.laneW * 0.7;
  for (const z of s.zones) {
    g.strokeRect(z.x, z.y, z.w, z.h);
    const k = Math.min(z.w, z.h) * 0.18, m = s.clear * 4, a = inflate(z, m);
    g.lineWidth = s.laneW * 1.1;
    for (const [cx, cy, dx, dy] of [[a.x, a.y, 1, 1], [a.x + a.w, a.y, -1, 1], [a.x, a.y + a.h, 1, -1], [a.x + a.w, a.y + a.h, -1, -1]] as number[][]) { g.beginPath(); g.moveTo(cx + dx * k, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * k); g.stroke(); }
    g.lineWidth = s.laneW * 0.7;
  }
  g.fillStyle = pal.pad;
  for (const c of s.chips) {
    g.strokeStyle = pal.silk; g.lineWidth = s.laneW * 0.8; g.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
    const pp = s.laneW * 2.6, pw = s.laneW * 1.3, pl = s.laneW * 3.2;
    if (c.kind === "qfp") {
      for (let u = -c.w / 2 + pp; u < c.w / 2 - pp / 2; u += pp) { g.fillRect(c.x + u, c.y - c.h / 2 - pl, pw, pl); g.fillRect(c.x + u, c.y + c.h / 2, pw, pl); }
      for (let u = -c.h / 2 + pp; u < c.h / 2 - pp / 2; u += pp) { g.fillRect(c.x - c.w / 2 - pl, c.y + u, pl, pw); g.fillRect(c.x + c.w / 2, c.y + u, pl, pw); }
    } else if (c.kind === "bga") {
      for (let u = -c.w / 2 + pp; u < c.w / 2 - pp / 2; u += pp) for (let v = -c.h / 2 + pp; v < c.h / 2 - pp / 2; v += pp) { g.beginPath(); g.arc(c.x + u, c.y + v, pw * 0.7, 0, 6.2832); g.fill(); }
    } else { for (const sx of [-1, 1]) for (let u = -1; u <= 1; u++) g.fillRect(c.x + sx * c.w / 2 + (sx > 0 ? 0 : -pl), c.y + u * pp * 1.4 - pw / 2, pl, pw); }
    g.beginPath(); g.arc(c.x - c.w / 2 + pp, c.y - c.h / 2 + pp, pw * 0.8, 0, 6.2832); g.stroke();
  }
  // vias and larger pads with a drilled centre
  for (const p of s.vias) { g.fillStyle = pal.pad; g.beginPath(); g.arc(p[0], p[1], s.laneW * 1.6, 0, 6.2832); g.fill(); g.fillStyle = pal.bg; g.beginPath(); g.arc(p[0], p[1], s.laneW * 0.65, 0, 6.2832); g.fill(); }
  for (const p of s.bigPads) { g.fillStyle = pal.bg; g.beginPath(); g.arc(p[0], p[1], s.laneW * 6.5, 0, 6.2832); g.fill(); g.fillStyle = pal.pad; g.beginPath(); g.arc(p[0], p[1], s.laneW * 4.2, 0, 6.2832); g.fill(); g.fillStyle = pal.bg; g.beginPath(); g.arc(p[0], p[1], s.laneW * 1.8, 0, 6.2832); g.fill(); g.strokeStyle = pal.silk; g.lineWidth = s.laneW * 0.6; g.beginPath(); g.arc(p[0], p[1], s.laneW * 5.6, 0, 6.2832); g.stroke(); }
  g.restore();
}
