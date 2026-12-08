"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROFILE } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/hooks";
import { GitHubIcon, LinkedInIcon, MailIcon, PhoneIcon, ResumeIcon } from "../ui/Icons";

const THOUGHT = "The best way to predict the future is to invent it.";
const CMDS = [
  { cmd: "open email", href: PROFILE.emailHref, out: PROFILE.email },
  { cmd: "open linkedin", href: PROFILE.linkedin, out: PROFILE.linkedinLabel, ext: true },
  { cmd: "open github", href: PROFILE.github, out: PROFILE.githubLabel, ext: true },
  { cmd: "open resume", href: PROFILE.resume, out: "Wilson-Patro-Resume.pdf", dl: true },
];
const PROMPT = "wilson@bengaluru ~ $";

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const [time, setTime] = useState(""); // empty on the server and first paint: hydration-safe
  const [night, setNight] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  };

  // live Bengaluru time, once a second
  useEffect(() => {
    const tick = () => {
      const t = clock.format(new Date());
      setTime(t);
      const h = Number(t.slice(0, 2));
      setNight(h >= 19 || h < 6);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // terminal typing, avatar rise (scrubbed) and lean (pointer). All off for reduced motion.
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);
    const cur = el.querySelector<HTMLElement>(".f-cur");
    const lines = [...el.querySelectorAll<HTMLElement>(".f-tl")];
    const cmds = lines.map((l) => l.querySelector<HTMLElement>(".f-cm")!);
    const outs = lines.map((l) => l.querySelector<HTMLElement>(".f-ou")!);
    cmds.forEach((c) => (c.textContent = ""));
    gsap.set(outs, { opacity: 0 });
    let started = false;
    const type = () => {
      if (started || !cur) return;
      started = true;
      const tl = gsap.timeline({ delay: 0.3 });
      lines.forEach((l, i) => {
        const full = CMDS[i].cmd, o = { n: 0 };
        tl.call(() => { cmds[i].after(cur); })
          .to(o, { n: full.length, duration: full.length * 0.06, ease: "none", onUpdate: () => { cmds[i].textContent = full.slice(0, Math.round(o.n)); } })
          .to(outs[i], { opacity: 1, duration: 0.4 }, "+=0.12")
          .to({}, { duration: 0.35 });
      });
      tl.call(() => { el.querySelector(".f-ps")?.append(cur); });
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { type(); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el.querySelector(".f-term")!);

    const ctx = gsap.context(() => {
      const peek = el.querySelector<HTMLElement>(".f-peek");
      if (peek && matchMedia("(min-width:900px)").matches) {
        gsap.fromTo(peek, { yPercent: 62 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom bottom", scrub: true } });
      }
    }, el);
    const fine = matchMedia("(hover:hover) and (pointer:fine) and (min-width:900px)").matches;
    const peek = el.querySelector<HTMLElement>(".f-peek");
    let mv: ((e: PointerEvent) => void) | null = null;
    if (fine && peek) {
      const rot = gsap.quickTo(peek, "rotation", { duration: 0.9, ease: "power3.out" });
      const px = gsap.quickTo(peek, "x", { duration: 0.9, ease: "power3.out" });
      mv = (e) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const nx = (e.clientX / innerWidth - 0.5) * 2; // -1 .. 1: he leans toward the pointer
        rot(nx * 5); px(nx * 22);
      };
      addEventListener("pointermove", mv, { passive: true });
    }
    return () => { io.disconnect(); ctx.revert(); if (mv) removeEventListener("pointermove", mv); };
  }, []);

  return (
    <footer ref={root} className={`sitefoot${night ? " night" : ""}`}>
      <div className="wrap f-fgrid">
        <div className="f-fl">
          <h2 className="h2 ft-cta">Let&apos;s build something.</h2>
          <div className="f-fact">
            <a className="ico" href={PROFILE.emailHref} aria-label={`Email ${PROFILE.email}`} data-tip="Email"><MailIcon /></a>
            <a className="ico" href={PROFILE.linkedin} aria-label="LinkedIn" data-tip="LinkedIn" target="_blank" rel="noopener noreferrer"><LinkedInIcon /></a>
            <a className="ico" href={PROFILE.github} aria-label="GitHub" data-tip="GitHub" target="_blank" rel="noopener noreferrer"><GitHubIcon /></a>
            <a className="ico" href={PROFILE.resume} download aria-label="Download résumé (PDF)" data-tip="Résumé"><ResumeIcon /></a>
            <a className="ico" href={PROFILE.phoneHref} aria-label={`Call ${PROFILE.phone}`} data-tip="Call"><PhoneIcon /></a>
            <button type="button" className="btn" onClick={copy}>{copied ? "Copied" : "Copy email"}</button>
            <span className="sr-only" role="status" aria-live="polite">{copied ? "Email address copied" : ""}</span>
          </div>
          <p className="f-loc">
            <i className="f-dotl" aria-hidden="true" />
            Based in Bengaluru
            <time className="f-clk" suppressHydrationWarning>{time ? `${time} IST` : "--:--:-- IST"}</time>
          </p>
        </div>
        <div className="f-term" role="group" aria-label="Contact links">
          <div className="f-tbar" aria-hidden="true"><i /><i /><i /></div>
          <ul>
            {CMDS.map((c) => (
              <li key={c.cmd}>
                <a className="f-tl" href={c.href} aria-label={`${c.cmd}: ${c.out}`} {...(c.ext && { target: "_blank", rel: "noopener noreferrer" })} {...(c.dl && { download: true })}>
                  <span className="f-pr" aria-hidden="true">{PROMPT}</span>{" "}
                  <span className="f-cm" aria-hidden="true">{c.cmd}</span>
                  <span className="f-ou" aria-hidden="true"> {c.out}</span>
                </a>
              </li>
            ))}
            <li className="f-ps" aria-hidden="true"><span className="f-pr">{PROMPT}</span> <i className="f-cur" /></li>
          </ul>
        </div>
      </div>
      <div className="wrap f-fq">
        <p className="ft-thought">{THOUGHT}</p>
        <p className="ft-by">Alan Kay</p>
      </div>
      <div className="wrap ft">
        <p className="ft-c">© {new Date().getFullYear()} {PROFILE.name}. Built with Next.js, GSAP and Lenis.</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="f-peek" src="/portrait-bust.webp" alt="" aria-hidden="true" width={480} height={600} loading="lazy" />
      <style>{`
        .sitefoot{position:relative;overflow:hidden;border-top:1px solid var(--line);padding-top:clamp(64px,10vh,110px);font-size:15px;background:linear-gradient(180deg,transparent,rgba(190,205,235,.28));transition:background 1.2s}
        .sitefoot.night{background:linear-gradient(180deg,transparent,rgba(120,140,185,.38))}
        .sitefoot .wrap{position:relative;z-index:2}
        .f-fgrid{display:grid;gap:40px;align-items:start}
        .ft-cta{font-size:clamp(42px,9.5vw,120px);line-height:1.04;max-width:11ch}
        .f-fact{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:28px}
        .f-fact .btn{height:46px}
        .f-loc{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-top:22px;color:var(--ink-2);font-weight:500}
        .f-dotl{width:8px;height:8px;border-radius:50%;background:#2e9e6b;box-shadow:0 0 0 4px rgba(46,158,107,.18)}
        .f-clk{font:500 14px var(--f-mono),monospace;color:var(--mute);font-variant-numeric:tabular-nums;min-width:11ch}
        .f-term{background:#0e1624;color:#cfd9ea;border-radius:18px;padding:0 0 18px;box-shadow:0 30px 60px -30px rgba(10,20,50,.55);font:400 13.5px/1.9 var(--f-mono),monospace;overflow:hidden;max-width:560px;width:100%}
        .f-tbar{display:flex;gap:6px;padding:12px 16px;background:rgba(255,255,255,.05)}
        .f-tbar i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22)}
        .f-term ul{padding:14px 18px 0;display:grid;gap:2px}
        .f-term .f-tl{display:block;color:#e8eef9;white-space:normal;overflow-wrap:anywhere;padding:1px 0}
        .sitefoot .f-term a::after{display:none}
        .f-term .f-pr{color:#7fd1c0}
        .f-term .f-ou{color:#8696b2}
        .f-term .f-tl:hover .f-cm,.f-term .f-tl:focus-visible .f-cm{text-decoration:underline;text-underline-offset:3px}
        .f-term .f-tl:focus-visible{outline-offset:2px}
        .f-cur{display:inline-block;width:.6em;height:1.1em;vertical-align:-.18em;background:#cfd9ea;animation:f-blink 1.05s steps(1) infinite}
        @keyframes f-blink{50%{opacity:0}}
        .f-fq{margin-top:clamp(56px,9vh,96px)}
        .ft-thought{font-family:var(--f-display),Georgia,serif;font-weight:400;max-width:22ch;font-size:clamp(24px,3.3vw,46px);letter-spacing:-.01em;line-height:1.1;margin-bottom:12px}
        .ft-by{color:var(--mute);font-weight:500;font-size:14px;margin-bottom:44px}
        .ft{display:grid;gap:14px;padding-bottom:26px}
        .sitefoot .f-term a{position:relative;width:fit-content}
        .ft-c{color:var(--mute);font-size:14px}
        .f-peek{position:absolute;z-index:1;right:var(--gutter);bottom:0;width:clamp(130px,34vw,170px);height:auto;pointer-events:none;transform-origin:50% 100%;transform:translateY(6%)}
        @media (max-width:899px){.ft-c{max-width:calc(100% - 150px)}}
        @media (min-width:900px){
          .f-fgrid{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:64px;align-items:center}
          .f-term{justify-self:end}
          .f-peek{width:clamp(240px,24vw,360px);right:max(var(--gutter),6vw);transform:none}
        }
        @media (prefers-reduced-motion:reduce){.f-cur{animation:none}}
      `}</style>
    </footer>
  );
}
