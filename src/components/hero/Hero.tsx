"use client";
import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/lib/data";
import { ChevronDownIcon } from "../ui/Icons";
import { prefersReducedMotion } from "@/lib/hooks";
import { gsap } from "gsap";

// d = depth (parallax strength); alt = optional second value the chip cycles to
const CHIPS = [
  { k: "Experience", v: "6 years, 4 products led", alt: ["Backend", "12 modules led"], cls: "c1 hl", d: 0.6 },
  { k: "Based in", v: "Bengaluru", cls: "c2 hm", d: 0.25 },
  { k: "Now at", v: "Toddle", alt: ["Role", "Lead Software Engineer"], cls: "c3", d: 0.8 },
  { k: "Open source", v: "Claude Agentic Harness", cls: "c4 hm", d: 0.5 },
  { k: "Click-a-thon India 2026", v: "Clickwright, 2nd place", cls: "c5", d: 0.9 },
];
const FIRST = PROFILE.name.split(" ")[0], LAST = PROFILE.name.split(" ")[1];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [ended, setEnded] = useState(false);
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
      // phones get the half-size clip (same layout, a quarter of the pixels to decode and upload)
      v.src = matchMedia("(max-width:899px)").matches ? "/hero/hero-m.mp4" : "/hero/hero.mp4";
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
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      } catch {
        stop = true; setReady(false); return; // video frames cannot be uploaded here: the cut-out poster stays, audio still plays
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (gl.isContextLost()) { setReady(false); return; }
      if (!shown) { shown = true; setReady(true); }
    };
    const tick = () => {
      if (stop) return;
      draw();
      raf = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
    };
    const lost = (e: Event) => { e.preventDefault(); stop = true; setReady(false); };
    c.addEventListener("webglcontextlost", lost);
    tick();
    const once = () => draw(); // paused/seeked/first-frame states
    const evs = ["loadeddata", "seeked", "play", "ended"];
    evs.forEach((e) => v.addEventListener(e, once));
    return () => {
      stop = true;
      c.removeEventListener("webglcontextlost", lost);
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
    };
    addEventListener("pointermove", mv, { passive: true });
    return () => removeEventListener("pointermove", mv);
  }, []);

  // chips + name letters: one ticker (transform only), paused while the hero is off screen
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chips = gsap.utils.toArray<HTMLElement>(".hc", el);
    const letters = gsap.utils.toArray<HTMLElement>(".ch", el);
    if (prefersReducedMotion()) { gsap.set([...chips, ...letters], { clearProps: "all", opacity: 1 }); return; }
    const wide = matchMedia("(min-width:900px) and (hover:hover) and (pointer:fine)");
    const ctx = gsap.context(() => {
      gsap.fromTo(letters, { yPercent: 115, opacity: 1 }, { yPercent: 0, opacity: 1, duration: 1.2, ease: "power4.out", stagger: 0.06, delay: 0.15, onComplete: () => el.classList.add("nm") });
      gsap.fromTo(chips, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 1, ease: "back.out(1.9)", stagger: 0.14, delay: 0.9 });
      // two chips swap their value every few seconds (blur-free slide swap)
      chips.forEach((c, i) => {
        const alt = c.dataset.alt?.split("|"), b = c.querySelector<HTMLElement>(".cv b"), k = c.querySelector<HTMLElement>(".ck");
        if (!alt || !b || !k) return;
        // label and value swap together, so each pair reads as a sentence
        const pairs = [[k.textContent ?? "", b.textContent ?? ""], alt];
        let n = 0;
        gsap.delayedCall(3 + i, function loop() {
          n = (n + 1) % 2;
          gsap.timeline({ onComplete: () => { gsap.delayedCall(4.2, loop); } })
            .to([k, b], { yPercent: -60, opacity: 0, duration: 0.3, ease: "power2.in" })
            .call(() => { k.textContent = pairs[n][0]; b.textContent = pairs[n][1]; })
            .fromTo([k, b], { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
        });
      });
    }, el);

    // per-chip state: orbit/float phase and base centre (for the pointer push)
    const st = chips.map((c, i) => ({
      c, inner: c.firstElementChild as HTMLElement, d: Number(c.dataset.d || 0.5),
      ph: i * 1.7, sp: 0.35 + (i % 3) * 0.12, ax: 10 + (i % 2) * 8, ay: 12 + (i % 3) * 5, rot: 1.2 + (i % 2),
      x: 0, y: 0, bx: 0, by: 0,
    }));
    const lt = letters.map((l) => ({ l, cx: 0, cy: 0, y: 0, r: 0 }));
    const m = { x: -9999, y: -9999, nx: 0, ny: 0, sx: 0, sy: 0 };
    const measure = () => {
      st.forEach((o) => { const r = o.c.getBoundingClientRect(); o.bx = r.left + r.width / 2 - o.x; o.by = r.top + scrollY + r.height / 2 - o.y; });
      lt.forEach((o) => { const r = o.l.getBoundingClientRect(); o.cx = r.left + r.width / 2; o.cy = r.top + r.height / 2 - o.y + scrollY; });
    };
    measure();
    addEventListener("resize", measure);
    const mv = (e: PointerEvent) => { if (e.pointerType === "mouse") { m.x = e.clientX; m.y = e.clientY; } };
    const lv = () => { m.x = m.y = -9999; };
    addEventListener("pointermove", mv, { passive: true });
    document.addEventListener("pointerleave", lv);
    const setters = st.map((o) => ({ cx: gsap.quickSetter(o.c, "x", "px"), cy: gsap.quickSetter(o.c, "y", "px"), ix: gsap.quickSetter(o.inner, "x", "px"), iy: gsap.quickSetter(o.inner, "y", "px"), ir: gsap.quickSetter(o.inner, "rotation", "deg") }));
    const lset = lt.map((o) => ({ y: gsap.quickSetter(o.l, "y", "px"), r: gsap.quickSetter(o.l, "rotation", "deg") }));
    const tick = () => {
      const t = gsap.ticker.time, interactive = wide.matches;
      const sc = Math.min(scrollY, innerHeight);
      st.forEach((o, i) => {
        const a = t * o.sp + o.ph;
        // slow ellipse around the avatar + float drift; the chip's own sine on the inner card
        const k = interactive ? 1 : 0.35; // phones: a calmer drift so the strip stays tidy
        let tx = Math.cos(a) * o.ax * 1.6 * k, ty = Math.sin(a) * o.ay * 1.3 * k - (interactive ? sc * o.d * 0.3 : 0);
        if (interactive) {
          const dx = o.bx + o.x - m.x, dy = o.by - scrollY + o.y - m.y, dist = Math.hypot(dx, dy) || 1;
          const push = m.x === -9999 ? 0 : Math.max(0, 1 - dist / 240) * 34;
          tx += (dx / dist) * push + (m.x === -9999 ? 0 : (m.x / innerWidth - 0.5) * o.d * 50);
          ty += (dy / dist) * push + (m.y === -9999 ? 0 : (m.y / innerHeight - 0.5) * o.d * 34);
        }
        o.x += (tx - o.x) * 0.07; o.y += (ty - o.y) * 0.07;
        setters[i].cx(o.x); setters[i].cy(o.y);
        setters[i].ix(Math.sin(t * (0.9 + o.sp) + o.ph * 2) * 5);
        setters[i].iy(Math.cos(t * (0.7 + o.sp) + o.ph) * 7);
        setters[i].ir(Math.sin(t * 0.6 + o.ph) * o.rot);
      });
      lt.forEach((o, i) => {
        let ty = 0, tr = 0;
        if (interactive && m.x !== -9999) {
          const dx = m.x - o.cx, dy = m.y - (o.cy - scrollY), inf = Math.pow(Math.max(0, 1 - Math.hypot(dx, dy) / 280), 2);
          ty = -inf * 26; tr = (-dx / 280) * inf * 7;
        }
        o.y += (ty - o.y) * 0.12; o.r += (tr - o.r) * 0.12;
        lset[i].y(o.y); lset[i].r(o.r);
      });
    };
    // phones: no per-frame loop, just a few light yoyo tweens on the inner cards
    if (!wide.matches) {
      ctx.add(() => { st.forEach((o, i) => gsap.to(o.inner, { y: i % 2 ? -7 : 7, rotation: i % 2 ? 1.5 : -1.5, duration: 2.6 + i * 0.4, ease: "sine.inOut", repeat: -1, yoyo: true })); });
      return () => { ctx.revert(); removeEventListener("resize", measure); removeEventListener("pointermove", mv); document.removeEventListener("pointerleave", lv); };
    }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { gsap.ticker.add(tick); } else gsap.ticker.remove(tick); }, { threshold: 0 });
    io.observe(el);
    return () => {
      io.disconnect(); gsap.ticker.remove(tick); ctx.revert();
      removeEventListener("resize", measure); removeEventListener("pointermove", mv); document.removeEventListener("pointerleave", lv);
    };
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
      <h1 className="role" aria-label={PROFILE.name}>
        {[FIRST, LAST].map((w) => (
          <span key={w} className="ln" aria-hidden="true">
            {w.split("").map((c, i) => <span key={i} className="ch">{c}</span>)}
          </span>
        ))}
      </h1>
