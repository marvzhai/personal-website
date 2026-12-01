import type { Experience } from "@/app/work-data";

/* Vertical timeline: one line, a marker per entry, period on the left from md up. */
export default function ExperienceTimeline({ items }: { items: Experience[] }) {
  return (
    <ol className="relative ml-1.5 border-l border-border">
      {items.map((e) => (
        <li
          key={`${e.company}-${e.period}`}
          className="group relative pb-12 pl-8 last:pb-0 md:grid md:grid-cols-[11rem_1fr] md:gap-8 md:pl-10"
        >
          {/* marker sits on the line (line is 1px, marker 10px) */}
          <span
            aria-hidden
            className="absolute -left-[5.5px] top-1.5 size-2.5 rounded-full bg-muted ring-4 ring-background transition-colors group-hover:bg-foreground"
          />
          <time className="block font-mono text-xs uppercase tracking-[0.12em] text-muted md:pt-1.5">{e.period}</time>
          <div className="mt-2 md:mt-0">
            <h3 className="text-lg font-bold md:text-xl">
              {e.role}
              <span className="font-normal text-muted"> · {e.company}</span>
            </h3>
            <p className="mt-2 max-w-2xl text-muted">{e.summary}</p>
            {e.points.length > 0 && (
              <ul className="mt-3 max-w-2xl space-y-1.5 text-sm text-muted">
                {e.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden>–</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            )}
            {e.tags.length > 0 && (
              <p className="mt-4 font-mono text-xs text-muted">{e.tags.join(" / ")}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
