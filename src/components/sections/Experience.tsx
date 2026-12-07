"use client";
import { useCallback, useRef } from "react";
import { TIMELINE } from "@/lib/data";
import { useScrollProgress } from "@/lib/hooks";
import SectionHead from "../ui/SectionHead";

export default function Experience() {
  const list = useRef<HTMLOListElement>(null);
  const fill = useRef<HTMLSpanElement>(null);

  // spine scales with scroll progress; a stop lights up once the spine reaches it
  const onProgress = useCallback((p: number, el: HTMLOListElement) => {
    if (fill.current) fill.current.style.transform = `scaleY(${p})`;
    const h = el.offsetHeight;
    el.querySelectorAll<HTMLElement>(":scope > li").forEach((li) => li.classList.toggle("lit", li.offsetTop + 8 <= p * h));
  }, []);
  useScrollProgress(list, onProgress);

  return (
    <section id="experience" className="sec exp" aria-labelledby="exp-h">
      <div className="wrap">
        <SectionHead n="04" label="Experience & education">
          <span id="exp-h">Experience <em>so far.</em></span>
        </SectionHead>
        <ol className="path" ref={list}>
          <span className="spine" aria-hidden="true"><span ref={fill} /></span>
          {TIMELINE.map((s) => (
            <li key={s.when + s.title}>
              <span className="dot" aria-hidden="true" />
              <div className="when">
                <span className="yr" aria-hidden="true">{s.when.match(/\d{4}/)?.[0]}</span>
                <span className="mono">{s.when}</span>
              </div>
              <div className="what">
                <h3>{s.title}</h3>
                <p className="place">{s.place}</p>
                <ul className="det">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
              </div>
            </li>
          ))}
          <li className="next lit-always">
            <span className="dot" aria-hidden="true" />
            <div className="nxt">
              <p className="nxt-h">Next: <em className="acc">your team?</em></p>
              <a className="btn btn-primary" href="#contact">Let&apos;s talk</a>
            </div>
          </li>
        </ol>
      </div>
      <style>{`
        .path{position:relative;margin-top:64px;padding-left:34px}
        .path{perspective:1100px}
        .spine{position:absolute;left:5px;top:6px;bottom:6px;width:2px;background:var(--line)}
        .spine span{display:block;height:100%;background:linear-gradient(var(--ink),#6b7280);transform-origin:top;transform:scaleY(0);box-shadow:0 0 12px 1px rgba(10,11,13,.25)}
        .path>li{position:relative;display:grid;gap:8px;padding-bottom:52px;opacity:1;transform:translate3d(0,40px,-120px) rotateX(14deg);transform-origin:50% 0;transition:opacity .8s var(--ease),transform 1s var(--ease)}
        .path>li.lit,.path>li.lit-always{opacity:1;transform:none}
        .what{transition:transform 1s var(--ease) .1s}
        .path>li:not(.lit):not(.lit-always) .what{transform:translateX(24px)}
        @media (prefers-reduced-motion:reduce){.path>li{opacity:1!important;transform:none!important}.path>li .what{transform:none!important}.spine span{transform:none!important}}
        .what h3{color:var(--mute);transition:color .6s var(--ease)}
        .path>li.lit h3,.path>li.lit-always h3{color:var(--ink)}
        .dot{position:absolute;left:-34px;top:7px;width:12px;height:12px;border-radius:50%;background:var(--paper);box-shadow:inset 0 0 0 2px var(--faint);transition:all .5s var(--ease)}
        .path>li.lit .dot{background:var(--ink);box-shadow:0 0 0 5px rgba(10,11,13,.12),0 0 16px 3px rgba(10,11,13,.25)}
        .when{display:grid;gap:4px;font-size:13px;color:var(--mute);padding-top:4px}
        .yr{font-weight:800;font-size:clamp(56px,9vw,120px);letter-spacing:-.05em;line-height:.85;color:transparent;-webkit-text-stroke:1.5px rgba(10,11,13,.3);transition:-webkit-text-stroke-color .6s var(--ease),color .6s var(--ease)}
        .path>li.lit .yr{color:var(--ink);-webkit-text-stroke-color:var(--ink)}
        .what h3{font-size:clamp(24px,2.6vw,34px);font-weight:700;letter-spacing:-.04em;line-height:1.1}
        .place{color:var(--ink-2);font-weight:500;margin-top:4px}
        .det{color:var(--ink-2);margin-top:10px;max-width:62ch;display:grid;gap:6px}
        .path .det li{display:block;padding:0 0 0 16px;position:relative;font-size:16px}
        .det li::before{content:"";position:absolute;left:0;top:.7em;width:6px;height:6px;border-radius:50%;background:var(--faint)}
        .next{padding-bottom:0}
        .nxt{border:1.5px dashed var(--faint);border-radius:26px;padding:28px;display:grid;gap:12px;justify-items:start;max-width:560px}
        .nxt-h{font-size:clamp(28px,4vw,48px);font-weight:700;letter-spacing:-.045em;line-height:1}
        @media (min-width:900px){
          .path{padding-left:0;margin-left:0}
          .spine{left:calc(240px + 20px)}
          .path>li{grid-template-columns:240px minmax(0,1fr);gap:0 56px;padding-left:0}
          .dot{left:calc(240px + 15px)}
          .when{text-align:right;padding-right:0}
          .what{padding-left:0}
          .path>li{padding-left:0}
          .when{grid-column:1}
          .what,.nxt{grid-column:2}
          .nxt{margin-left:0}
          .path>li.next{grid-template-columns:240px minmax(0,1fr)}
          .path>li.next .nxt{grid-column:2}
        }
      `}</style>
    </section>
  );
}
