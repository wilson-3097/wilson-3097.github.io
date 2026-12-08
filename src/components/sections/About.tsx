"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROFILE } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/hooks";
import SectionHead from "../ui/SectionHead";

const BARS = [3, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2];

function Lanyard() {
  const swing = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLDivElement>(null);
  const flipP = useRef({ a: 0 }); // flip angle, tweened
  const tiltP = useRef({ x: 0, y: 0 }); // cursor tilt, tweened

  const paint = () => {
    if (card.current) card.current.style.transform = `rotateX(${tiltP.current.x}deg) rotateY(${flipP.current.a + tiltP.current.y}deg)`;
  };
  // flip is a tween on a stationary hit-area, so rotating the card never changes what the pointer is over (that was the spiral)
  useEffect(() => {
    gsap.to(flipP.current, { a: flip ? 180 : 0, duration: prefersReducedMotion() ? 0 : 1, ease: "power3.inOut", overwrite: true, onUpdate: paint });
  }, [flip]);
  const lean = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion() || !hit.current) return;
    const r = hit.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(tiltP.current, { x: -ny * 14, y: nx * 16 * (flip ? -1 : 1), duration: 0.7, ease: "power3.out", overwrite: true, onUpdate: paint });
  };
  const settle = () => gsap.to(tiltP.current, { x: 0, y: 0, duration: 0.9, ease: "power3.out", overwrite: true, onUpdate: paint });
  const [hang, setHang] = useState(40);

  // rope runs up to the top of the section on desktop, short stub on mobile
  useEffect(() => {
    const el = swing.current?.parentElement;
    const section = el?.closest("section");
    if (!el || !section) return;
    const m = () => setHang(innerWidth >= 1000 ? Math.round(el.getBoundingClientRect().top - section.getBoundingClientRect().top) : 40);
    m();
    addEventListener("resize", m);
    return () => removeEventListener("resize", m);
  }, []);

  // damped pendulum: pointer velocity kicks the angle, a spring pulls it back, idle sway on top
  useEffect(() => {
    const el = swing.current;
    if (!el || prefersReducedMotion()) return;
    let angle = 0, vel = 0, lastX = 0, raf = 0, live = false;
    const t0 = performance.now();
    const move = (e: PointerEvent) => {
      if (lastX) vel += Math.max(-40, Math.min(40, e.clientX - lastX)) * 0.0035;
      lastX = e.clientX;
    };
    const loop = (t: number) => {
      vel += -0.012 * angle - 0.02 * vel; // spring + damping (per frame)
      angle = Math.max(-14, Math.min(14, angle + vel));
      const sway = Math.sin((t - t0) / 1300) * 1.4;
      el.style.transform = `rotate(${(angle + sway).toFixed(3)}deg)`;
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !live) { live = true; raf = requestAnimationFrame(loop); }
      if (!e.isIntersecting && live) { live = false; cancelAnimationFrame(raf); }
    });
    io.observe(el);
    addEventListener("pointermove", move, { passive: true });
    return () => { io.disconnect(); removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  const toggle = () => setFlip((f) => !f);
  return (
    <div className="lanyard">
      <div className="swing" ref={swing} style={{ marginTop: -hang }}>
        <div className="rope" aria-hidden="true" style={{ height: hang + 6 }} />
        <div className="strap" aria-hidden="true">
          <div className="strap-txt"><span>{PROFILE.name} · {PROFILE.role} · </span><span>{PROFILE.name} · {PROFILE.role} · </span></div>
        </div>
        <div className="clip" aria-hidden="true" />
        <div
          ref={hit}
          className="id-hit"
          role="button"
          tabIndex={0}
          aria-pressed={flip}
          onClick={toggle}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}
          onPointerEnter={(e) => e.pointerType === "mouse" && setFlip(true)}
          onPointerMove={lean}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") { setFlip(false); settle(); } }}
        >
        <div ref={card} className="id">
          <div className="face front">
            <div className="band">DEVELOPER ID</div>
            <div className="ph"><div className="ring"><Image src="/portrait-bust.webp" alt={`Portrait of ${PROFILE.name}`} width={240} height={300} sizes="128px" /></div></div>
            <h3>{PROFILE.name}</h3>
            <p className="role-l">{PROFILE.role}</p>
            <dl>
              <div><dt>ID No.</dt><dd>{PROFILE.handle}</dd></div>
              <div><dt>Dept.</dt><dd>Backend · AI</dd></div>
              <div><dt>Status</dt><dd>Active since 2021</dd></div>
            </dl>
            <div className="idfoot">
              <div className="bars" aria-hidden="true">{BARS.map((w, i) => <i key={i} style={{ width: w * 1.6 }} />)}</div>
              <div className="holo" aria-hidden="true" />
            </div>
          </div>
          <div className="face back">
            <div className="band">WHAT I AM</div>
            <ul>
              <li>{PROFILE.role}, {PROFILE.employer}</li>
              <li>B.Tech CSE, IIIT Sricity · GPA 8.40</li>
              <li>6 years building backend and AI products</li>
              <li>Curriculum Design Assistant, Claude Agentic Harness, Clickwright</li>
              <li>2nd place, Click-a-thon India 2026</li>
            </ul>
            <p className="sig">{PROFILE.name}</p>
            <p className="found">If found, say hello · {PROFILE.email}</p>
          </div>
        </div>
        </div>
      </div>
      <style>{`
        .lanyard{height:100%;display:flex;justify-content:center;perspective:1200px;min-height:560px}
        .swing{transform-origin:50% 0;display:flex;flex-direction:column;align-items:center;will-change:transform}
        .rope{width:2px;background:var(--faint)}
        .strap{width:30px;height:56px;background:var(--ink);border-radius:4px;overflow:hidden;position:relative}
        .strap-txt{position:absolute;inset:0;display:flex;flex-direction:column;animation:strap 9s linear infinite}
        .strap-txt span{writing-mode:vertical-rl;font:600 9px/30px var(--f-mono),monospace;color:#fff;white-space:nowrap;text-align:left;flex:none;transform:rotate(180deg)}
        @keyframes strap{to{transform:translateY(-50%)}}
        .clip{width:20px;height:26px;border-radius:5px 5px 9px 9px;background:linear-gradient(90deg,#8d8b86,#e2e0db 45%,#9a9893);box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);margin-top:-2px;position:relative;z-index:2}
        .clip::after{content:"";position:absolute;left:50%;bottom:4px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:var(--paper);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
        .id-hit{position:relative;width:300px;height:404px;margin-top:-10px;perspective:1100px;cursor:pointer;border-radius:22px}
        .id{position:relative;width:100%;height:100%;transform-style:preserve-3d;will-change:transform;border-radius:22px}
        .face{position:absolute;inset:0;border-radius:22px;background:#fff;box-shadow:inset 0 0 0 1px var(--line),0 30px 60px -20px rgba(13,13,13,.28);backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;display:flex;flex-direction:column;align-items:center}
        .back{transform:rotateY(180deg);align-items:stretch}
        .band{background:var(--ink);color:#fff;font:500 11px/34px var(--f-mono),monospace;letter-spacing:.28em;text-align:center;width:100%}
        .ph{margin-top:20px}
        .ring{width:136px;height:164px;padding:4px;border-radius:26px;background:linear-gradient(160deg,#cfcdc8,#f2f0ec 50%,#b9b7b2);box-shadow:0 0 0 6px rgba(13,13,13,.04),0 10px 30px rgba(13,13,13,.14);overflow:hidden}
        .ring img{width:100%;height:100%;object-fit:cover;border-radius:22px;transition:transform .8s var(--ease);display:block}
        .id:hover .ring img{transform:scale(1.07)}
        .front h3{font-family:var(--f-display),Georgia,serif;font-weight:400;margin-top:14px;font-size:24px;letter-spacing:-.01em;line-height:1.1}
        .role-l{font-size:13px;color:var(--mute)}
        .front dl{margin:10px 0 0;width:100%;padding:0 26px;display:grid;gap:3px;font:400 11px/1.4 var(--f-mono),monospace}
        .front dl div{display:flex;justify-content:space-between;border-bottom:1px dashed var(--line);padding-bottom:3px}
        dt{color:var(--mute)} dd{margin:0;color:var(--ink)}
        .idfoot{margin-top:auto;width:100%;padding:0 26px 18px;display:flex;justify-content:space-between;align-items:flex-end}
        .bars{display:flex;gap:1.6px;height:30px;align-items:stretch}
        .bars i{background:var(--ink);display:block}
        .holo{width:36px;height:36px;border-radius:50%;background:conic-gradient(#d8d6d1,#f7f6f3,#a9a6a0,#eceae6,#c9c7c2,#d8d6d1);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
        .back ul{margin:20px 22px 0;display:grid;gap:10px;font-size:14px;line-height:1.35}
        .back li{padding-left:14px;position:relative}
        .back li::before{content:"";position:absolute;left:0;top:.55em;width:5px;height:5px;border-radius:50%;background:var(--ink)}
        .sig{margin:auto 22px 0;font-weight:800;font-size:26px;letter-spacing:0;line-height:1;color:var(--ink)}
        .found{margin:10px 22px 20px;font:400 10.5px/1.4 var(--f-mono),monospace;color:var(--mute);border-top:1px dashed var(--line);padding-top:10px}
        @media (max-width:380px){.id-hit,.face{width:280px}}
      `}</style>
    </div>
  );
}

