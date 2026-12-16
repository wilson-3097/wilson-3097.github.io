// The contract between the core and the section builders (WORLD2.md section 5). Do not change without telling the art director.
// three is untyped (three-shim.d.ts), so THREE types resolve to any.
export type Tier = 0 | 1 | 2;
export type V3 = [number, number, number];

export interface Pose {
  pos: [number, number, number]; look: [number, number, number]; fov: number; focus: number;
  /** optional: depth-of-field aperture (default 22; the hero raises it for macro shots) */
  aperture?: number;
  /** optional: shift the image by this fraction of the viewport (x, y) via setViewOffset; cleared when absent */
  shift?: [number, number];
}
export interface Ctx {
  THREE: typeof import('three'); renderer: unknown; tier: 0 | 1 | 2; kit: Kit; reducedMotion: boolean;
  /** optional additions: the shared camera (for raycasts) and whether the site wants the hero power-on sequence */
  camera?: any; intro?: boolean;
}
export interface Section {
  id: string;
  scene: unknown;                 // its own THREE.Scene with its own lights; never touches the renderer or post chain
  overlay: HTMLElement;           // all readable text, real HTML, built from content.ts
  door: unknown | null;           // THREE.Mesh the camera ends on; the core paints the next section into it
  pose(p: number): Pose;          // camera for local progress 0..1. pose(0) is the entry frame; at pose(1) the door fills the view
  update(t: number, p: number, dt: number, pointer: { x: number; y: number }): void;   // also shows/hides overlay parts by p
  dispose(): void;
  /** optional addition: pointer parallax multiplier (default 1, 0 = none). Read every frame. */
  parallax?: number;
  /** optional addition: extra camera poses the core renders once, hidden, during warm-up (so nothing compiles during a glide) */
  warmPoses?(): Pose[];
  /** optional addition: part of the scene is built later, in slices of up to `ms` milliseconds (the core calls it from idle frames, and to completion before a harness shot); true when complete */
  build?(ms: number): boolean;
}
export type CreateFn = (ctx: Ctx) => Section;
/** What mount() takes per section. `span` = page height in viewport heights (default 3). */
/** `rest` = local progress a nav link lands on (default 0.4). */
/** `stops` = ascending local progress values (0..1) where content rests; scroll moves one stop per gesture (default [rest ?? 0.4]). */
export interface SectionDef { id: string; create: CreateFn; span?: number; rest?: number; stops?: number[] }

export interface Palette {
  black: string; grey: string; greys: [string, string, string, string]; red: string;
  blackN: number; greyN: number; redN: number;
}
export interface MatOpts { color?: number | string; roughness?: number; metalness?: number; [k: string]: unknown }
export interface GrainOpts {
  count: number;                 // count at tier 2; tier 1 draws half, tier 0 a quarter
  path: V3[];                    // control points of the stream (2..16), Catmull-Rom
  targets?: Float32Array;        // xyz triples (textTargets / pointTargets); grains pick random ones
  period?: number;               // seconds for one trip along the path (default 8)
  unit?: number;                 // world scale vs the hero desk (stream width, jitter); default 1
  viewDist?: number;             // camera distance at which a grain is its CSS-pixel size; default 1.8
  halo?: number;                 // fraction of formed grains scattered around the targets (default 0.15)
}
export interface Grain {
  object: any;                   // THREE.Points, add it to your scene
  setPhase(x: number): void;     // 0 = flowing on the path, 1 = formed on the targets
  setPath(points: V3[]): void;
  update(t: number): void;
  dispose(): void;
}
// three is untyped here, so Kit returns `any` for THREE objects
export interface Kit {
  palette: Palette;
  rng(seed?: number): () => number;                         // seeded, so shots are reproducible
  metal(o?: MatOpts): any; glass(o?: MatOpts): any; plastic(o?: MatOpts): any;
  emissiveRed(intensity: number): any;                  // red emissive material
  hotCore(): any;                                       // near-white emissive: put a thin copy inside every red emitter
  emitter(geo: any, intensity?: number): any;       // Group: red mesh + hot core inside
  mirrorFloor(tier: Tier, o?: { w?: number; d?: number; y?: number; strength?: number }): any;
  canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number) => void, o?: { repeat?: [number, number]; srgb?: boolean }): any;
  roundedBox(w: number, h: number, d: number, r?: number): any;
  mesh(parent: any, geo: any, mat: any, x?: number, y?: number, z?: number, cast?: boolean): any;
  contactShadow(scene: any, x: number, z: number, w: number, d: number, o?: { y?: number; rot?: number; opacity?: number }): any;
  grain(o: GrainOpts): Grain;
  textTargets(text: string, o: { font?: string; width: number; center?: V3; points?: number }): Float32Array;
  pointTargets(p: Float32Array): Float32Array;
  /** Keep an HTML label over a 3D point; core repositions it each frame and hides it behind the camera. Returns unpin. */
  pin(el: HTMLElement, target: any): () => void;
  /** optional additions: shared device-pixel-ratio uniform for custom point shaders, and the live tier (adaptive drops) */
  uPr?: { value: number };
  tier?(): Tier;
}