<div className="hw" aria-hidden="true"><i className="halo" /></div>
      <div className="stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={`pst${ready ? " off" : ""}`} src="/hero/poster.webp" alt="" aria-hidden="true" width={960} height={720} fetchPriority="high" />
        <canvas ref={cv} className="cut" width={960} height={720} role="img" aria-label={`${PROFILE.name} introducing himself: ${PROFILE.introLine}`} />
        <video ref={vid} className="vsrc" muted playsInline preload="none" aria-hidden="true" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { done.current = true; setEnded(true); setPlaying(false); }} onLoadedMetadata={(e) => { const { videoWidth: w, videoHeight: h } = e.currentTarget; if (w && h) setRatio(`${w / 2} / ${h}`); }} />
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
          <div key={c.k} className={`hc ${c.cls}`} data-d={c.d} data-alt={c.alt?.join("|")}>
            <div className="hci">
              <span className="ck">{c.k}</span>
              <span className="cv"><b>{c.v}</b></span>
            </div>
          </div>
        ))}
      </div>
      <div className="cue" aria-hidden="true"><ChevronDownIcon /></div>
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
        .role{position:relative;z-index:1;order:1;font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(76px,25vw,170px);letter-spacing:0;line-height:.92;text-align:center;color:var(--ink);padding-inline:var(--gutter)}
        .ln{display:block;overflow:hidden;padding:.06em .12em .12em;margin:-.06em -.12em -.12em}
        .nm .ln{overflow:visible}
        .ch{font-kerning:none;font-variant-ligatures:none}
        .ch{display:inline-block;will-change:transform;opacity:0}
        @media (prefers-reduced-motion:reduce){.ch{opacity:1}}
        .stage{position:relative;z-index:3;order:2;width:min(100%,560px);aspect-ratio:var(--ar);margin-top:-3vw}
        .hw{display:none}
        .halo{position:absolute;left:18%;right:18%;top:2%;bottom:20%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.85),rgba(150,185,255,.25) 60%,transparent)}
        .pst,.cut{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain;-webkit-mask-image:linear-gradient(180deg,#000 86%,transparent);mask-image:linear-gradient(180deg,#000 86%,transparent);animation:floaty 8s ease-in-out infinite}
        .pst.off{opacity:0}
        @keyframes floaty{50%{translate:0 -6px}}
        .vsrc{position:absolute;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none}
        .cue{position:absolute;z-index:4;left:50%;bottom:14px;translate:-50% 0;color:var(--ink-2);opacity:.7;animation:cue 2.2s ease-in-out infinite;pointer-events:none}
        @keyframes cue{50%{translate:-50% 8px}}
        .snd{position:absolute;right:10%;bottom:14%;width:46px;height:46px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;transition:transform .5s var(--ease),background .3s;z-index:4}
        .snd:hover{transform:scale(1.08);background:var(--accent)}
        .snd:focus-visible{outline-offset:4px}
        .snd.ping::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1.5px solid var(--accent);animation:ping 1.8s var(--ease) infinite}
        @keyframes ping{0%{transform:scale(.8);opacity:.7}100%{transform:scale(1.7);opacity:0}}
        .hcs{order:3;z-index:4;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:6px var(--gutter) 0;margin-top:-6px}
        .hc{opacity:0}
        .hci{display:grid;gap:1px;padding:8px 14px;border-radius:14px;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.9);box-shadow:0 12px 28px -16px rgba(14,24,56,.4);transition:scale .4s var(--ease),box-shadow .4s var(--ease)}
        .hc:hover .hci{scale:1.07;box-shadow:0 22px 40px -18px rgba(14,24,56,.5)}
        .cv{display:block;overflow:hidden}
        .hc .ck{font:500 12px/1.2 var(--f-sans),system-ui,sans-serif;color:var(--mute)}
        .hc b{display:block;font-weight:600;font-size:14px;color:var(--ink)}
        .hc.hl b::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:7px;vertical-align:1px}
        @media (max-width:899px) and (max-height:520px){.role{font-size:clamp(44px,26vh,100px)}.stage{width:min(60%,340px)}}
        @media (max-width:899px){
          .aur,.rays,.pst,.cut{animation:none}
          .cue{position:absolute;z-index:4;left:50%;bottom:14px;translate:-50% 0;color:var(--ink-2);opacity:.7;animation:cue 2.2s ease-in-out infinite;pointer-events:none}
        @keyframes cue{50%{translate:-50% 8px}}
        .hm{display:none}
          .hci{padding:7px 12px}
          .grain{display:none}
        }
        @media (min-width:900px){
          .hero{display:block;padding:0;min-height:max(100svh,720px)}
          .role{position:absolute;left:var(--gutter);top:max(15svh,112px);font-size:clamp(90px,13.4vw,280px);text-align:left;padding:0}
        .ln{display:block;overflow:hidden;padding:.06em .12em .12em;margin:-.06em -.12em -.12em}
        .nm .ln{overflow:visible}
        .ch{font-kerning:none;font-variant-ligatures:none}
        .ch{display:inline-block;will-change:transform;opacity:0}
        @media (prefers-reduced-motion:reduce){.ch{opacity:1}}
          .stage{position:absolute;right:5.5vw;bottom:0;width:auto;height:min(90svh,52vw);max-height:none;margin:0}
          .hw{display:block;position:absolute;z-index:0;right:5.5vw;bottom:0;height:min(90svh,52vw);aspect-ratio:var(--ar);pointer-events:none}
              .snd{right:12%;bottom:22%}
            .hcs{position:absolute;inset:0;display:block;padding:0;margin:0;pointer-events:none;z-index:auto}
          .hc{position:absolute;pointer-events:auto}
          .hci{backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3)}
          .hc.c1{right:6vw;top:15svh;z-index:4}
          .hc.c2{right:5vw;top:30svh;z-index:4}
          .hc.c3{right:3vw;top:49svh;z-index:4}
          .hc.c4{right:3vw;top:62svh;z-index:4}
          .hc.c5{right:22vw;bottom:5svh;z-index:4}
          .hc b{display:block;font-weight:600;font-size:14px;color:var(--ink)}
        }
        @media (prefers-reduced-motion:reduce){.aur,.rays,.pst,.cut{animation:none!important}.hc{opacity:1}.cue{animation:none!important}}
      `}</style>
    </section>
  );
}
