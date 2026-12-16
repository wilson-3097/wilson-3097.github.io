// Software windows for the sections inside the PC: real HTML in the overlay, placed from a 3D anchor so the camera fly-through is real.
// Everything animates transform/opacity only and is driven by a number 0..1 (`Part.set(u)`) or a class toggle. Build the DOM once; set() writes only what changed.
// Styles: the `.w-win` block at the end of world.css.
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ctx } from "./types.js";
export interface Win { el: HTMLElement; body: HTMLElement; replay: HTMLButtonElement }
export interface Part { el: HTMLElement; set(u: number): void }

export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** 0..1 progress of u inside [a, b] */
export const seg = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const smooth = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e;
};
const svgNS = "http://www.w3.org/2000/svg";

/** A window: slim title bar (mono path-style title, optional tag pill, Replay button) and a body. Size it yourself (width/height). */
export function createWin(o: { title: string; tag?: string; cls?: string }): Win {
  const el = h("section", "w-win" + (o.cls ? " " + o.cls : "")); el.setAttribute("role", "group"); el.setAttribute("aria-label", o.title);
  const bar = h("header", "w-win-bar"), t = h("span", "w-win-t", o.title);
  const replay = h("button", "w-win-re"); replay.type = "button"; replay.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4v5h5"/></svg><span>Replay</span>'; replay.setAttribute("aria-label", `Replay ${o.title}`);
  bar.append(t); if (o.tag) bar.append(h("span", "w-tag w-win-tag", o.tag)); bar.append(replay);
  const body = h("div", "w-win-body"); body.setAttribute("aria-hidden", "true");   // the demo is illustration; the words that matter are in the text column
  el.append(bar, body);
  return { el, body, replay };
}

// ---------- placement ----------
interface St { w: number; h: number; ro: ResizeObserver; t: string; o: number }
const ST = new WeakMap<HTMLElement, St>();
export interface PlaceOpts { rest: number; min?: number; /** extra opacity multiplier 0..1 (e.g. fade the flat window while the camera is off-axis) */ fade?: number }
/** Position `el` (a window with left:0; top:0) over a 3D anchor each frame. Scale = rest / distance (never above 1), so it arrives at exactly 1 on its stop.
 *  `camera` is a THREE.PerspectiveCamera with matrixWorldInverse and projectionMatrix current. Returns the opacity applied (0 = hidden). No layout reads after the first call. */
export function placeWin(el: HTMLElement, anchor: { x: number; y: number; z: number }, camera: any, o: PlaceOpts): number {
  let s = ST.get(el);
  if (!s) { const n: St = { w: el.offsetWidth, h: el.offsetHeight, t: "", o: -1, ro: new ResizeObserver(() => { n.w = el.offsetWidth; n.h = el.offsetHeight; n.t = ""; }) }; n.ro.observe(el); ST.set(el, n); s = n; }
  const m = camera.matrixWorldInverse.elements, P = camera.projectionMatrix.elements;
  const vx = m[0] * anchor.x + m[4] * anchor.y + m[8] * anchor.z + m[12], vy = m[1] * anchor.x + m[5] * anchor.y + m[9] * anchor.z + m[13], vz = m[2] * anchor.x + m[6] * anchor.y + m[10] * anchor.z + m[14];
  const depth = -vz, d = Math.hypot(vx, vy, vz) / o.rest;
  // fade in while approaching (1.6 to 2.6 rests away), fade out as it is passed (0.85 to 0.45)
  const op = depth < 0.1 ? 0 : (1 - smooth(1.6, 2.6, d)) * smooth(0.45, 0.85, d) * (o.fade ?? 1);
  const on = op > 0.01;
  if (Math.abs(op - s.o) > 0.004) { s.o = op; el.style.opacity = op.toFixed(3); el.style.visibility = on ? "visible" : "hidden"; }
  if (!on) return 0;
  const sc = Math.min(1, Math.max(o.min ?? 0.3, o.rest / depth));   // planar depth, so a window off the axis is still exactly 1 on its stop
  let x = (P[0] * vx / depth * 0.5 + 0.5) * innerWidth - s.w / 2, y = (-(P[5] * vy / depth) * 0.5 + 0.5) * innerHeight - s.h / 2;
  if (sc === 1) { x = Math.round(x); y = Math.round(y); }   // whole pixels at rest: sharp text
  const t = `translate3d(${x.toFixed(sc === 1 ? 0 : 1)}px,${y.toFixed(sc === 1 ? 0 : 1)}px,0) scale(${sc.toFixed(4)})`;
  if (t !== s.t) { s.t = t; el.style.transform = t; }
  return op;
}
export function unplaceWin(el: HTMLElement): void { ST.get(el)?.ro.disconnect(); ST.delete(el); }

