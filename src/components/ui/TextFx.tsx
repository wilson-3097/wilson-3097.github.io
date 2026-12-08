"use client";
import { useEffect } from "react";
import { gsap } from "gsap";
import { prefersReducedMotion } from "@/lib/hooks";

/** Wrap every word of `el` (text nodes only, so nested <em>/<span> survive) in a mask > inner pair. */
function splitWords(el: HTMLElement) {
  const walk = (n: Node) => {
    [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        (c.textContent ?? "").split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) return frag.append(t);
          const m = document.createElement("span"), i = document.createElement("span");
          m.className = "wm"; i.className = "wi"; i.textContent = t; m.append(i); frag.append(m);
        });
        c.replaceWith(frag);
      } else walk(c);
    });
  };
  walk(el);
  return [...el.querySelectorAll<HTMLElement>(".wi")];
}

/** Our own GSAP text effects: masked word slide-up on headings, blur-in footer quote, letter bounce on the contact heading. */
export default function TextFx() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    // IntersectionObserver instead of one ScrollTrigger per heading: no forced layout while the page loads
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const t = e.target as HTMLElement;
      if (t.classList.contains("ft-thought")) gsap.to(t, { opacity: 1, filter: "blur(0px)", y: 0, duration: 1.5, ease: "power3.out" });
      else gsap.to(t.querySelectorAll(".wi"), { yPercent: 0, duration: 1.1, ease: "power4.out", stagger: 0.08 });
    }), { rootMargin: "0px 0px -12% 0px" });
    const ctx = gsap.context(() => {
      const heads = [...document.querySelectorAll<HTMLElement>(".h2")].filter((h) => !h.dataset.split);
      // one heading per idle slice, after load, so the work never lands in one long task
      const idle = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 60));
      const q = document.querySelector<HTMLElement>(".ft-thought");
      const jobs: (() => void)[] = heads.map((h) => () => { h.dataset.split = "1"; splitWords(h); gsap.set(h.querySelectorAll(".wi"), { yPercent: 115 }); io.observe(h); });
      if (q) jobs.push(() => { gsap.set(q, { opacity: 0, filter: "blur(14px)", y: 24 }); io.observe(q); });
      const next = () => { const j = jobs.shift(); if (j) { j(); idle(next); } };
      const go = () => idle(next);
      if (document.readyState === "complete") setTimeout(go, 1500); else addEventListener("load", () => setTimeout(go, 1500), { once: true });
      // contact heading: letters hop on hover (fine pointers only)
      const ch = document.querySelector<HTMLElement>("#contact .h2");
      if (ch && matchMedia("(hover:hover) and (pointer:fine)").matches) {
        ch.querySelectorAll<HTMLElement>(".wi").forEach((w) => {
          const t = w.textContent ?? "";
          w.textContent = "";
          [...t].forEach((c) => { const s = document.createElement("span"); s.className = "cc"; s.textContent = c; s.style.display = "inline-block"; w.append(s); });
        });
        ch.addEventListener("pointerover", (e) => {
          const c = (e.target as HTMLElement).closest<HTMLElement>(".cc");
          if (!c || gsap.isTweening(c)) return;
          gsap.timeline().to(c, { y: "-0.14em", rotation: gsap.utils.random(-6, 6), duration: 0.2, ease: "power2.out" }).to(c, { y: 0, rotation: 0, duration: 0.8, ease: "bounce.out" });
        });
      }
    });
    return () => { io.disconnect(); ctx.revert(); };
  }, []);
  return null;
}
