"use client";

import { useEffect, useRef } from "react";
import { EXTRA, RAMP, buildGlyphAtlas } from "./asciiGlyphs";

/*
 * One page-wide cursor effect. A fixed full-viewport canvas draws a fading trail of thin
 * ASCII strokes behind the pointer. Each glyph sits on a backing square that matches the page
 * background, so it *replaces* whatever is underneath (hero field, figures) rather than
 * overlapping it, and over empty background it is invisible, so no canvas edge ever shows.
 */

const CELL_W = 6;
const CELL_H = 10;
const R = 22; // px radius around the pointer (trail is about 2R wide)
const FRAME_MS = 1000 / 30 - 1; // 30fps cap
const LIFE_MIN = 450; // ms
const LIFE_VAR = 450;
const COLOR = "#8A8A8A";

export default function AsciiCursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let cols = 0;
    let rows = 0;
    let atlas: HTMLCanvasElement | null = null;
    let cwD = 0;
    let chD = 0;
    let raf = 0;
    let lastDraw = 0;
    let last: { x: number; y: number; t: number } | null = null;
    const active = new Map<number, { until: number; life: number }>();

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL_W);
      rows = Math.ceil(h / CELL_H);
      const built = buildGlyphAtlas({ cellW: CELL_W, cellH: CELL_H, dpr, color: () => COLOR });
      atlas = built.atlas;
      cwD = built.cwD;
      chD = built.chD;
      active.clear();
    };

    // Light up every cell within R of (x, y); nearer cells live a little longer.
    const activate = (x: number, y: number, now: number) => {
      const c0 = Math.max(0, Math.floor((x - R) / CELL_W));
      const c1 = Math.min(cols - 1, Math.floor((x + R) / CELL_W));
      const r0 = Math.max(0, Math.floor((y - R) / CELL_H));
      const r1 = Math.min(rows - 1, Math.floor((y + R) / CELL_H));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const dx = (c + 0.5) * CELL_W - x;
          const dy = (r + 0.5) * CELL_H - y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > R) continue;
          const life = (LIFE_MIN + Math.random() * LIFE_VAR) * (1 - 0.5 * (d / R));
          const i = r * cols + c;
          const cur = active.get(i);
          if (!cur || cur.until < now + life) active.set(i, { until: now + life, life });
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !cols) return;
      const now = performance.now();
      // fill in the path between events so fast strokes leave a continuous trail
      if (last && now - last.t < 120) {
        const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        const steps = Math.min(120, Math.max(1, Math.ceil(dist / (CELL_W / 2))));
        for (let s = 1; s <= steps; s++) {
          activate(last.x + ((e.clientX - last.x) * s) / steps, last.y + ((e.clientY - last.y) * s) / steps, now);
        }
      } else {
        activate(e.clientX, e.clientY, now);
      }
      last = { x: e.clientX, y: e.clientY, t: now };
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!atlas || document.hidden || active.size === 0 || now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      for (const [i, a] of active) {
        const c = i % cols;
        const x = c * CELL_W;
        const y = ((i - c) / cols) * CELL_H;
        ctx.clearRect(x, y, CELL_W, CELL_H);
        const f = (a.until - now) / a.life;
        if (f <= 0) {
          active.delete(i);
          continue;
        }
        ctx.fillStyle = `rgba(13,13,13,${Math.min(1, f * 1.6).toFixed(2)})`;
        ctx.fillRect(x, y, CELL_W, CELL_H);
        ctx.globalAlpha = f;
        const g = RAMP.length + ((Math.random() * EXTRA.length) | 0);
        ctx.drawImage(atlas, g * cwD, 0, cwD, chD, x, y, CELL_W, CELL_H);
        ctx.globalAlpha = 1;
      }
    };

    setup();
    document.fonts?.ready.then(setup);
    window.addEventListener("resize", setup);
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", setup);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="ascii-cursor" />;
}
