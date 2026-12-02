"use client";

import { useEffect, useRef } from "react";
import { RAMP, buildGlyphAtlas } from "./asciiGlyphs";

/*
 * "Living ASCII" shan-shui (山水) landscape.
 *
 * Generation runs in /shanshui/worker.js, a vendored copy of LingDong-'s
 * {Shan, Shui}* (MIT): one SVG per depth layer per 512-unit world batch. Instead
 * of showing those SVGs, each one is rasterized once into a small tile at ~2x
 * character-grid resolution. Every frame the tiles are composited (with the same
 * parallax as before) onto a canvas that is one pixel per character cell, and
 * each pixel's brightness picks a glyph from a density ramp. Only cells whose
 * glyph changed are redrawn, from a pre-rendered glyph atlas.
 */

type LayerName = "far" | "mid" | "near";
type BatchLayer = { x0: number; w: number; blob: Blob };
type Batch = { x: number; w: number; layers: Partial<Record<LayerName, BatchLayer>> };
type Placed = { el: HTMLImageElement; tile: HTMLCanvasElement; url: string; x0: number; w: number };

const WORLD_H = 700; // visible world height (original: 800px / 1.142 zoom)
const Y0 = -40; // must match worker
const Y1 = 760;
const SPEED = 22; // world units per second at depth 1
const HORIZON = 0.42; // planes shrink toward this fraction of the field height

// depth: scale + horizontal speed.
const LAYERS: { name: LayerName; depth: number; opacity: number }[] = [
  { name: "far", depth: 0.55, opacity: 0.5 },
  { name: "mid", depth: 0.8, opacity: 0.85 },
  { name: "near", depth: 1, opacity: 1 },
];
const MIN_DEPTH = Math.min(...LAYERS.map((l) => l.depth));

const CELL_W = 6; // cells are 0.6x as wide as tall
const CELL_H = 10;
const FRAME_MS = 1000 / 30 - 1; // 30fps cap
const FLICKER = 0.015; // per-cell, per-frame chance to flash a random glyph
const GAIN = 1.5; // thin ink lines average out per cell; boost so they read
const TILE_SS = 2; // tile resolution relative to the cell grid
const BG = "#050506"; // night paper: occluding fills in the SVGs use this colour

const glyphColor = (i: number) => (i >= RAMP.length ? "#A0A0A0" : i >= 7 ? "#DFDFDF" : i >= 4 ? "#A0A0A0" : "#575757");

function pickSeed(): string {
  const fromUrl = new URLSearchParams(window.location.search).get("seed");
  return fromUrl || String(Date.now());
}