const CHAPTERS = [
  { n: "I", k: "The problem", h: "Planning took hours.", p: "Teachers lost evenings turning one idea into a multi-week plan." },
  { n: "II", k: "What I own", h: "Four products, end to end.", p: "Problem framing, architecture, delivery and outcomes. One backend across 12 modules, and the PostgreSQL layer underneath.", chips: ["Curriculum Design Assistant", "Curriculum Insights", "Curriculum Publishing", "Student Plans"] },
  { n: "III", k: "Time given back", h: "", p: "less planning effort across thousands of schools. Hours returned for teaching and creativity.", big: 90 },
] as const;

const COUNTS = [
  { to: 4, label: "products owned" },
  { to: 12, label: "backend modules" },
  { to: 6, label: "years building" },
];

// 3D tilt on the inner wrapper (the outer one is driven by GSAP scroll)
const tilt = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `perspective(800px) rotateX(${(-ny * 9).toFixed(2)}deg) rotateY(${(nx * 11).toFixed(2)}deg) translateZ(10px)`;
};
const untilt = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.transform = ""; };

// pointer-following light on a fact card (CSS vars only)
const spot = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

export default function About() {
  const root = useRef<HTMLElement>(null);

  // words light up as you read down, fact cards fly in from depth, numbers count up once
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (prefersReducedMotion()) { el.querySelectorAll<HTMLElement>(".mx-n").forEach((n) => (n.textContent = n.dataset.to ?? "")); return; }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const wide = matchMedia("(min-width:1000px)").matches;
      gsap.fromTo(".chap", { opacity: 0, rotateY: wide ? -38 : 0, rotateX: wide ? 0 : 30, x: wide ? -90 : 0, y: wide ? 30 : 50, z: -220 }, { opacity: 1, rotateY: 0, rotateX: 0, x: 0, y: 0, z: 0, stagger: 0.18, ease: "none", scrollTrigger: { trigger: ".chaps", start: "top 88%", end: "top 35%", scrub: true } });
      gsap.fromTo(".chline", { scaleY: 0 }, { scaleY: 1, ease: "none", transformOrigin: "50% 0", scrollTrigger: { trigger: ".chaps", start: "top 75%", end: "bottom 60%", scrub: true } });
      gsap.fromTo(".cnt", { opacity: 0, rotateY: wide ? 38 : 0, rotateX: wide ? 0 : 30, x: wide ? 90 : 0, z: -220 }, { opacity: 1, rotateY: 0, rotateX: 0, x: 0, z: 0, stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".cnts", start: "top 90%", end: "top 40%", scrub: true } });
      gsap.fromTo(".fact", { opacity: 0, rotateX: 50, y: 60, z: -200 }, { opacity: 1, rotateX: 0, y: 0, z: 0, stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".facts", start: "top 90%", end: "top 40%", scrub: true } });
      el.querySelectorAll<HTMLElement>(".mx-n").forEach((n) => {
        const to = Number(n.dataset.to), o = { v: 0 };
        gsap.to(o, { v: to, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: n, start: "top 90%", once: true }, onUpdate: () => (n.textContent = String(Math.round(o.v))) });
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={root} className="sec about" aria-labelledby="about-h">
      <div className="wrap">
        <SectionHead n="01" label="About">
          <span id="about-h">Hours of planning, <em>down to minutes.</em></span>
        </SectionHead>
        <p className="lead">Hi, I&apos;m {PROFILE.first}. I own products end to end, so people get their time back.</p>
        <div className="grid">
          <div className="left">
            <div className="chaps">
              <span className="chline" aria-hidden="true" />
              {CHAPTERS.map((c) => (
                <div key={c.n} className="chap">
                  <div className="ci" onPointerMove={tilt} onPointerLeave={untilt}>
                    <span className="mono-k">{c.n} · {c.k}</span>
                    {"big" in c ? (
                      <p className="bigp"><span className="mx-v"><span className="mx-n" data-to={c.big}>{c.big}</span>%</span></p>
                    ) : <h3>{c.h}</h3>}
                    <p>{c.p}</p>
                    {"chips" in c && <ul className="chips">{c.chips.map((x) => <li key={x}>{x}</li>)}</ul>}
                  </div>
                </div>
              ))}
            </div>
            <div className="btns">
              <a className="btn btn-primary" href={PROFILE.resume} download>Résumé</a>
              <a className="btn" href={PROFILE.github} target="_blank" rel="noopener noreferrer">GitHub</a>
              <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            </div>
          </div>
          <Lanyard />
          <aside className="right" aria-label="Quick facts">
            <ul className="cnts" aria-label="At a glance">
              {COUNTS.map((c) => (
                <li key={c.label} className="cnt"><div className="ci" onPointerMove={tilt} onPointerLeave={untilt}><span className="cn mx-v"><span className="mx-n" data-to={c.to}>{c.to}</span></span><span className="mx-l">{c.label}</span></div></li>
              ))}
            </ul>
            <h3 className="tag">Quick facts</h3>
            <dl className="facts">
              <div className="fact" onPointerMove={spot}><dt>Location</dt><dd>{PROFILE.location}</dd></div>
              <div className="fact" onPointerMove={spot}><dt>Education</dt><dd>B.Tech CSE, IIIT Sricity (2021)</dd></div>
              <div className="fact" onPointerMove={spot}><dt>Current role</dt><dd>{PROFILE.role}, {PROFILE.employer}</dd></div>
              <div className="fact" onPointerMove={spot}><dt>Email</dt><dd><a href={PROFILE.emailHref} className="u">{PROFILE.email}</a></dd></div>
            </dl>
            <blockquote>{PROFILE.quote}</blockquote>
          </aside>
        </div>

      </div>
      <style>{`
        .about{overflow:clip}
        .lead{margin-top:20px;max-width:44ch;font-size:clamp(19px,1.8vw,24px);line-height:1.4;color:var(--ink-2)}
        .about .grid{display:grid;gap:48px;margin-top:56px;grid-template-columns:minmax(0,1fr)}
        .about .left{display:flex;flex-direction:column;gap:18px;align-items:flex-start}
        .hi{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(28px,3vw,40px);letter-spacing:0;line-height:1.05}
        .about .left p{color:var(--ink-2)}
        .chaps{position:relative;display:grid;gap:12px;perspective:1000px;width:100%;padding-left:22px}
        .chline{position:absolute;left:5px;top:10px;bottom:10px;width:2px;background:var(--ink);transform-origin:50% 0;border-radius:2px}
        .chap{transform-style:preserve-3d;will-change:transform,opacity}
        .chap .ci,.cnt .ci{transition:transform .35s var(--ease),box-shadow .3s;will-change:transform}
        .chap .ci{position:relative;padding:16px 20px;border-radius:18px;background:rgba(255,255,255,.66);box-shadow:inset 0 0 0 1px var(--line),0 18px 36px -26px rgba(10,11,13,.35)}
        .chap .ci:hover{box-shadow:inset 0 0 0 1.5px var(--ink),0 26px 44px -22px rgba(10,11,13,.45)}
        .chap .ci::before{content:"";position:absolute;left:-23px;top:22px;width:12px;height:12px;border-radius:50%;background:var(--paper);box-shadow:0 0 0 2px var(--ink)}
        .mono-k{font:500 12px var(--f-mono),monospace;color:var(--mute);letter-spacing:.04em}
        .chap h3{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(22px,2vw,26px);line-height:1.1;margin:6px 0 6px}
        .chap p{font-size:15px;color:var(--ink-2);margin:0}
        .chap .bigp{margin:6px 0 4px}
        .chap .bigp .mx-v{font-size:clamp(48px,5vw,68px);color:var(--accent,#ff6a2b)}
        .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
        .chips li{font-size:12.5px;font-weight:600;padding:5px 11px;border-radius:99px;box-shadow:inset 0 0 0 1px var(--line);background:#fff}
        .cnts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;perspective:900px}
        .cnt{transform-style:preserve-3d;will-change:transform,opacity}
        .cnt .ci{padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.7);box-shadow:inset 0 0 0 1px var(--line)}
        .cnt .ci:hover{box-shadow:inset 0 0 0 1.5px var(--ink),0 18px 30px -20px rgba(10,11,13,.4)}
        .cnt .cn{font-size:clamp(34px,3.4vw,46px)}
        .cnt .mx-l{margin-top:4px;font-size:12.5px;max-width:none}
        @media (prefers-reduced-motion:reduce){.chap .ci,.cnt .ci{transition:none}}
        .btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}
        .right{display:flex;flex-direction:column;gap:16px;perspective:900px}
        .facts{margin:0;display:grid;gap:10px;transform-style:preserve-3d}
        .fact{--mx:50%;--my:50%;position:relative;display:grid;gap:2px;padding:14px 18px;border-radius:18px;background:rgba(255,255,255,.62);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden;transition:translate .5s var(--ease),box-shadow .3s}
        .fact::before{content:"";position:absolute;inset:0;background:radial-gradient(180px circle at var(--mx) var(--my),rgba(10,11,13,.1),transparent 70%);opacity:0;transition:opacity .3s}
        .fact:hover{translate:6px 0;box-shadow:inset 0 0 0 1.5px var(--ink),0 18px 30px -20px rgba(10,11,13,.4)}
        .fact:hover::before{opacity:1}
        .right dt{position:relative;font:500 14px var(--f-sans),system-ui,sans-serif;color:var(--mute)}
        .right dd{position:relative;margin:0;font-weight:600;overflow-wrap:anywhere}
        .u{text-decoration:underline;text-underline-offset:3px}
        blockquote{margin:6px 0 0;font-weight:700;font-size:22px;letter-spacing:0;line-height:1.15;color:var(--ink)}
                .mx-v{font-family:var(--f-display),Georgia,serif;font-weight:400;display:block;font-size:clamp(48px,6vw,92px);letter-spacing:0;line-height:1;font-variant-numeric:tabular-nums}
        .mx-l{display:block;margin-top:10px;max-width:22ch;font-size:14px;color:var(--ink-2)}
        @media (min-width:1000px){.about .grid{grid-template-columns:minmax(0,1fr) 320px minmax(0,1fr);gap:48px;align-items:stretch}}
      `}</style>
    </section>
  );
}
