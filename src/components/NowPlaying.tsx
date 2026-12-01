"use client";

import { useEffect, useState } from "react";

type Data = {
  configured: boolean;
  error?: boolean;
  empty?: boolean;
  isPlaying?: boolean;
  title?: string;
  artist?: string;
  art?: string | null;
  url?: string;
  progressMs?: number;
  durationMs?: number;
};

const POLL_MS = 15_000;

/* Glass card showing what's playing on Spotify (data from /api/now-playing). Renders nothing until
   there is something to show, or when Spotify isn't configured. */
export default function NowPlaying({ className = "" }: { className?: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const d: Data = await (await fetch("/api/now-playing", { cache: "no-store" })).json();
        if (stopped) return;
        setData(d);
        setProgress(d.progressMs ?? 0);
      } catch {
        /* keep whatever we had */
      }
    };
    load();
    const poll = setInterval(load, POLL_MS);
    const onVisible = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // advance the bar locally between polls
  useEffect(() => {
    if (!data?.isPlaying) return;
    const t = setInterval(() => setProgress((p) => p + 1000), 1000);
    return () => clearInterval(t);
  }, [data]);

  if (!data || !data.configured || data.error || data.empty || !data.title) return null;

  const pct = data.durationMs ? Math.min(100, (progress / data.durationMs) * 100) : 0;
  const body = (
    <>
      {data.art ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={data.art} alt="" className="h-14 w-14 flex-none rounded-md object-cover" />
      ) : (
        <div className="h-14 w-14 flex-none rounded-md bg-white/10" />
      )}
      <div className="min-w-0 flex-1 text-left">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
          {data.isPlaying && <span className="np-dot" />}
          {data.isPlaying ? "Currently playing" : "Last played"}
        </p>
        <p className="mt-1 truncate text-sm font-bold text-white">{data.title}</p>
        <p className="truncate text-xs text-white/70">{data.artist}</p>
        {data.isPlaying && (
          <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-white/80 transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    </>
  );

  return (
    <a href={data.url} target="_blank" rel="noreferrer" className={`now-playing animate-fade-in ${className}`}>
      {body}
    </a>
  );
}
