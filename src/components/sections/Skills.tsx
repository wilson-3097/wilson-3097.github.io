"use client";
import { useState } from "react";
import { GROUPS, SKILLS, TIERS, type Skill } from "@/lib/data";
import SectionHead from "../ui/SectionHead";
import TechLogo, { BRAND } from "../ui/TechLogo";
import { prefersReducedMotion } from "@/lib/hooks";
import { gsap } from "gsap";

const tiles = SKILLS.filter((s) => s.tier < 3);
const order = (a: Skill, b: Skill) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group);

// pointer-follow 3D tilt, eased by GSAP; skipped for touch and reduced motion
const tilt = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  gsap.to(el, { rotateX: -((e.clientY - r.top) / r.height - 0.5) * 12, rotateY: ((e.clientX - r.left) / r.width - 0.5) * 12, duration: 0.5, ease: "power3.out", overwrite: "auto" });
};
const untilt = (e: React.PointerEvent<HTMLElement>) => { gsap.to(e.currentTarget, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "power3.out", overwrite: "auto" }); };

export default function Skills() {
  const [sel, setSel] = useState(tiles[0].name);
  const s = tiles.find((k) => k.name === sel) ?? tiles[0];
  const glow = (k: Skill) => (k.logo && BRAND[k.logo]?.glow) || "#5b6b8c";

  return (
    <section id="skills" className="sec skills" aria-labelledby="skills-h">
      <div className="wrap">
        <SectionHead n="02" label="Skills">
          <span id="skills-h">What I <em>build with.</em></span>
        </SectionHead>
        <div className="layout">
          <div className="tiers">
            {TIERS.map(({ tier, label, note }) => {
              const items = SKILLS.filter((k) => k.tier === tier);
              return (
                <div key={tier} className={`tier t${tier} rv`}>
                  <h3 className="th"><span className="tl">{label}</span><em>{note}</em></h3>
                  {tier < 3 ? (
                    <ul className="tg">
                      {items.slice().sort(order).map((k) => (
                        <li key={k.name} className="tli">
                          <button
                            className={`tile${sel === k.name ? " sel" : ""}`}
                            aria-pressed={sel === k.name}
                            onClick={() => setSel(k.name)}
                            onPointerEnter={(e) => e.pointerType === "mouse" && setSel(k.name)}
                            onPointerMove={tilt}
                            onPointerLeave={untilt}
                            style={{ ["--glow" as string]: glow(k) }}
                          >
                            <span className="lg"><TechLogo name={k.logo!} size={tier === 1 ? 40 : 28} /></span>
                            <span className="nm">{k.name}</span>
                            <span className="gp">{k.group}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="chipgroups">
                      {GROUPS.filter((g) => items.some((k) => k.group === g)).map((g) => (
                        <div key={g} className="cg">
                          <p className="gl">{g}</p>
                          <ul>{items.filter((k) => k.group === g).map((k) => <li key={k.name} className="chip">{k.name}</li>)}</ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="insp" aria-live="polite" aria-atomic="true" key={s.name} style={{ ["--glow" as string]: glow(s) }}>
            <span className="il"><TechLogo name={s.logo!} size={44} /></span>
            <div>
              <p className="tag">Selected</p>
              <h3>{s.name}</h3>
              <p className="d">{s.detail}</p>
              <dl className="meta">
                <div><dt>Area</dt><dd>{s.group}</dd></div>
                <div><dt>Tier</dt><dd>{s.tier === 1 ? "Core" : "Daily tool"}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .layout{display:grid;gap:20px;grid-template-columns:minmax(0,1fr);margin-top:44px;align-items:start}
        .tiers{display:grid;gap:48px;perspective:1200px}
        .tli{perspective:700px}
        .tli>.tile{height:100%}
        .tile{transform-style:preserve-3d;will-change:transform}
        .tile .lg{transform:translateZ(24px)}
        .insp{animation:inspin .5s var(--ease)}
        @keyframes inspin{from{opacity:0;transform:translateY(10px)}}
        @media (prefers-reduced-motion:reduce){.tile{transform:none!important}}
        .th{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 14px;margin-bottom:18px;padding-bottom:14px;border-bottom:1px dashed var(--line)}
        .num{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(52px,7vw,84px);letter-spacing:0;line-height:.9;color:transparent;-webkit-text-stroke:1.5px rgba(13,13,13,.22)}
        .tl{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(26px,3vw,38px);line-height:1.05}
        .th em{font-style:normal;font-size:clamp(16px,1.6vw,20px);color:var(--mute);letter-spacing:0;font-weight:500}
        .tg{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
        .tile{position:relative;width:100%;text-align:left;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:2px 14px;padding:16px 18px;border-radius:22px;background:transparent;box-shadow:inset 0 0 0 1px rgba(13,13,13,.16);transition:box-shadow .3s var(--ease),background .3s,color .3s}
        .tile .lg{grid-row:span 2;width:52px;height:52px;border-radius:50%;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);display:grid;place-items:center}
        .tile .lg svg{color:var(--ink)}
        .tile .nm{font-size:17px;font-weight:650;letter-spacing:0;line-height:1.2;align-self:end}
        .tile .gp{font:500 14px var(--f-sans),system-ui,sans-serif;color:var(--mute);align-self:start;}
        .tile:hover{box-shadow:inset 0 0 0 1.5px var(--ink),0 14px 30px -16px rgba(13,13,13,.3)}
        .tile:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
        .tile{overflow:hidden;background:color-mix(in srgb,var(--glow,#5b6b8c) 5%,#fff)}
        .tile::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,color-mix(in srgb,var(--glow,#5b6b8c) 22%,#fff) 50%,transparent 65%);transform:translateX(-120%);transition:transform .9s var(--ease);pointer-events:none}
        .tile:hover::after,.tile.sel::after{transform:translateX(120%)}
        .tile:hover{background:color-mix(in srgb,var(--glow,#5b6b8c) 12%,#fff);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--glow,#5b6b8c) 70%,#fff),0 22px 40px -18px var(--glow,#5b6b8c)}
        .tile.sel{background:color-mix(in srgb,var(--glow,#5b6b8c) 16%,#fff);box-shadow:inset 0 0 0 2px var(--glow,#5b6b8c),0 24px 44px -16px var(--glow,#5b6b8c)}
        .tile.sel .gp{color:var(--ink-2)}
        .t1 .tile{padding:24px 22px;min-height:124px;background:linear-gradient(140deg,#fff,color-mix(in srgb,var(--glow,#5b6b8c) 14%,#fff));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--glow,#5b6b8c) 45%,#fff),0 20px 40px -24px var(--glow,#5b6b8c);animation:corepulse 4s ease-in-out infinite}
        @keyframes corepulse{50%{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--glow,#5b6b8c) 80%,#fff),0 26px 52px -18px var(--glow,#5b6b8c)}}
        .t1 .tile.sel{animation:none;box-shadow:inset 0 0 0 2.5px var(--glow,#5b6b8c),0 28px 52px -16px var(--glow,#5b6b8c)}
        .t1 .lg{width:64px;height:64px;background:#fff;box-shadow:0 8px 20px -10px var(--glow,#5b6b8c)}
        .t1 .nm{font-size:20px;letter-spacing:0}
        @media (prefers-reduced-motion:reduce){.t1 .tile{animation:none}.tile::after{display:none}}
        .chipgroups{display:grid;gap:14px;padding-top:6px}
        .cg{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:8px 20px}@media (min-width:700px){.cg{grid-template-columns:120px minmax(0,1fr)}}
        .cg ul{display:flex;flex-wrap:wrap;gap:8px}
        .gl{font:500 14px var(--f-sans),system-ui,sans-serif;color:var(--mute);margin:0}
        .chip{display:inline-flex;align-items:center;height:38px;padding:0 18px;border-radius:999px;font-size:14px;font-weight:600;box-shadow:inset 0 0 0 1px var(--line);background:transparent;transition:background .3s var(--ease),color .3s var(--ease)}
        .chip:hover{background:color-mix(in srgb,#5b6b8c 14%,#fff);box-shadow:inset 0 0 0 1px #5b6b8c}
        .insp{position:sticky;bottom:12px;z-index:5;display:flex;gap:14px;align-items:flex-start;padding:18px;border-radius:26px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line),0 30px 60px -28px rgba(13,13,13,.28)}
        .il{flex:none;width:56px;height:56px;border-radius:50%;background:var(--paper);box-shadow:inset 0 0 0 1px var(--line);display:grid;place-items:center}
        .insp h3{font-size:22px;font-weight:700;letter-spacing:0;line-height:1.1;margin-top:6px}
        .insp .d{font-size:15px;color:var(--ink-2);margin-top:8px}
        .meta{margin:14px 0 0;display:grid;gap:4px;font:400 12px/1.4 var(--f-sans),system-ui,sans-serif;}
        .meta div{display:flex;justify-content:space-between;gap:16px;border-bottom:1px dashed var(--line);padding-bottom:4px}
        .meta dt{color:var(--mute)} .meta dd{margin:0;color:var(--ink)}
        @media (min-width:640px){.tg{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media (max-width:999px){.meta{display:none}}
        @media (min-width:1000px){
          .layout{grid-template-columns:minmax(0,1fr) 360px;gap:40px}
          .t1 .tg{grid-template-columns:repeat(3,minmax(0,1fr))}
          .t2 .tg{grid-template-columns:repeat(3,minmax(0,1fr))}
          .insp{position:sticky;top:96px;bottom:auto;flex-direction:column;align-items:flex-start;padding:28px 26px;gap:18px}
          .il{width:84px;height:84px}
          .insp h3{font-size:28px}
          .insp .d{font-size:16px}
          .meta{width:100%;display:grid}
        }
      `}</style>
    </section>
  );
}