// ---------- building blocks (each returns a Part: `el` to insert, `set(u)` with u 0..1) ----------
/** Skeleton text lines that fill one after another, left to right. `caret` adds a caret that rides the leading edge (blinks at the end when the window has .fin). */
export function bars(widths: number[], caret = false): Part {
  const el = h("div", "w-bars"), n = widths.length, f: HTMLElement[] = [], c: HTMLElement[] = [], last: number[] = widths.map(() => -1);
  widths.forEach((w) => {
    const l = h("div", "w-bar"), fl = h("i", "w-bar-f"); l.style.width = w + "%"; l.append(fl); f.push(fl);
    if (caret) { const k = h("b", "w-caret"); l.append(k); c.push(k); }
    el.append(l);
  });
  const part: Part = { el, set(u) {
    widths.forEach((_, i) => {
      const k = seg(u, i / n, (i + 1) / n); if (k === last[i]) return; last[i] = k;
      f[i].style.transform = `scaleX(${k})`;
      if (caret) { c[i].style.transform = `translateX(${(k - 1) * 100}%)`; c[i].style.opacity = k > 0 && (k < 1 || i === n - 1) ? "1" : "0"; }
    });
  } };
  part.set(0); return part;
}
/** Real text typed out: a cover slides off it with a caret on its edge. Put `live` on the caret for the red one. */
export function typed(text: string, live = false): Part {
  const el = h("span", "w-typed" + (live ? " w-live" : "")), cover = h("i", "w-typed-cover"), end = h("b", "w-caret w-typed-end"); let last = -1;
  el.append(h("span", "", text), cover, end);
  return { el, set(u) { if (u === last) return; last = u; cover.style.transform = `translateX(${u * 100}%)`; cover.style.opacity = u >= 1 ? "0" : "1"; end.style.opacity = u >= 1 ? "1" : "0"; } };
}
/** A list of rows (status dot + skeleton bar) that appear one by one. `widths` per row. Rows get `.on`. */
export function rows(widths: number[]): Part & { rows: HTMLElement[] } {
  const el = h("div", "w-rows"), rs = widths.map((w) => { const r = h("div", "w-row"), b = h("i", "w-bar w-bar-s"); b.style.width = w + "%"; r.append(h("i", "w-dot"), b); el.append(r); return r; });
  let last = -1;
  return { el, rows: rs, set(u) { const k = Math.floor(u * rs.length + 1e-6); if (k === last) return; last = k; rs.forEach((r, i) => r.classList.toggle("on", i < k)); } };
}
/** A grid of cells that light one by one. `numbered` prints 01.. in each cell. Cells get `.on`; `cells` is exposed for custom timelines. */
export function grid(n: number, cols: number, numbered = false): Part & { cells: HTMLElement[] } {
  const el = h("div", "w-grid"), cells = Array.from({ length: n }, (_, i) => { const c = h("div", "w-cell"); if (numbered) c.append(h("span", "w-num", String(i + 1).padStart(2, "0"))); el.append(c); return c; });
  el.style.setProperty("--cols", String(cols)); let last = -1;
  return { el, cells, set(u) { const k = Math.floor(u * n + 1e-6); if (k === last) return; last = k; cells.forEach((c, i) => c.classList.toggle("on", i < k)); } };
}
/** Bars that grow from the baseline, staggered. `heights` 0..100. */
export function chart(heights: number[]): Part {
  const el = h("div", "w-chart"), bs = heights.map((v) => { const b = h("i", "w-chart-b"); b.style.height = v + "%"; el.append(b); return b; }), last = heights.map(() => -1);
  const part: Part = { el, set(u) { bs.forEach((b, i) => { const k = seg(u, i / (bs.length + 1), (i + 2) / (bs.length + 1)); if (k === last[i]) return; last[i] = k; b.style.transform = `scaleY(${k})`; }); } };
  part.set(0); return part;
}
export interface GraphNode { x: number; y: number; label?: string; cls?: string }
export interface Graph extends Part { nodes: HTMLElement[]; drawEdge(i: number, k: number): void; packet(a: number, b: number): { el: SVGElement; go(k: number): void } }
/** Nodes (HTML boxes, so labels stay crisp) joined by edges (SVG lines drawn with stroke-dashoffset) on a fixed-aspect 100 x `hgt` board. set(u) draws every edge in turn. */
export function graph(hgt: number, nodes: GraphNode[], edges: [number, number][], ps = 3): Graph {
  const el = h("div", "w-graph"), svg = document.createElementNS(svgNS, "svg"); svg.setAttribute("viewBox", `0 0 100 ${hgt}`); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "none");   // stretched with the board, so HTML node positions (percent) always match
  el.style.aspectRatio = `100 / ${hgt}`;
  const ls = edges.map(([a, b]) => { const l = document.createElementNS(svgNS, "line"); l.setAttribute("x1", String(nodes[a].x)); l.setAttribute("y1", String(nodes[a].y)); l.setAttribute("x2", String(nodes[b].x)); l.setAttribute("y2", String(nodes[b].y)); l.setAttribute("pathLength", "1"); l.setAttribute("class", "w-edge"); svg.append(l); return l; });
  el.append(svg);
  const ns = nodes.map((n) => { const e = h("div", "w-node" + (n.cls ? " " + n.cls : "")); e.style.left = n.x + "%"; e.style.top = (n.y / hgt) * 100 + "%"; if (n.label) e.append(h("span", "", n.label)); else e.append(h("i", "w-bar w-bar-s")); el.append(e); return e; });
  const drawEdge = (i: number, k: number): void => { ls[i].style.strokeDashoffset = String(1 - k); };
  edges.forEach((_, i) => drawEdge(i, 0));
  return {
    el, nodes: ns, drawEdge,
    set(u) { ls.forEach((_, i) => drawEdge(i, seg(u, i / ls.length, (i + 1) / ls.length))); },
    packet(a, b) {   // a small square that rides edge a to b; go(0..1) positions it (hidden at 0 and 1)
      const p = document.createElementNS(svgNS, "rect"); p.setAttribute("width", String(ps)); p.setAttribute("height", String(ps)); p.setAttribute("rx", String(ps / 5)); p.setAttribute("class", "w-packet"); svg.append(p);
      const A = nodes[a], B = nodes[b];
      return { el: p, go(k) { p.style.transform = `translate(${A.x + (B.x - A.x) * k - ps / 2}px,${A.y + (B.y - A.y) * k - ps / 2}px)`; p.style.opacity = k > 0 && k < 1 ? "1" : "0"; } };
    },
  };
}

