"use client";
import { useEffect, useState } from "react";
import { scrollToTarget } from "@/lib/scroll";
import { ArrowUpIcon } from "./Icons";

/** Fixed round button: appears after ~40% of the first screen, scrolls up through Lenis. */
export default function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(scrollY > innerHeight * 0.4);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return (
    <>
      <button type="button" className={`btt${show ? " on" : ""}`} aria-label="Back to top" tabIndex={show ? 0 : -1} onClick={() => scrollToTarget("top")}>
        <ArrowUpIcon />
      </button>
      <style>{`
        .btt{position:fixed;z-index:55;right:max(16px,env(safe-area-inset-right));bottom:max(16px,calc(env(safe-area-inset-bottom) + 8px));width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:var(--ink);background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 14px 30px -12px rgba(14,24,56,.45);opacity:0;visibility:hidden;translate:0 14px;transition:opacity .4s var(--ease),translate .5s var(--ease),visibility .4s,background .3s,color .3s}
        .btt.on{opacity:1;visibility:visible;translate:0 0}
        .btt:hover{background:var(--ink);color:#fff}
        .btt:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
        @media (prefers-reduced-motion:reduce){.btt{translate:0 0;transition:opacity .2s,visibility .2s}}
      `}</style>
    </>
  );
}
