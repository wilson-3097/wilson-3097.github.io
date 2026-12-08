"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROFILE } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/hooks";
import SectionHead from "../ui/SectionHead";
import Footer from "./Footer";
import { ResumeIcon } from "../ui/Icons";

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

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const sec = useRef<HTMLElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  };

  // 3D: the card stack follows the pointer, flies in from depth on scroll, and 
  useEffect(() => {
    if (prefersReducedMotion() || !sec.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const s = sec.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(".st-card", { opacity: 0, rotateX: 55, y: 90, z: -260 }, { opacity: 1, rotateX: 0, y: 0, z: 0, stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".st", start: "top 90%", end: "top 35%", scrub: true } });
      gsap.fromTo(".st-orb", { y: 120, scale: 0.6 }, { y: -40, scale: 1, ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "bottom bottom", scrub: true } });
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
            <div className="ct-act rv">
              <button className="cpy" onClick={copy} aria-label="Copy email address">
                <span aria-live="polite">{copied ? "Email copied" : "Copy email"}</span>
              </button>
              <a className="ico" href={PROFILE.resume} download aria-label="Download résumé (PDF)" data-tip="Résumé"><ResumeIcon /></a>
            </div>
          </div>
          <div className="st">
            <div className="st-orb" aria-hidden="true" />
            <div className="st-ring" aria-hidden="true" />
            <div className="st-float">
              <ul className="st-stack">
                {rows.map((r, i) => (
                  <li key={r.label} className="st-card" style={{ ["--i" as string]: i }}>
                    <a className="ct-row" href={r.href} onPointerMove={spot} {...(r.ext && { target: "_blank", rel: "noopener noreferrer" })}>
                      <span className="ct-k">{r.label}</span>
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
          .ct-k{position:relative;font-size:13px;color:var(--mute)}
          .ct-v{position:relative;font-size:clamp(17px,1.8vw,22px);font-weight:600;letter-spacing:0;overflow-wrap:anywhere}
          .ct-act{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
          @media (min-width:900px){.ct{grid-template-columns:minmax(0,1fr) minmax(0,.95fr);gap:64px}}
          @media (prefers-reduced-motion:reduce){.st-float,.st-ring{animation:none}.st-stack{transform:none}.st-card:hover{translate:0 0 0}}
        `}</style>
      </section>
      <Footer />
    </>
  );
}
