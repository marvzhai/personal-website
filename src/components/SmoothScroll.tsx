"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/* Inertial smooth scrolling for wheel/trackpad, and glide-to-anchor for nav links. Where an anchor lands (clear of the fixed navbar) is set by each target's scroll-margin. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, anchors: true });
    // Lenis scrolls to the anchor itself; stop the browser's own hash navigation so the URL stays clean.
    const keepUrlClean = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href^="#"]')) e.preventDefault();
    };
    document.addEventListener("click", keepUrlClean, true);
    let raf = requestAnimationFrame(function tick(time) {
      lenis.raf(time);
      raf = requestAnimationFrame(tick);
    });
    return () => {
      document.removeEventListener("click", keepUrlClean, true);
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);
  return null;
}