export default function AsciiLandscape() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const sample = document.createElement("canvas");
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || !sctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dpr = 1;
    let cssW = 0;
    let cssH = 0;
    let cols = 0;
    let rows = 0;
    let scale = 1; // world unit -> css px
    let cam = 0; // world x at the left edge of the near plane
    let generatedTo = 0;
    let pending = false;
    let disposed = false;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;

    let prev = new Uint8Array(0); // glyph index currently painted in each cell
    let rainExtra = new Float32Array(0);
    let drops: { y: number; speed: number }[] = [];
    let rainOn = false;

    let atlas: HTMLCanvasElement | null = null;
    let cwD = 0;
    let chD = 0;

    const placed: Record<LayerName, Placed[]> = { far: [], mid: [], near: [] };

    /* ── glyph atlas ─────────────────────────────────────── */
    const buildAtlas = () => {
      const g = buildGlyphAtlas({ cellW: CELL_W, cellH: CELL_H, dpr, color: glyphColor });
      atlas = g.atlas;
      cwD = g.cwD;
      chD = g.chD;
      prev.fill(255); // force a full repaint
    };

    /* ── tiles ───────────────────────────────────────────── */
    const rasterize = (p: Placed, depth: number) => {
      const tw = Math.max(1, Math.ceil(((p.w * scale * depth) / CELL_W) * TILE_SS));
      const th = Math.max(1, Math.ceil((((Y1 - Y0) * scale * depth) / CELL_H) * TILE_SS));
      p.tile.width = tw;
      p.tile.height = th;
      p.tile.getContext("2d")?.drawImage(p.el, 0, 0, tw, th);
    };
    const rasterizeAll = () => {
      for (const l of LAYERS) for (const p of placed[l.name]) rasterize(p, l.depth);
    };

    /* ── sizing ──────────────────────────────────────────── */
    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === cssW && h === cssH && nextDpr === dpr) return;
      cssW = w;
      cssH = h;
      dpr = nextDpr;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(cssW / CELL_W);
      rows = Math.ceil(cssH / CELL_H);
      sample.width = cols;
      sample.height = rows;
      prev = new Uint8Array(cols * rows);
      rainExtra = new Float32Array(cols * rows);
      scale = cssH / WORLD_H;
      // rain disabled; stepRain/drops are now dead code (shortcut: left in place, delete if rain stays off)
      rainOn = false;
      drops = Array.from({ length: cols }, () => ({
        y: -Math.random() * rows * 1.5,
        speed: 4 + Math.random() * 10,
      }));
      buildAtlas();
      rasterizeAll();
      if (reduceMotion) renderStatic();
    };

    /* ── generation ──────────────────────────────────────── */
    const worker = new Worker("/shanshui/worker.js");

    // Keep enough world generated to cover the widest (farthest) plane, plus a buffer.
    const neededTo = () => cam + cssW / (scale * MIN_DEPTH) + 1024;
    const requestMore = () => {
      if (pending || disposed || generatedTo >= neededTo()) return;
      pending = true;
      worker.postMessage({ type: "gen" });
    };

    worker.onmessage = async (e: MessageEvent<Batch>) => {
      const batch = e.data;
      generatedTo = batch.x + batch.w;
      await Promise.all(
        LAYERS.map(async ({ name, depth }) => {
          const layer = batch.layers[name];
          if (!layer) return;
          const url = URL.createObjectURL(layer.blob);
          const el = new Image();
          el.src = url;
          try {
            await el.decode();
          } catch {
            URL.revokeObjectURL(url);
            return;
          }
          if (disposed) {
            URL.revokeObjectURL(url);
            return;
          }
          const p: Placed = { el, tile: document.createElement("canvas"), url, x0: layer.x0, w: layer.w };
          rasterize(p, depth);
          placed[name].push(p);
        }),
      );
      pending = false;
      requestMore();
      if (reduceMotion && !pending) renderStatic();
    };
    worker.postMessage({ type: "init", seed: pickSeed() });

    // Drop tiles that have scrolled fully off the left edge.
    const cull = () => {
      for (const l of LAYERS) {
        const list = placed[l.name];
        while (list.length && (list[0].x0 + list[0].w - cam) * scale * l.depth < -64) {
          URL.revokeObjectURL(list.shift()!.url);
        }
      }
    };

    /* ── rendering ───────────────────────────────────────── */
    const drawScene = () => {
      sctx.globalAlpha = 1;
      sctx.fillStyle = BG;
      sctx.fillRect(0, 0, cols, rows);
      const oy = cssH * HORIZON;
      for (const l of LAYERS) {
        sctx.globalAlpha = l.opacity;
        const k = l.depth * scale;
        const top = (oy + l.depth * (Y0 * scale - oy)) / CELL_H;
        const h = (k * (Y1 - Y0)) / CELL_H;
        for (const p of placed[l.name]) {
          sctx.drawImage(p.tile, (k * (p.x0 - cam)) / CELL_W, top, (k * p.w) / CELL_W, h);
        }
      }
      sctx.globalAlpha = 1;
    };

    const stepRain = (dt: number) => {
      rainExtra.fill(0);
      const trail = 9;
      for (let c = 0; c < drops.length; c++) {
        const d = drops[c];
        d.y += d.speed * dt;
        if (d.y - trail > rows) {
          d.y = -Math.random() * rows * 0.6;
          d.speed = 4 + Math.random() * 10;
        }
        for (let t = 0; t < trail; t++) {
          const r = Math.floor(d.y - t);
          if (r >= 0 && r < rows) rainExtra[r * cols + c] += 0.9 * (1 - t / trail);
        }
      }
    };

    const render = (now: number, animate: boolean) => {
      if (!atlas || !cols) return;
      drawScene();
      const px = sctx.getImageData(0, 0, cols, rows).data;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          let v = Math.max(0, ((px[i * 4] - 8) / 255) * GAIN) + (rainOn ? rainExtra[i] : 0);
          if (v > 1) v = 1;
          let a = v > 0 ? Math.round(Math.pow(v, 0.9) * (RAMP.length - 1)) : 0;
          if (animate && a > 0 && Math.random() < FLICKER) a = 1 + ((Math.random() * (RAMP.length - 1)) | 0);
          if (a !== prev[i]) {
            prev[i] = a;
            const x = c * CELL_W;
            const y = r * CELL_H;
            ctx.clearRect(x, y, CELL_W, CELL_H);
            if (a > 0) ctx.drawImage(atlas, a * cwD, 0, cwD, chD, x, y, CELL_W, CELL_H);
          }
        }
      }
    };
    const renderStatic = () => render(performance.now(), false);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !visible) {
        last = now; // don't let the camera jump when we resume
        return;
      }
      if (now - lastDraw < FRAME_MS) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      lastDraw = now;
      cam += SPEED * dt;
      cull();
      requestMore();
      if (rainOn) stepRain(dt);
      render(now, true);
    };

    /* ── wiring ──────────────────────────────────────────── */
    setup();
    document.fonts?.ready.then(() => {
      if (disposed) return;
      buildAtlas();
      if (reduceMotion) renderStatic();
    });
    const ro = new ResizeObserver(setup);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);
    if (!reduceMotion) raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      worker.terminate();
      for (const l of LAYERS) for (const p of placed[l.name]) URL.revokeObjectURL(p.url);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden style={{ animationDelay: "0.4s", animationDuration: "1.6s" }} className="ascii-field animate-fade-in" />;
}
