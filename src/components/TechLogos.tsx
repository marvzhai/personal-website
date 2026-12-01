"use client";

import { useEffect, useRef, useState } from "react";

type Logo = { label: string; src: string };
// u, v are 0..1 positions inside the free area, so logos stay put relative to it if the layout shifts
type Placed = Logo & { u: number; v: number; size: number; opacity: number; delay: number; depth: number };

const COUNT = 8; // how many logos show at once (5 on phones)
const GAP = 14; // px kept between logos

const SPEED = 22; // must match SPEED in ShanShuiBackground (world units per second at depth 1)
const WORLD_H = 700; // must match WORLD_H there
const MIN_DEPTH = 0.55; // the landscape's far layer; near layer is 1

/* Scatters a random handful of white tech logos over the ASCII landscape in the lower part of the
   hero, different on every load. Which logos and where are picked client-side after mount (no
   hydration mismatch). The area above the "View work" button stays clear; its height is tracked, so
   the logos follow if content above it grows (e.g. the Spotify card loading in). They drift left at
   the landscape's own speed (each logo rides one of its depth layers, so some move slower, like the
   far mountains) and wrap around to the right edge. */
export default function TechLogos({ logos }: { logos: Logo[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [box, setBox] = useState<{ W: number; H: number; top: number } | null>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const xs = useRef<number[]>([]);
  const live = useRef({ placed, box });

  useEffect(() => {
    live.current = { placed, box };
    xs.current = []; // new set of logos: start from their random spots
  }, [placed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    live.current = { placed, box };
  });

  // drift: same speed as the landscape's near layer (SPEED * scale), times the logo's depth
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const { placed: ps, box: b } = live.current;
      if (!b) return;
      const field = el.parentElement?.querySelector(".ascii-field");
      const scale = (field?.getBoundingClientRect().height ?? b.H * 0.6) / WORLD_H;
      ps.forEach((p, i) => {
        const img = imgs.current[i];
        if (!img) return;
        if (xs.current[i] === undefined) xs.current[i] = 16 + p.u * Math.max(0, b.W - p.size - 32);
        if (!still && !document.hidden) xs.current[i] -= SPEED * scale * p.depth * dt;
        if (xs.current[i] < -p.size - 24) xs.current[i] = b.W + 24; // wrap to the right edge
        img.style.transform = `translate3d(${xs.current[i]}px,0,0)`;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const btn = el.parentElement?.querySelector(".btn-primary");

    const measure = () => {
      const W = el.offsetWidth;
      const H = el.offsetHeight;
      if (!W || !H) return;
      const top = Math.max(H * 0.5, btn ? btn.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 28 : 0);
      setBox((b) => (b && b.W === W && b.H === H && Math.abs(b.top - top) < 1 ? b : { W, H, top }));
    };

    // choose logos + rough positions once, in unit space
    const small = el.offsetWidth < 640;
    const pool = [...logos].sort(() => Math.random() - 0.5);
    const out: Placed[] = [];
    for (const logo of pool) {
      if (out.length >= (small ? 5 : COUNT)) break;
      for (let tries = 0; tries < 40; tries++) {
        const size = Math.round((small ? 30 : 44) + Math.random() * (small ? 22 : 34));
        const u = Math.random();
        const v = Math.random();
        // approximate overlap check in a nominal 1000 x 400 area
        const x = u * 1000;
        const y = v * 400;
        const clash = out.some((o) => Math.abs(x - o.u * 1000) < size + o.size + GAP && Math.abs(y - o.v * 400) < size + o.size + GAP - 20);
        if (clash) continue;
        out.push({ ...logo, u, v, size, opacity: 0.35 + Math.random() * 0.3, delay: 0.6 + out.length * 0.18, depth: MIN_DEPTH + Math.random() * (1 - MIN_DEPTH) });
        break;
      }
    }
    const raf = requestAnimationFrame(() => {
      setPlaced(out);
      measure();
    });

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (btn?.parentElement) ro.observe(btn.parentElement);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [logos]);

  return (
    <div ref={ref} aria-hidden className="logo-field pointer-events-none absolute inset-0 z-[5]">
      {box &&
        placed.map((p, i) => {
          const top = box.top + p.v * Math.max(0, box.H * 0.93 - box.top - p.size);
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.src}
              ref={(n) => {
                imgs.current[i] = n;
              }}
              src={p.src}
              alt=""
              className="tech-logo"
              style={{ left: 0, top, width: p.size, height: p.size, animationDelay: `${p.delay}s`, ["--logo-opacity" as string]: p.opacity }}
            />
          );
        })}
    </div>
  );
}
