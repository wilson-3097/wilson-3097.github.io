"use client";
import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/lib/data";
import { scrollToTarget } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/hooks";
import { gsap } from "gsap";

const CHIPS = [
  { k: "Experience", v: "6 years, 4 products led", cls: "c1 hl", d: 0.6, b: 6 },
  { k: "Based in", v: "Bengaluru", cls: "c2", d: 0.25, b: 7 },
  { k: "Now at", v: "Toddle", cls: "c3", d: 0.8, b: 5.5 },
  { k: "Open source", v: "Claude Agentic Harness", cls: "c4", d: 0.5, b: 6.5 },
  { k: "Click-a-thon India 2026", v: "Clickwright, 2nd place", cls: "c5", d: 0.9, b: 7.5 },
];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(true);
  const cv = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false); // first cut-out frame painted: the poster steps aside
  const [ratio, setRatio] = useState("960 / 720"); // follows the real video, so a new crop needs no code change
  const done = useRef(false);
  const visible = useRef(true);
  const wantSound = useRef(true);
  const userPaused = useRef(false);
  const unlocked = useRef(false); // the same pointerdown that unmuted must not also pause

  // try autoplay with sound; fall back to muted; unlock on first gesture
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    const reduce = prefersReducedMotion();
    if (reduce) wantSound.current = false;
    const start = async () => {
      v.muted = reduce;
      try {
        await v.play();
      } catch {
        v.muted = true;
        setBlocked(true);
        v.play().catch(() => {});
      }
    };
    // let the page settle first: decoding + uploading a 1920x720 clip competes with first paint on slow phones
    let t = 0;
    const kick = () => { t = window.setTimeout(start, 1200); };
    if (document.readyState === "complete") kick(); else addEventListener("load", kick, { once: true });
    const unlock = (e: Event) => {
      if (!wantSound.current || done.current || userPaused.current) return;
      if ((e.target as Element | null)?.closest?.("[data-sound]") && v.muted) unlocked.current = true;
      v.muted = false;
      v.play().then(() => setBlocked(false)).catch(() => {});
      off();
    };
    const off = () => ["pointerdown", "touchstart", "keydown", "click"].forEach((t) => removeEventListener(t, unlock));
    ["pointerdown", "touchstart", "keydown", "click"].forEach((t) => addEventListener(t, unlock, { passive: true }));
    return () => { off(); clearTimeout(t); removeEventListener("load", kick); };
  }, []);

  // The clip is [colour | matte] side by side. A tiny WebGL pass joins them into one RGBA frame, so the
  // avatar has real transparency in every browser (VP9-alpha WebM is not an option on Safari).
  useEffect(() => {
    const v = vid.current, c = cv.current;
    if (!v || !c) return;
    const gl = c.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return; // no WebGL: the poster stays and the audio still plays
    const sh = (type: number, src: string) => { const o = gl.createShader(type)!; gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(u.x*.5,u.y)).rgb;float a=texture2D(t,vec2(.5+u.x*.5,u.y)).r;gl_FragColor=vec4(min(c,vec3(a)),a);}"));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    let shown = false, raf = 0, stop = false;
    const draw = () => {
      if (v.readyState < 2 || !v.videoWidth) return;
      const w = v.videoWidth / 2;
      if (c.width !== w || c.height !== v.videoHeight) { c.width = w; c.height = v.videoHeight; gl.viewport(0, 0, w, v.videoHeight); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) { shown = true; setReady(true); }
    };
    const tick = () => {
      if (stop) return;
      draw();
      raf = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
    };
    tick();
    const once = () => draw(); // paused/seeked/first-frame states
    const evs = ["loadeddata", "seeked", "play", "ended"];
    evs.forEach((e) => v.addEventListener(e, once));
    return () => {
      stop = true;
      evs.forEach((e) => v.removeEventListener(e, once));
      if (v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(raf); else cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  // pause (and so silence) the video when < 35% of the hero is visible
  useEffect(() => {
    const el = ref.current;
    const v = vid.current;
    if (!el || !v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.intersectionRatio >= 0.35;
        if (visible.current) { if (!done.current && !userPaused.current) v.play().catch(() => {}); }
        else v.pause();
      },
      { threshold: [0, 0.35, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // depth: each layer drifts with the pointer at its own rate (transform only; off for reduced motion)
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const q = (sel: string) => gsap.utils.toArray<HTMLElement>(sel, el);
    const mv = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      const to = (t: gsap.TweenTarget, x: number, y: number, d = 1.2) => gsap.to(t, { x, y, duration: d, ease: "power3.out", overwrite: "auto" });
      to(q(".far"), nx * -60, ny * -40);
      to(q(".aur"), nx * -30, ny * -20, 1.6);
      to(q(".role"), nx * -26, ny * -14);
      to(q(".stage"), nx * 14, ny * 8, 1);
      to(q(".copy"), nx * 12, ny * 8, 1);
      q(".hc").forEach((c) => { const d = Number(c.dataset.d || 0.5); to(c, nx * d * 90, ny * d * 60, 1 + d); });
    };
    addEventListener("pointermove", mv, { passive: true });
    return () => removeEventListener("pointermove", mv);
  }, []);

  // one button: pause / play / replay (restarts from 0 once the clip has ended)
  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (unlocked.current) { unlocked.current = false; return; }
    if (done.current) {
      done.current = false;
      userPaused.current = false;
      setEnded(false);
      v.currentTime = 0;
      if (wantSound.current) v.muted = false;
      v.play().catch(() => {});
    } else if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  return (
    <section id="top" ref={ref} className="hero" aria-label="Introduction" style={{ ["--ar" as string]: ratio }}>
      <div className="bg" aria-hidden="true">
        <i className="aur a1" /><i className="aur a2" /><i className="aur a3" />
        <i className="rays" />
        <div className="far"><i className="fr a" /><i className="fr b" /><i className="fr c" /></div>
        <i className="grain" />
      </div>
      <h1 className="role"><span className="rv-mask"><span>{PROFILE.first.toUpperCase()}<br />{PROFILE.name.split(" ")[1].toUpperCase()}</span></span></h1>
      <div className="hw" aria-hidden="true"><i className="halo" /></div>
      <div className="stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={`pst${ready ? " off" : ""}`} src="/hero/poster.webp" alt="" aria-hidden="true" width={960} height={720} fetchPriority="high" />
        <canvas ref={cv} className="cut" width={960} height={720} role="img" aria-label={`${PROFILE.name} introducing himself: ${PROFILE.introLine}`} />
        <video ref={vid} className="vsrc" src="/hero/hero.mp4" muted playsInline preload="none" aria-hidden="true" onVolumeChange={(e) => setMuted(e.currentTarget.muted)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { done.current = true; setEnded(true); setPlaying(false); }} onLoadedMetadata={(e) => { const { videoWidth: w, videoHeight: h } = e.currentTarget; if (w && h) setRatio(`${w / 2} / ${h}`); }} />
        {muted ? (
          <button
            className="snd-hint"
            aria-pressed="false"
            onClick={() => { const v = vid.current; if (!v) return; wantSound.current = true; v.muted = false; if (v.paused && !done.current) v.play().catch(() => {}); }}
            aria-label="Turn intro sound on"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6v4h3l4 3V3L5 6H2z" fill="currentColor" /><path d="M11.5 5.5a3.5 3.5 0 010 5M13 3.5a6 6 0 010 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            Tap for sound
          </button>
        ) : (
          <button className="snd-mute" aria-pressed="true" aria-label="Intro sound on, press to mute" onClick={() => { if (vid.current) vid.current.muted = true; }}>
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6v4h3l4 3V3L5 6H2z" fill="currentColor" /><path d="M11.5 5.5a3.5 3.5 0 010 5M13 3.5a6 6 0 010 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
          </button>
        )}
        <button
          data-sound
          className={`snd${blocked ? " ping" : ""}`}
          onClick={toggle}
          aria-label={ended ? "Replay intro video" : playing ? "Pause intro video" : "Play intro video"}
        >
          {playing && !ended ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.4" height="12" rx="1" fill="currentColor" /><rect x="9.6" y="2" width="3.4" height="12" rx="1" fill="currentColor" /></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6a.6.6 0 00.9.5l9-5.8a.6.6 0 000-1L4.9 1.7a.6.6 0 00-.9.5z" fill="currentColor" /></svg>
          )}
        </button>
      </div>
      <div className="hcs">
        {CHIPS.map((c) => (
          <div key={c.k} className={`hc ${c.cls}`} data-d={c.d} style={{ ["--b" as string]: `${c.b}s` }}>
            <span className="ck">{c.k}</span>
            <b>{c.v}</b>
          </div>
        ))}
      </div>
      <div className="copy">
        <p className="sub rv" style={{ ["--i" as string]: 1 }}>{PROFILE.role}</p>
        <p className="lede rv" style={{ ["--i" as string]: 2 }}>{PROFILE.introLine}</p>
        <div className="cta rv" style={{ ["--i" as string]: 3 }}>
          <a className="btn btn-primary" href="#work" onClick={(e) => { e.preventDefault(); scrollToTarget("work"); }}>Explore work</a>
          <a className="btn" href="#contact" onClick={(e) => { e.preventDefault(); scrollToTarget("contact"); }}>Let&apos;s talk</a>
          <a className="btn btn-ghost" href={PROFILE.resume} download>Résumé</a>
        </div>
      </div>
      <style>{`
        .hero{position:relative;min-height:100svh;padding:84px 0 40px;display:flex;flex-direction:column;align-items:center;overflow:hidden;isolation:isolate}
        .bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
        .aur{position:absolute;border-radius:50%;will-change:transform;animation:drift 18s ease-in-out infinite alternate}
        .a1{width:80vmax;height:80vmax;right:-25vmax;top:-30vmax;background:radial-gradient(closest-side,rgba(120,165,235,.55),transparent)}
        .a2{width:60vmax;height:60vmax;left:-24vmax;bottom:-28vmax;background:radial-gradient(closest-side,rgba(150,190,225,.5),transparent);animation-duration:24s}
        .a3{width:34vmax;height:34vmax;right:12%;top:22%;background:radial-gradient(closest-side,rgba(37,64,255,.2),transparent 70%);animation-duration:14s}
        @keyframes drift{to{translate:4vw 3vh;scale:1.08}}
        .rays{position:absolute;inset:-10% -10% 20% 30%;background:conic-gradient(from 195deg at 88% -8%,transparent 0 6deg,rgba(255,255,255,.7) 9deg,transparent 14deg 20deg,rgba(255,255,255,.55) 24deg,transparent 31deg 38deg,rgba(255,255,255,.6) 41deg,transparent 48deg);-webkit-mask-image:radial-gradient(70% 90% at 88% 0,#000,transparent 80%);mask-image:radial-gradient(70% 90% at 88% 0,#000,transparent 80%);opacity:.8;animation:rays 9s ease-in-out infinite alternate}
        @keyframes rays{to{opacity:.45}}
        .far{position:absolute;inset:0;will-change:transform}
        .fr{position:absolute;border-radius:50%;border:1.5px solid rgba(10,11,13,.1)}
        .fr.a{width:70vmin;height:70vmin;right:12%;top:10%}
        .fr.b{width:104vmin;height:104vmin;right:2%;top:-6%;border-style:dashed;border-color:rgba(10,11,13,.08)}
        .fr.c{width:20vmin;height:20vmin;left:44%;bottom:8%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.95),rgba(150,168,205,.4));border:0;box-shadow:0 30px 60px -30px rgba(10,11,13,.35)}
        .grain{position:absolute;inset:0;opacity:.09;mix-blend-mode:multiply;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
        .role{position:relative;z-index:1;order:1;font-weight:800;font-size:clamp(64px,21vw,120px);letter-spacing:-.03em;line-height:.86;text-align:center;color:var(--ink);padding-inline:var(--gutter)}
        .stage{position:relative;z-index:3;order:2;width:min(100%,560px);aspect-ratio:var(--ar);margin-top:-3vw}
        .hw{display:none}
        .halo{position:absolute;left:18%;right:18%;top:2%;bottom:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.85),rgba(150,185,255,.25) 60%,transparent)}
        .pst,.cut{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain;-webkit-mask-image:linear-gradient(180deg,#000 86%,transparent);mask-image:linear-gradient(180deg,#000 86%,transparent);animation:floaty 8s ease-in-out infinite}
        .pst.off{opacity:0}
        @keyframes floaty{50%{translate:0 -6px}}
        .vsrc{position:absolute;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none}
        .snd{position:absolute;right:10%;bottom:14%;width:46px;height:46px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;transition:transform .5s var(--ease),background .3s;z-index:4}
        .snd:hover{transform:scale(1.08);background:var(--accent)}
        .snd:focus-visible,.snd-hint:focus-visible{outline-offset:4px}
        .snd-hint{position:absolute;left:50%;bottom:4%;translate:-50% 0;z-index:4;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 18px;border-radius:999px;background:var(--ink);color:#fff;font-weight:600;font-size:14px;white-space:nowrap;box-shadow:0 14px 30px -12px rgba(10,11,13,.5);transition:background .3s,transform .4s var(--ease)}
        .snd-hint:hover,.snd-mute:hover{background:var(--accent)}
        .snd-mute{position:absolute;right:calc(10% + 56px);bottom:calc(14% + 6px);width:34px;height:34px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;z-index:4;transition:background .3s}
        .snd-mute:focus-visible{outline-offset:4px}
        .snd.ping::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1.5px solid var(--accent);animation:ping 1.8s var(--ease) infinite}
        @keyframes ping{0%{transform:scale(.8);opacity:.7}100%{transform:scale(1.7);opacity:0}}
        .hcs{order:3;z-index:4;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:6px var(--gutter) 0;margin-top:-6px}
        .hc{display:grid;gap:1px;padding:8px 14px;border-radius:14px;background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.9);box-shadow:0 12px 28px -16px rgba(14,24,56,.4)}
        .hc .ck{font:500 10px/1.2 var(--f-mono),monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
        .hc b{font-weight:700;font-size:14px;letter-spacing:-.01em;color:var(--ink)}
        .hc.hl b::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:7px;vertical-align:1px}
        .copy{position:relative;z-index:5;order:4;margin-top:14px;padding-inline:var(--gutter);display:grid;gap:14px;text-align:center;justify-items:center}
        .sub{font-weight:700;font-size:clamp(20px,2.4vw,32px);letter-spacing:-.02em;color:var(--ink)}
        .lede{color:var(--ink-2);max-width:34ch;font-size:18px}
        .cta{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:6px}
        @media (max-width:899px){
          .aur,.rays,.pst,.cut{animation:none}
          .grain{display:none}
        }
        @media (min-width:900px){
          .hero{display:block;padding:0;min-height:max(100svh,720px)}
          .role{position:absolute;left:var(--gutter);top:max(21svh,120px);font-size:clamp(90px,11.8vw,230px);text-align:left;padding:0}
          .stage{position:absolute;right:5.5vw;bottom:0;width:auto;height:min(96svh,56vw);max-height:none;margin:0}
          .hw{display:block;position:absolute;z-index:0;right:5.5vw;bottom:0;height:min(96svh,56vw);aspect-ratio:var(--ar);pointer-events:none}
          .copy{position:absolute;left:var(--gutter);bottom:clamp(36px,7svh,80px);width:min(36vw,420px);text-align:left;justify-items:start;margin:0;padding:0}
          .cta{justify-content:flex-start}
          .snd{right:12%;bottom:22%}
          .snd-mute{right:calc(12% + 56px);bottom:calc(22% + 6px)}
          .hcs{position:absolute;inset:0;display:block;padding:0;margin:0;pointer-events:none;z-index:auto}
          .hc{position:absolute;backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);animation:bob var(--b,6s) ease-in-out infinite alternate;pointer-events:auto}
          .hc.c1{right:6vw;top:15svh;z-index:4}
          .hc.c2{left:33vw;top:11svh;z-index:2}
          .hc.c3{right:3vw;top:49svh;z-index:4}
          .hc.c4{left:31vw;top:58svh;z-index:4}
          .hc.c5{right:22vw;bottom:5svh;z-index:4}
          .hc b{font-size:15px}
        }
        @keyframes bob{to{translate:0 -10px}}
        @media (prefers-reduced-motion:reduce){.aur,.rays,.hc,.pst,.cut{animation:none!important}}
      `}</style>
    </section>
  );
}
