import AsciiLandscape from "@/components/ShanShuiBackground";
import AsciiCursor from "@/components/AsciiCursor";
import AsciiFigure from "@/components/AsciiFigure";
import NowPlaying from "@/components/NowPlaying";
import ContactIcon from "@/components/ContactIcon";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import SmoothScroll from "@/components/SmoothScroll";
import { ASCII_ART } from "@/components/asciiArt";
import { contacts, experience, projects } from "./work-data";

const links = [
  { href: "#top", label: "About" },
  { href: "#work", label: "Work" },
  { href: "#projects", label: "Projects" },
];

// Where each figure (in ascii-src filename order) sits among the sections.
// They are ordinary absolutely-positioned content, so they scroll away with the page.
const figures: { style: React.CSSProperties; rotate: number; scale?: number; flipX?: boolean; flipY?: boolean }[] = [
  { style: { right: "3%", top: "3%" }, rotate: 7, flipX: true}, // cc
  { style: { left: "-1%", top: "30%" }, rotate: -9, scale: 1.1}, // makise
  { style: { right: "2.5%", bottom: "4%" }, rotate: 5, flipX: true}, // rin
];

const sectionClass = "relative z-10 mx-auto w-full max-w-7xl scroll-mt-[-2.75rem] px-6 py-32 md:scroll-mt-[-4.75rem] md:py-44";
const subhead = "mb-8 font-mono text-sm uppercase tracking-[0.12em]";

export default function Home() {
  return (
    <main id="top" className="relative bg-background text-foreground">
      <AsciiCursor />
      <SmoothScroll />
 
      <header className="animate-nav-drop fixed inset-x-0 top-0 z-50 border-b border-border bg-[rgba(13,13,13,0.85)]">
        <nav className="flex items-center justify-between px-4 py-3 md:px-12 md:py-4">
          <a href="#top" className="font-mono text-xs tracking-wide sm:text-sm">
            marvin zhai
          </a>
          <div className="flex items-center gap-3 sm:gap-6 md:gap-8">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="nav-link font-mono text-[10px] uppercase tracking-[0.1em] text-muted hover:text-foreground sm:text-xs sm:tracking-[0.12em]"
              >
                {l.label}
              </a>
            ))}
            <a href="#contact" className="btn-outline !px-3 !py-1.5 font-mono !text-[10px] sm:!px-4 sm:!py-2 sm:!text-[0.7rem]">
              Contact
            </a>
          </div>
        </nav>
      </header>

      <section className="relative flex min-h-svh flex-col overflow-hidden">
        <AsciiLandscape />

        <div className="relative z-10 flex flex-col items-center px-6 pt-[calc(14vh+4.5rem)] text-center">
          <div className="relative flex flex-col items-center">
            <h1 style={{ animationDelay: "0.15s" }} className="animate-fade-in font-sans text-[2.1rem] font-light sm:text-5xl leading-[1.05] tracking-tight md:text-7xl">
              Marvin Zhai
              <span className="mt-3 block text-xl font-bold tracking-normal sm:text-3xl md:text-4xl">
                Software Engineer
              </span>
            </h1>
            <NowPlaying className="mt-6 xl:absolute xl:left-full xl:top-1/2 xl:ml-12 xl:mt-0 xl:-translate-y-1/2" />
          </div>
          <p style={{ animationDelay: "0.3s" }} className="animate-fade-in mt-6 max-w-md text-base text-muted md:text-lg">
          📍 San Jose | Current undergrad student at SJSU interested in AI systems and backend engineering! My hobbies outside of programming include watching anime, playing poker, and golfing.
          </p>
          <div style={{ animationDelay: "0.45s" }} className="animate-fade-in mt-8">
            <a href="#work" className="btn-morph-hit">
              {/* invisible copy that keeps the link (the hover area) at full size while the visible button morphs */}
              <span aria-hidden className="btn-morph-size">View work</span>
              <span className="btn-morph">
                <span className="btn-morph-label">View work</span>
                <svg className="btn-morph-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
                </svg>
              </span>
            </a>
          </div>
        </div>
      </section>

      <div className="relative overflow-hidden">
        {ASCII_ART.map((art, i) => {
          const f = figures[i % figures.length];
          return (
            <div key={i} aria-hidden className="pointer-events-none absolute" style={f.style}>
              <AsciiFigure art={art} rotate={f.rotate} scale={f.scale} flipX={f.flipX} flipY={f.flipY} className="ascii-figure" />
            </div>
          );
        })}

        <section id="work" className={sectionClass}>
        

          <h3 className={subhead}>Experience</h3>
          <ExperienceTimeline items={experience} />

          <h3 id="projects" className={`${subhead} mt-32 scroll-mt-24 md:mt-44`}>
            Projects
          </h3>
          <div className="grid gap-8 md:gap-12 lg:grid-cols-2">
            {projects.map((p, i) => {
              const body = (
                <>
                  {p.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" aria-hidden loading="lazy" className="card-bg" />
                  )}
                  <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <h4 className="mt-4 text-2xl font-bold md:text-3xl">{p.title}</h4>
                  <p className="card-blurb mt-3 text-base font-medium text-foreground md:text-lg">{p.blurb}</p>
                  <p className="mt-auto pt-8 font-mono text-xs text-muted md:text-sm">{p.tags.join(" / ")}</p>
                  {/* A bright, glowing stretch of the card's own border that travels around it (on hover). */}
                  <svg aria-hidden className="card-beam">
                    <rect className="card-beam-line" pathLength="100" />
                  </svg>
                </>
              );
              const cls = "project-card flex min-h-[340px] flex-col md:min-h-[420px]";
              return p.href ? (
                <a key={p.title} href={p.href} target="_blank" rel="noreferrer" className={cls}>
                  {body}
                </a>
              ) : (
                <div key={p.title} className={cls}>
                  {body}
                </div>
              );
            })}
          </div>
        </section>

        <section id="contact" className="relative z-10 mx-auto flex w-full max-w-3xl scroll-mt-[-2.75rem] flex-col items-center px-6 pb-24 pt-8 text-center md:scroll-mt-[-4.75rem] md:pb-32">
          <h3 className="text-3xl font-bold md:text-5xl">Reach me here!</h3>
          <p className="mt-4 max-w-md text-base text-muted md:text-lg">
            Interesed in connecting, reaching out, or just want to say hi? My inbox is always open.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 md:gap-4">
            {contacts.map((c) => (
              <a
                key={c.label}
                href={c.href}
                target={c.href.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                className="btn-outline gap-2.5 font-mono"
              >
                <ContactIcon label={c.label} />
                {c.label}
              </a>
            ))}
          </div>
        </section>

        <footer className="relative z-10 mx-auto w-full max-w-7xl border-t border-border px-6 py-8 font-mono text-xs uppercase tracking-[0.12em] text-muted">
          © {new Date().getFullYear()} Marvin Zhai
        </footer>
      </div>
    </main>
  );
}
