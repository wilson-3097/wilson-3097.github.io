"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { NAV, PROFILE } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/hooks";
import { scrollToTarget } from "@/lib/scroll";
import SectionHead from "../ui/SectionHead";

const Hop = ({ text }: { text: string }) => (
  <>
    {text.split("").map((c, i) =>
      c === " " ? " " : (
        <span key={i} className="hop" aria-hidden="true">{c}</span>
      ),
    )}
  </>
);

// pointer-following light on a card (CSS vars only)
const spot = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

const THOUGHT = "Build the simple version first. Then make it survive production.";

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const sec = useRef<HTMLElement>(null);
  const foot = useRef<HTMLElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  };

  // 3D: the card stack follows the pointer, flies in from depth on scroll, and the footer name rises at the end
  useEffect(() => {
    if (prefersReducedMotion() || !sec.current || !foot.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const s = sec.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(".st-card", { opacity: 0, rotateX: 55, y: 90, z: -260 }, { opacity: 1, rotateX: 0, y: 0, z: 0, stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".st", start: "top 90%", end: "top 35%", scrub: true } });
      gsap.fromTo(".st-orb", { y: 120, scale: 0.6 }, { y: -40, scale: 1, ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "bottom bottom", scrub: true } });
      gsap.fromTo(".fw", { yPercent: 45, opacity: 0.4 }, { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: foot.current, start: "top bottom", end: "bottom bottom", scrub: true } });
    }, s.parentElement ?? s);
    const mv = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(".st-stack", { rotateY: -14 + nx * 24, rotateX: 6 - ny * 16, duration: 0.9, ease: "power3.out", overwrite: "auto" });
      gsap.to(".st-orb", { x: nx * -50, duration: 1.2, ease: "power3.out", overwrite: "auto" });
    };
    addEventListener("pointermove", mv, { passive: true });
    return () => { removeEventListener("pointermove", mv); ctx.revert(); };
  }, []);

  const rows: { label: string; value: string; href: string; ext?: boolean }[] = [
    { label: "Email", value: PROFILE.email, href: PROFILE.emailHref },
    { label: "Phone", value: PROFILE.phone, href: PROFILE.phoneHref },
    { label: "LinkedIn", value: PROFILE.linkedinLabel, href: PROFILE.linkedin, ext: true },
    { label: "GitHub", value: PROFILE.githubLabel, href: PROFILE.github, ext: true },
  ];

  return (
    <>
      <section id="contact" ref={sec} className="sec contact" aria-labelledby="contact-h">
        <div className="wrap ct">
          <div className="ct-l">
            <SectionHead n="06" label="Contact">
              <span className="sr-only" id="contact-h">Get in touch.</span>
              <span aria-hidden="true"><Hop text="Get in" /> <em><Hop text="touch." /></em></span>
            </SectionHead>
            <p className="ct-sub rv">{PROFILE.location}. Backend and AI products, built from scratch.</p>
            <button className="cpy rv" onClick={copy} aria-label="Copy email address">
              <span aria-live="polite">{copied ? "Email copied" : "Copy email"}</span>
            </button>
          </div>
          <div className="st">
            <div className="st-orb" aria-hidden="true" />
            <div className="st-ring" aria-hidden="true" />
            <div className="st-float">
              <ul className="st-stack">
                {rows.map((r, i) => (
                  <li key={r.label} className="st-card" style={{ ["--i" as string]: i }}>
                    <a className="ct-row" href={r.href} onPointerMove={spot} {...(r.ext && { target: "_blank", rel: "noopener noreferrer" })}>
                      <span className="ct-k mono">{r.label}</span>
                      <span className="ct-v">{r.value}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <style>{`
          .contact{overflow-x:clip}
          .contact .h2{font-size:clamp(40px,6vw,92px)}
          .ct{display:grid;gap:40px;grid-template-columns:minmax(0,1fr);align-items:center}
          .ct-sub{margin-top:20px;max-width:34ch;color:var(--ink-2);font-size:16px}
          .cpy{margin-top:20px;height:44px;padding:0 20px;border-radius:999px;font-weight:600;font-size:14px;box-shadow:inset 0 0 0 1.5px var(--ink);transition:background .3s,color .3s}
          .cpy:hover{background:var(--ink);color:#fff}
          .hop{display:inline-block;transition:transform .5s var(--ease)}
          .hop:hover{transform:translateY(-.18em);transition-duration:.15s}
          .st{position:relative;perspective:1300px;padding:20px 0 40px}
          .st-float{animation:stfloat 7s ease-in-out infinite}
          @keyframes stfloat{50%{translate:0 -12px}}
          .st-stack{display:grid;gap:12px;transform-style:preserve-3d;transform:rotateY(-14deg) rotateX(6deg)}
          .st-card{transform-style:preserve-3d;translate:0 0 calc(var(--i) * 26px)}
          .st-orb{position:absolute;right:-6%;top:-6%;width:clamp(120px,16vw,220px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 28%,#fff,rgba(160,172,196,.55) 55%,rgba(110,122,150,.5));box-shadow:0 40px 70px -30px rgba(10,11,13,.45);transform:translateZ(-120px)}
          .st-ring{position:absolute;left:-4%;bottom:0;width:clamp(120px,15vw,210px);aspect-ratio:1;border-radius:50%;border:2px solid rgba(10,11,13,.16);animation:stspin 14s linear infinite}
          @keyframes stspin{from{transform:rotateX(70deg) rotateZ(0)}to{transform:rotateX(70deg) rotateZ(360deg)}}
          .ct-row{--mx:50%;--my:50%;position:relative;display:grid;gap:2px;padding:18px 22px;border-radius:20px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:inset 0 0 0 1px var(--line),0 24px 40px -26px rgba(10,11,13,.35);overflow:hidden;transition:translate .5s var(--ease),box-shadow .3s}
          .ct-row::before{content:"";position:absolute;inset:0;background:radial-gradient(220px circle at var(--mx) var(--my),rgba(10,11,13,.12),transparent 70%);opacity:0;transition:opacity .3s}
          .st-card:hover{translate:0 0 calc(var(--i) * 26px + 60px)}
          .ct-row:hover{box-shadow:inset 0 0 0 1.5px var(--ink),0 34px 50px -24px rgba(10,11,13,.45)}
          .ct-row:hover::before{opacity:1}
          .st-card{transition:translate .5s var(--ease)}
          .ct-k{position:relative;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
          .ct-v{position:relative;font-size:clamp(17px,1.8vw,22px);font-weight:600;letter-spacing:-.02em;overflow-wrap:anywhere}
          @media (min-width:900px){.ct{grid-template-columns:minmax(0,1fr) minmax(0,.95fr);gap:64px}}
          @media (prefers-reduced-motion:reduce){.st-float,.st-ring{animation:none}.st-stack{transform:none}.st-card:hover{translate:0 0 0}}
        `}</style>
      </section>
      <footer ref={foot} className="sitefoot">
        <div className="wrap">
          <p className="ft-thought">{THOUGHT}</p>
        </div>
        <div className="wrap ft">
          <p className="ft-name">{PROFILE.name}<span>{PROFILE.role}, {PROFILE.employer}</span></p>
          <nav aria-label="Footer" className="ft-nav">
            {NAV.map((n) => (
              <a key={n.id} href={`#${n.id}`} onClick={(e) => { e.preventDefault(); scrollToTarget(n.id); }}>{n.label}</a>
            ))}
          </nav>
          <a className="ft-top" href="#top" onClick={(e) => { e.preventDefault(); scrollToTarget("top"); }}>Back to top</a>
        </div>
        <div className="fw" aria-hidden="true">{PROFILE.name.toUpperCase()}</div>
        <p className="wrap ft-c">© {new Date().getFullYear()} {PROFILE.name}. Built with Next.js, GSAP and Lenis.</p>
        <style>{`
          .sitefoot{position:relative;overflow:hidden;border-top:1px solid var(--line);padding-top:40px;font-size:14px}
          .ft-thought{max-width:22ch;font-weight:800;font-size:clamp(26px,3.6vw,52px);letter-spacing:-.04em;line-height:1.02;margin-bottom:36px}
          .ft{display:grid;gap:20px;align-items:start}
          .ft-name{font-weight:700;font-size:18px;letter-spacing:-.02em}
          .ft-name span{display:block;font-weight:500;font-size:14px;color:var(--mute);letter-spacing:0}
          .ft-nav{display:flex;flex-wrap:wrap;gap:6px 20px}
          .sitefoot a{position:relative;width:fit-content;color:var(--ink-2);transition:color .3s}
          .sitefoot a::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:1.5px;background:var(--ink);transform:scaleX(0);transform-origin:left;transition:transform .5s var(--ease)}
          .sitefoot a:hover{color:var(--ink)}
          .sitefoot a:hover::after{transform:scaleX(1)}
          .fw{margin-top:24px;text-align:center;font-weight:800;font-size:min(12.6vw,210px);letter-spacing:-.04em;line-height:.8;white-space:nowrap;color:transparent;-webkit-text-stroke:1.5px rgba(10,11,13,.22);user-select:none;pointer-events:none}
          .ft-c{position:relative;z-index:1;padding-block:14px 22px;color:var(--mute);font-size:14px}
          @media (min-width:800px){.ft{grid-template-columns:1.2fr 1.4fr auto;align-items:center}.ft-top{justify-self:end}}
        `}</style>
      </footer>
    </>
  );
}
