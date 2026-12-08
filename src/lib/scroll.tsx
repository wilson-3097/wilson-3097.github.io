"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "./hooks";

let lenis: Lenis | null = null;

export const lockScroll = (lock: boolean) => {
  document.documentElement.style.overflow = lock ? "hidden" : "";
  if (lock) lenis?.stop();
  else lenis?.start();
};

/** Smooth-scroll to a section id (instant when reduced motion or Lenis is off). */
export function scrollToTarget(id: string) {
  const el = id === "top" ? document.body : document.getElementById(id);
  if (!el) return;
  const target = id === "top" ? 0 : el;
  // re-aim once if layout above moved while the animation ran
  if (lenis) lenis.scrollTo(target, { duration: 1.3, offset: 0, onComplete: () => { if (id !== "top" && Math.abs(el.getBoundingClientRect().top) > 2) lenis?.scrollTo(el, { immediate: true, offset: 0 }); } });
  else window.scrollTo({ top: id === "top" ? 0 : el.getBoundingClientRect().top + scrollY, behavior: "auto" });
}

/** Lenis smooth scroll, driven by GSAP's ticker so ScrollTrigger and hover tweens share one clock. */
export function ScrollProvider() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);
    lenis = new Lenis({ lerp: 0.075, smoothWheel: true, wheelMultiplier: 0.85, touchMultiplier: 1.2 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis?.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // hero figure eases back and dims as you scroll away (scrubbed, so it follows the smoothed scroll)
    const vid = document.querySelector<HTMLElement>(".hero .stage");
    const hero = gsap.context(() => {
      const sc = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
      gsap.to(".hero .far", { yPercent: -14, ease: "none", scrollTrigger: sc });
      gsap.to(".hero .copy", { yPercent: -22, ease: "none", scrollTrigger: sc });
      gsap.to(".hero .role", { yPercent: 18, ease: "none", scrollTrigger: sc });
      gsap.utils.toArray<HTMLElement>(".hero .hc").forEach((c) => gsap.to(c, { y: -260 * Number(c.dataset.d || 0.5), ease: "none", scrollTrigger: sc }));
      if (vid) gsap.to(vid, { yPercent: -6, scale: 0.94, opacity: 0.55, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    });

    // soft magnetic hover on buttons (fine pointers only)
    const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
    const move = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest<HTMLElement>(".btn, .arr, .snd");
      if (!b) return;
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.18, y: (e.clientY - r.top - r.height / 2) * 0.28, duration: 0.45, ease: "power3.out", overwrite: "auto" });
    };
    const out = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest<HTMLElement>(".btn, .arr, .snd");
      if (b) gsap.to(b, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1,0.5)", overwrite: "auto" });
    };
    if (fine) {
      document.addEventListener("pointermove", move, { passive: true });
      document.addEventListener("pointerout", out, { passive: true });
    }
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", out);
      hero.revert();
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
  return null;
}
