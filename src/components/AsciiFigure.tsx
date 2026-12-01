"use client";

import { useEffect, useRef } from "react";
import { RAMP, buildGlyphAtlas } from "./asciiGlyphs";

/*
 * A background figure drawn as flickering ASCII. The art is fixed text, so a frame costs
 * only the few cells that change: a random 1.5% flash to another glyph. (The cursor trail is a
 * separate page-wide layer, AsciiCursor.) Dimmer than the hero field because it sits behind content.
 */

const FRAME_MS = 1000 / 5; // a flash step every 0.2s (slow, calm shimmer)
const FLICKER = 0.01; // share of filled cells that flash each frame
const dim = (i: number) => (i >= RAMP.length ? "#5E5E5E" : i >= 7 ? "#808080" : i >= 4 ? "#5E5E5E" : "#3A3A3A");

export default function AsciiFigure({
  art,
  rotate,
  scale = 1,
  flipX = false,
  flipY = false,
  className,
}: {
  art: string;
  rotate: number;
  scale?: number; // per-figure size multiplier (1 = default)
  flipX?: boolean; // mirror left-right
  flipY?: boolean; // mirror top-bottom
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const lines = art.split("\n");
    const rows = lines.length;
    const cols = Math.max(1, ...lines.map((l) => l.length));
    const base = new Uint8Array(cols * rows);
    const filled: number[] = [];
    lines.forEach((l, r) => {
      for (let c = 0; c < l.length; c++) {
        const g = RAMP.indexOf(l[c]);
        if (g > 0) {
          base[r * cols + c] = g;
          filled.push(r * cols + c);
        }
      }
    });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cellW = 4;
    let cellH = 7;
    let cw = 0;
    let ch = 0;
    let atlas: HTMLCanvasElement | null = null;
    let cwD = 0;
    let chD = 0;
    let visible = false;
    let disposed = false;
    let raf = 0;
    let lastDraw = 0;
    let flashed: number[] = [];

    const paint = (i: number, g: number) => {
      const c = i % cols;
      const x = c * cellW;
      const y = ((i - c) / cols) * cellH;
      ctx.clearRect(x, y, cellW, cellH);
      if (g > 0 && atlas) ctx.drawImage(atlas, g * cwD, 0, cwD, chD, x, y, cellW, cellH);
    };

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // ~60% of the viewport tall (max 560px), never wider than 80% of it (60% on phones)
      const targetH = Math.min(window.innerHeight * 0.8, 760);
      let h = Math.min(Math.max(targetH / rows, 3.5), 8);
      h = Math.min(h, ((window.innerWidth < 768 ? 0.6 : 0.8) * window.innerWidth) / (cols * 0.6));
      h *= scale;
      const chPx = Math.max(3, Math.round(h * dpr));
      const cwPx = Math.max(2, Math.round(chPx * 0.6));
      cellH = chPx / dpr;
      cellW = cwPx / dpr;
      cw = cols * cellW;
      ch = rows * cellH;
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const built = buildGlyphAtlas({ cellW, cellH, dpr, color: dim });
      atlas = built.atlas;
      cwD = built.cwD;
      chD = built.chD;
      flashed = [];
      for (const i of filled) paint(i, base[i]);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || now - lastDraw < FRAME_MS) return;
      lastDraw = now;

      for (const i of flashed) paint(i, base[i]);
      flashed = [];

      const n = Math.round(filled.length * FLICKER);
      for (let k = 0; k < n; k++) {
        const i = filled[(Math.random() * filled.length) | 0];
        paint(i, 1 + ((Math.random() * (RAMP.length - 1)) | 0));
        flashed.push(i);
      }
    };

    setup();
    document.fonts?.ready.then(() => {
      if (!disposed) setup();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);
    window.addEventListener("resize", setup);
    if (!reduceMotion) raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", setup);
    };
  }, [art, rotate, scale]);

  return <canvas ref={ref} aria-hidden className={className} style={{ transform: `rotate(${rotate}deg) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }} />;
}