// ---------- slab: the window as a physical object ----------
export interface SlabOpts { w: number; h: number; /** corner radius of the screen face, world units */ radius: number; /** title bar height, world units */ bar: number; depth?: number; bezel?: number; /** rod length above the slab */ hang?: number; /** distance from slab centre down to the floor */ floorDrop?: number }
const SLAB_TEX = new WeakMap<object, { pool: any; face: Map<string, any> }>();
/** A THREE.Group whose origin is the centre of the screen face (face at z = 0, body behind it). The DOM window sits exactly on the face; the face carries a baked skeleton
 *  (one-time canvas texture) so the slab still reads as a screen while the DOM window is faded. Hung from two rods; its glow is a baked pool on the floor (and the mirror floor reflects it). 3 draw calls. */
export function createSlab(ctx: Ctx, o: SlabOpts): any {
  const { THREE, kit } = ctx, d = o.depth ?? 0.12, bz = o.bezel ?? 0.02, hang = o.hang ?? 3, drop = o.floorDrop ?? 2;
  let T = SLAB_TEX.get(kit); if (!T) { T = { pool: null, face: new Map() }; SLAB_TEX.set(kit, T); }
  if (!T.pool) T.pool = kit.canvasTexture(256, 256, (g, w, hh) => { const gr = g.createRadialGradient(w / 2, hh / 2, 2, w / 2, hh / 2, w / 2); gr.addColorStop(0, "rgba(223,229,232,0.5)"); gr.addColorStop(0.45, "rgba(223,229,232,0.14)"); gr.addColorStop(1, "rgba(223,229,232,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, hh); }, { srgb: true });
  const fw = 640, fh = Math.round((fw * o.h) / o.w), fk = fw + "x" + fh;
  let face = T.face.get(fk);
  if (!face) {
    face = kit.canvasTexture(fw, fh, (g: CanvasRenderingContext2D, w: number, hh: number, r: () => number) => {
      const k = w / o.w, rad = o.radius * k, bar = o.bar * k, rr = (x: number, y: number, ww: number, hg: number, c: string, q = 4): void => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, ww, hg, q); g.fill(); };
      g.save(); g.beginPath(); g.roundRect(0, 0, w, hh, rad); g.clip(); g.fillStyle = "#14161c"; g.fillRect(0, 0, w, hh); g.fillStyle = "#1b1e25"; g.fillRect(0, 0, w, bar);
      rr(16, bar / 2 - 4, w * 0.2, 8, "rgba(223,229,232,0.3)"); rr(w - 16 - w * 0.08, bar / 2 - 4, w * 0.08, 8, "rgba(223,229,232,0.16)");
      const cols = 5, gap = 12, cw = (w - 28 - gap * (cols - 1)) / cols;
      for (let c = 0; c < cols; c++) { const x = 14 + c * (cw + gap); g.strokeStyle = "rgba(223,229,232,0.12)"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, bar + 14, cw, hh - bar - 28, 8); g.stroke(); for (let i = 0; i < 6; i++) rr(x + 12, bar + 32 + i * 26, (cw - 24) * (0.4 + 0.6 * r()), 8, "rgba(223,229,232,0.2)"); }
      g.restore();
    }, { srgb: true });
    T.face.set(fk, face);
  }
  const ni = (g: any): any => (g.index ? g.toNonIndexed() : g), parts: any[] = [ni(kit.roundedBox(o.w + 2 * bz, o.h + 2 * bz, d, 0.03)).translate(0, 0, -d / 2)];
  for (const sx of [-1, 1]) parts.push(ni(new THREE.BoxGeometry(0.014, hang, 0.014)).translate(sx * o.w * 0.3, o.h / 2 + bz + hang / 2, -d / 2));
  const body = new THREE.Mesh(mergeGeometries(parts), kit.metal({ color: 0x1b1e23, roughness: 0.72, metalness: 0.6 }));
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.MeshBasicMaterial({ map: face, transparent: true, alphaTest: 0.5 })); fm.position.z = 0.002;
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(o.w * 1.7, o.w * 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: T.pool, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  pm.position.set(0, -drop + 0.012, -d / 2 + 0.2); pm.renderOrder = 1;
  body.layers.set(1); pm.layers.set(1);   // layer 1 stays out of the planar reflection: only the glowing faces are mirrored (keeps draw calls down)
  body.name = "body"; fm.name = "face"; pm.name = "pool";
  const grp = new THREE.Group(); grp.add(body, fm, pm); return grp;
}

/** Bake several slabs (already positioned) into one Group of 3 meshes (bodies, faces, pools) = 3 draw calls however many slabs. Disposes the originals' geometry; call again after a resize. */
export function mergeSlabs(ctx: Ctx, slabs: any[]): any {
  const { THREE } = ctx, out = new THREE.Group(), by: Record<string, any[]> = { body: [], face: [], pool: [] }, mat: Record<string, any> = {}, lay: Record<string, number> = {};
  slabs.forEach((g) => { g.updateMatrixWorld(true); g.children.forEach((c: any) => { const geo = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()); geo.applyMatrix4(c.matrixWorld); by[c.name].push(geo); mat[c.name] = c.material; lay[c.name] = c.layers.mask; c.geometry.dispose(); }); });
  for (const k of ["body", "face", "pool"]) { if (!by[k].length) continue; const m = new THREE.Mesh(mergeGeometries(by[k]), mat[k]); m.layers.mask = lay[k]; if (k === "pool") m.renderOrder = 1; m.frustumCulled = false; out.add(m); }
  return out;
}
