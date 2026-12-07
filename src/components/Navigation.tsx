"use client";
import { useEffect, useRef, useState } from "react";
import { NAV, PROFILE } from "@/lib/data";
import { lockScroll, scrollToTarget } from "@/lib/scroll";

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>("");
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = document.documentElement.scrollHeight - innerHeight;
        setScrolled(scrollY > 40);
        if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      });
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    NAV.forEach((n) => {
      const el = document.getElementById(n.id);
      if (el) io.observe(el);
    });
    const hero = document.getElementById("top");
    if (hero) io.observe(hero);
    return () => io.disconnect();
  }, []);

  // slide the ink indicator under the active link
  useEffect(() => {
    const pill = pillRef.current;
    const a = listRef.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!pill) return;
    if (!a) {
      pill.style.opacity = "0";
      return;
    }
    pill.style.opacity = "1";
    pill.style.width = `${a.offsetWidth}px`;
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
  }, [active, scrolled]);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("keydown", esc);
      lockScroll(false);
    };
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    setTimeout(() => scrollToTarget(id), open ? 60 : 0);
  };

  return (
    <>
      <div className="nav-progress" aria-hidden="true"><div ref={barRef} /></div>
      <header className={`nav${scrolled ? " is-scrolled" : ""}`}>
        <a href="#top" className="brand" onClick={go("top")}>
          <span className="mark" aria-hidden="true">{PROFILE.initials}</span>
          <span className="brand-name">{PROFILE.name}</span>
        </a>
        <nav aria-label="Primary" className="pill">
          <ul ref={listRef}>
            <span ref={pillRef} className="ind" aria-hidden="true" />
            {NAV.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} data-id={n.id} className={active === n.id ? "on" : ""} onClick={go(n.id)} aria-current={active === n.id ? "true" : undefined}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button className="menu-btn" aria-expanded={open} aria-controls="menu-overlay" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div id="menu-overlay" className={`overlay${open ? " is-open" : ""}`} aria-hidden={!open} {...(!open && { inert: true })}>
        <ol>
          {NAV.map((n, i) => (
            <li key={n.id} style={{ ["--i" as string]: i }}>
              <a href={`#${n.id}`} onClick={go(n.id)}>
                <span className="mono">0{i + 1}</span>
                {n.label}
              </a>
            </li>
          ))}
        </ol>
      </div>
      <style>{`
        .nav-progress{position:fixed;inset:0 0 auto 0;height:2px;z-index:60;pointer-events:none}
        .nav-progress div{height:100%;background:var(--ink);transform-origin:left;transform:scaleX(0)}
        .nav{position:fixed;top:14px;left:0;right:0;z-index:50;display:flex;align-items:center;justify-content:space-between;padding:0 var(--gutter);pointer-events:none}
        .nav>*{pointer-events:auto}
        .brand{display:flex;align-items:center;gap:12px;font-weight:600;letter-spacing:-.02em}
        .mark{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:700;letter-spacing:0;box-shadow:inset 0 0 0 1.5px var(--ink);transition:background .4s var(--ease),color .4s var(--ease),transform .8s var(--ease)}
        .brand:hover .mark{transform:rotate(360deg)}
        .is-scrolled .mark{background:var(--ink);color:#fff}
        .menu-btn:hover,.brand:focus-visible .mark{background:var(--accent);color:#fff}
        .brand-name{transition:opacity .4s var(--ease),transform .4s var(--ease)}
        .is-scrolled .brand-name{opacity:0;transform:translateX(-8px);pointer-events:none}
        .pill{display:none;border-radius:999px;padding:5px;transition:background .4s var(--ease),box-shadow .4s var(--ease),backdrop-filter .4s}
        .pill,.is-scrolled .pill{background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 0 0 1px var(--line),0 10px 30px rgba(13,13,13,.06)}
        .pill ul{position:relative;display:flex;gap:2px}
        .pill a{position:relative;z-index:1;display:block;padding:9px 16px;font-size:14px;font-weight:500;border-radius:999px;transition:color .3s var(--ease)}
        .pill a.on{color:#fff}
        .pill a:not(.on):hover{background:rgba(13,13,13,.06)}
        .ind{position:absolute;left:0;top:0;height:100%;border-radius:999px;background:var(--ink);transition:transform .6s var(--ease),width .6s var(--ease),opacity .3s;opacity:0}
        .menu-btn{height:44px;padding:0 20px;border-radius:999px;font-weight:600;font-size:14px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 0 0 1px var(--line);position:relative;z-index:70}
        .overlay{position:fixed;inset:0;z-index:65;background:var(--paper);clip-path:circle(0% at calc(100% - 50px) 36px);transition:clip-path .8s var(--ease);display:flex;align-items:center;padding:0 var(--gutter)}
        .overlay.is-open{clip-path:circle(150% at calc(100% - 50px) 36px)}
        .overlay ol{display:grid;gap:4px}
        .overlay a{display:flex;align-items:baseline;gap:16px;font-size:clamp(40px,12vw,72px);font-weight:700;letter-spacing:-.045em;line-height:1.1;opacity:0;transform:translateY(30px);transition:opacity .7s var(--ease),transform .7s var(--ease)}
        .overlay a .mono{font-size:13px;font-weight:400;color:var(--mute);letter-spacing:0}
        .overlay.is-open a{opacity:1;transform:none;transition-delay:calc(.25s + var(--i)*70ms)}
        @media (min-width:900px){.pill{display:block}.menu-btn,.overlay{display:none}}
      `}</style>
    </>
  );
}
