"use client";
import { useEffect, useRef, useState } from "react";
import { ACHIEVEMENTS } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/hooks";
import SectionHead from "../ui/SectionHead";
import TechLogo, { BRAND } from "../ui/TechLogo";

const ease = (t: number) => 1 - Math.pow(1 - t, 4); // easeOutQuart

function CountUp({ to, suffix, go }: { to: number; suffix: string; go: boolean }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!go) return;
    if (prefersReducedMotion()) return void setV(to);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      setV(Math.round(to * ease(p)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [go, to]);
  return (
    <span className="big" aria-hidden="true" data-final={to}>
      {v}
      <small>{suffix}</small>
    </span>
  );
}

export default function Achievements() {
  const track = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<boolean[]>(() => ACHIEVEMENTS.map(() => false));
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = () => {
    const t = track.current;
    if (t) setEdge({ start: t.scrollLeft < 4, end: t.scrollLeft > t.scrollWidth - t.clientWidth - 4 });
  };
  const step = (dir: 1 | -1) => {
    const t = track.current;
    const card = t?.querySelector<HTMLElement>(".ac");
    if (t && card) t.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  // count each number up the first time its card is seen
  useEffect(() => {
    const t = track.current;
    if (!t) return;
    sync();
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = Number((e.target as HTMLElement).dataset.i);
        setSeen((s) => s.map((x, k) => (k === i ? true : x)));
        io.unobserve(e.target);
      }),
      { root: t, threshold: 0.5 },
    );
    t.querySelectorAll(".ac").forEach((c) => io.observe(c));
    addEventListener("resize", sync);
    return () => { io.disconnect(); removeEventListener("resize", sync); };
  }, []);

  return (
    <section id="achievements" className="sec ach" aria-labelledby="ach-h">
      <div className="wrap ahead">
        <SectionHead n="05" label="Achievements">
          <span id="ach-h">Hours <em>handed back.</em></span>
        </SectionHead>
        <div className="nb" role="group" aria-label="Scroll achievements">
          <button className="arr" onClick={() => step(-1)} disabled={edge.start} aria-label="Previous achievement">←</button>
          <button className="arr" onClick={() => step(1)} disabled={edge.end} aria-label="Next achievement">→</button>
        </div>
      </div>
      <div
        className="track"
        ref={track}
        tabIndex={0}
        role="region"
        aria-label="Achievements, use left and right arrow keys to scroll"
        onScroll={sync}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
        }}
      >
        {ACHIEVEMENTS.map((a, i) => (
          <article key={a.label} className="ac card" data-i={i} aria-label={`${a.label}: ${a.value}${a.suffix}. ${a.caption}. ${a.detail}.`}>
            <div className="aglow" style={{ background: BRAND[a.logo]?.glow ?? "#0d0d0d" }} aria-hidden="true" />
            <div className="top">
              <span className="lt"><TechLogo name={a.logo} size={36} /></span>
              <span className="mono ix">0{i + 1} / 0{ACHIEVEMENTS.length}</span>
            </div>
            <div className="bot">
              <div className="txt">
                <h3>{a.label}</h3>
                <p>{a.caption}</p>
                <p className="dl">{a.detail}</p>
              </div>
              <CountUp to={a.value} suffix={a.suffix} go={seen[i]} />
            </div>
          </article>
        ))}
      </div>
      <style>{`
        .ach{min-height:100svh;display:flex;flex-direction:column;justify-content:center}
        .ahead{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px}
        .nb{display:flex;gap:10px}
        .arr{width:48px;height:48px;border-radius:50%;font-size:20px;box-shadow:inset 0 0 0 1.5px var(--ink);transition:background .3s,color .3s,transform .4s var(--ease),opacity .3s}
        .arr:hover:not(:disabled){background:var(--ink);color:#fff;transform:translateY(-2px)}
        .arr:disabled{opacity:.3;cursor:default}
        .track{display:flex;gap:20px;padding:40px var(--gutter) 48px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scroll-padding-inline:var(--gutter);scrollbar-width:thin;margin-top:8px}
        .track:focus-visible{outline:2px solid var(--ink);outline-offset:-4px;border-radius:12px}
        .ac{position:relative;flex:none;scroll-snap-align:start;width:min(540px,calc(100vw - 2 * var(--gutter)));min-height:clamp(320px,46vh,430px);border-radius:28px;padding:24px 26px;display:flex;flex-direction:column;justify-content:space-between;gap:24px;overflow:hidden}
        .aglow{position:absolute;width:200px;height:200px;border-radius:50%;filter:blur(55px);opacity:.14;left:-30px;top:-50px}
        .top{position:relative;display:flex;justify-content:space-between;align-items:flex-start}
        .lt{width:72px;height:72px;border-radius:20px;background:var(--paper);display:grid;place-items:center;box-shadow:inset 0 0 0 1px var(--line)}
        .lt svg{color:var(--ink)}
        .ix{font-size:14px;color:var(--mute)}
        .bot{position:relative;display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
        .txt h3{font-size:19px;font-weight:700;letter-spacing:0;line-height:1.15}
        .txt p{font-size:14px;color:var(--ink-2);margin-top:4px}
        .txt .dl{font-size:14px;color:var(--mute)}
        .big{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(84px,11vw,168px);letter-spacing:0;line-height:.8;font-variant-numeric:tabular-nums}
        .big small{font-size:.32em;letter-spacing:0;margin-left:2px;color:var(--mute)}
      `}</style>
    </section>
  );
}
