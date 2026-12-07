"use client";
import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/lib/data";
import { scrollToTarget } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/hooks";
import { gsap } from "gsap";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(true);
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
    start();
    const unlock = (e: Event) => {
      if (!wantSound.current || done.current || userPaused.current) return;
      if ((e.target as Element | null)?.closest?.("[data-sound]") && v.muted) unlocked.current = true;
      v.muted = false;
      v.play().then(() => setBlocked(false)).catch(() => {});
      off();
    };
    const off = () => ["pointerdown", "keydown", "touchend"].forEach((t) => removeEventListener(t, unlock));
    ["pointerdown", "keydown", "touchend"].forEach((t) => addEventListener(t, unlock, { passive: true }));
    return off;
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

  // depth: pointer tilts the stage (transform only; off for reduced motion)
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const stage = el.querySelector<HTMLElement>(".stage");
    const mv = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !stage) return;
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      // layers drift at different rates: far rings opposite, copy slightly with the pointer
      gsap.to(el.querySelector(".far"), { x: nx * -60, y: ny * -40, duration: 1.2, ease: "power3.out", overwrite: "auto" });
      gsap.to(el.querySelector(".copy"), { x: nx * 22, y: ny * 14, duration: 1, ease: "power3.out", overwrite: "auto" });
      stage.style.transform = `perspective(1000px) rotateY(${((e.clientX / innerWidth - 0.5) * 6).toFixed(2)}deg) rotateX(${((0.5 - e.clientY / innerHeight) * 3).toFixed(2)}deg)`;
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
    <section id="top" ref={ref} className="hero" aria-label="Introduction">
      <div className="far" aria-hidden="true"><i className="fr a" /><i className="fr b" /><i className="fr c" /></div>
      <div className="stage" style={{ ["--ar" as string]: ratio }}>
        <video ref={vid} muted playsInline onVolumeChange={(e) => setMuted(e.currentTarget.muted)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { done.current = true; setEnded(true); setPlaying(false); }} onLoadedMetadata={(e) => { const { videoWidth: w, videoHeight: h } = e.currentTarget; if (w && h) setRatio(`${w} / ${h}`); }} preload="auto" poster="/hero/poster.webp" aria-label={`${PROFILE.name} introducing himself: ${PROFILE.introLine}`}>
          <source src="/hero/hero.webm" type="video/webm" />
          <source src="/hero/hero.mp4" type="video/mp4" />
        </video>
        <div className="key" aria-hidden="true" />
        <div className="sweep" aria-hidden="true" />
        {muted && (
          <button
            className="snd-hint"
            onClick={() => { const v = vid.current; if (!v) return; wantSound.current = true; v.muted = false; if (v.paused && !done.current) v.play().catch(() => {}); }}
            aria-label="Turn intro sound on"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6v4h3l4 3V3L5 6H2z" fill="currentColor" /><path d="M11.5 5.5a3.5 3.5 0 010 5M13 3.5a6 6 0 010 9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            Tap for sound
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
      <div className="copy">
        <h1 className="role"><span className="rv-mask"><span>{PROFILE.first.toUpperCase()}<br />{PROFILE.name.split(" ")[1].toUpperCase()}</span></span></h1>
        <p className="sub rv" style={{ ["--i" as string]: 1 }}>{PROFILE.role}</p>
        <p className="lede rv" style={{ ["--i" as string]: 2 }}>{PROFILE.introLine}</p>
        <div className="cta rv" style={{ ["--i" as string]: 3 }}>
          <a className="btn btn-primary" href="#work" onClick={(e) => { e.preventDefault(); scrollToTarget("work"); }}>Explore work</a>
          <a className="btn" href="#contact" onClick={(e) => { e.preventDefault(); scrollToTarget("contact"); }}>Let&apos;s talk</a>
          <a className="btn btn-ghost" href={PROFILE.resume} download>Résumé</a>
        </div>
      </div>
      <dl className="spec sp-bl"><dt>Based in</dt><dd>{PROFILE.location}</dd></dl>
      <dl className="spec sp-br"><dt>Now</dt><dd>{PROFILE.employer}</dd></dl>
      <dl className="spec sp-tr"><dt>Experience</dt><dd>6 years</dd></dl>
      <style>{`
        .hero{position:relative;min-height:100svh;padding:84px 0 90px;display:grid;grid-template-columns:minmax(0,1fr);overflow:hidden;isolation:isolate}
        .far{position:absolute;inset:0;z-index:0;pointer-events:none;will-change:transform}
        .fr{position:absolute;border-radius:50%;border:1.5px solid rgba(10,11,13,.1)}
        .fr.a{width:62vmin;height:62vmin;right:6%;top:12%}
        .fr.b{width:92vmin;height:92vmin;right:-8%;top:-4%;border-style:dashed;border-color:rgba(10,11,13,.08)}
        .fr.c{width:26vmin;height:26vmin;left:34%;bottom:10%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.9),rgba(160,172,196,.35));border:0;box-shadow:0 30px 60px -30px rgba(10,11,13,.35)}
        .stage{--m:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent),linear-gradient(180deg,transparent,#000 2%,#000 88%,transparent);transition:transform .6s var(--ease);position:relative;z-index:1;justify-self:center;width:100%;max-width:640px;aspect-ratio:1/1}
        .stage video{width:100%;height:100%;display:block;object-fit:cover;mix-blend-mode:darken;-webkit-mask-image:var(--m);mask-image:var(--m);-webkit-mask-composite:source-in;mask-composite:intersect;animation:floaty 7s ease-in-out infinite}
        @keyframes floaty{50%{translate:0 -8px}}
        .key,.sweep{position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;-webkit-mask-image:var(--m);mask-image:var(--m);-webkit-mask-composite:source-in;mask-composite:intersect}
        .key{background:radial-gradient(60% 50% at 18% 10%,rgba(255,255,255,.4),transparent 65%)}
        .sweep{background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.75) 50%,transparent 60%);background-size:250% 100%;background-position:150% 0;animation:sweep 9s ease-in-out 1.5s infinite}
        @keyframes sweep{0%,55%{background-position:150% 0}100%{background-position:-60% 0}}
        .snd{position:absolute;right:16px;bottom:10%;width:46px;height:46px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;transition:transform .5s var(--ease),background .3s;z-index:3}
        .snd:hover{transform:scale(1.08);background:var(--accent)}
        .snd:focus-visible,.snd-hint:focus-visible{outline-offset:4px}
        .snd-hint{position:absolute;left:50%;bottom:4%;translate:-50% 0;z-index:3;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 18px;border-radius:999px;background:var(--ink);color:#fff;font-weight:600;font-size:14px;white-space:nowrap;box-shadow:0 14px 30px -12px rgba(10,11,13,.5);transition:background .3s,transform .4s var(--ease)}
        .snd-hint:hover{background:var(--accent)}
        .snd.ping::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1.5px solid var(--accent);animation:ping 1.8s var(--ease) infinite}
        @keyframes ping{0%{transform:scale(.8);opacity:.7}100%{transform:scale(1.7);opacity:0}}
        .copy{position:relative;z-index:2;margin-top:8px;padding-inline:var(--gutter);display:grid;gap:14px;text-align:center;justify-items:center}
        .role{font-weight:800;font-size:clamp(56px,17vw,110px);letter-spacing:-.04em;line-height:.9}
        .sub{font-weight:700;font-size:clamp(20px,2.4vw,32px);letter-spacing:-.02em;color:var(--ink-2)}
        .lede{color:var(--ink-2);max-width:34ch;font-size:18px}
        .cta{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:6px}
        .spec{position:absolute;margin:0;z-index:2;font:500 13px/1.5 var(--f-mono),monospace;text-transform:uppercase;letter-spacing:.06em}
        .spec dt{color:var(--mute)} .spec dd{margin:0;color:var(--ink)}
        .sp-bl{left:var(--gutter);bottom:24px} .sp-br{right:var(--gutter);bottom:24px;text-align:right} .sp-tr{display:none}
        @media (min-width:900px){
          .hero{grid-template-columns:minmax(0,5fr) minmax(0,7fr);align-items:center;padding:0 var(--gutter) 70px}
          .stage{aspect-ratio:var(--ar);max-width:none;grid-column:2;grid-row:1;margin-top:4svh;max-height:92svh}
          .copy{grid-column:1;grid-row:1;text-align:left;justify-items:start;padding:0;margin:0;align-self:center;width:auto;pointer-events:none}
          .copy>*:not(.role){pointer-events:auto}
          .role{font-size:clamp(64px,11vw,200px);margin-right:-8vw;position:relative}
          .cta{justify-content:flex-start}
          .snd{right:8%;bottom:12%}
          .sp-tr{display:block;right:var(--gutter);top:96px;text-align:right}
        }
      `}</style>
    </section>
  );
}
