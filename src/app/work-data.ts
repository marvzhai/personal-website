// Edit this file to fill in the Work section. Add, remove or reorder entries freely.

export type Experience = {
  period: string; // e.g. "Jun 2025 — Present"
  role: string;
  company: string;
  summary: string; // one or two sentences
  points: string[]; // short bullets (optional, can be empty)
  tags: string[]; // tech / skills (optional)
};

export type Project = {
  title: string;
  blurb: string;
  tags: string[];
  image?: string; // card background, in /public (shown at low opacity)
  href?: string; // makes the whole card a link
};

// Newest first.
export const experience: Experience[] = [
  {
    period: "Jun 26' — Present",
    role: "AI Software Engineering Intern",
    company: "Supermicro",
    summary: "",
    points: ["Engineered an Agentic RAG system to aid test engineers in diagnosing GPU failures", "Created a QC dashboard with built-in failure description classification"],
    tags: ["Python", "ChromaDB", "Docker", "PostgreSQL", "MCP", "LLMs"],
  },
  {
    period: "Summer 2025",
    role: "Software Engineering Intern",
    company: "SJSU College of Engineering",
    summary: "",
    points: ["Implemented audit logging solutions for monitoring and understanding site usage", "Built automated REST API test cases for backend security and reliability"],
    tags: ["MongoDB", "React", "Express.js", "REST APIs", "Nginx"],
  },
  {
    period: "Sep 23' — Dec 25'",
    role: "Fullstack Web Developer",
    company: "ACM @ SJSU",
    summary: "",
    points: [
      "Built web application UI features in Next.js and TypeScript for 150+ users",
      "Implemented REST endpoints with NextAuth.js authentication",
    ],
    tags: ["TypeScript", "Next.js", "Node.js","PostgreSQL"],
  },
];

export const projects: Project[] = [
  {
    title: "Dyno",
    blurb:
      "Self-learning API security middleware for FastAPI. A multi-agent LLM pipeline spots brute force and scraping, then escalates from delays to CAPTCHAs to bans, learning from past incidents via RAG.",
    tags: ["FastAPI", "Redis", "Elasticsearch", "ChromaDB", "Groq"],
    image: "/projects/dyno.webp",
    href: "https://github.com/marvzhai/Lookout",
  },
  {
    title: "HeadsUp!",
    blurb:
      "Voice-first assistant on Meta Ray-Ban glasses for blind and low-vision users: spoken head-level hazard warnings, searchable memory of what you saw, and a family dashboard.",
    tags: ["FastAPI", "Claude", "YOLO", "SpacetimeDB", "Cartesia"],
    image: "/projects/headsup-dashboard.webp",
    href: "https://github.com/marvzhai/heads-up",
  },
  {
    title: "MERIT Drone",
    blurb:
      "A search-and-rescue drone that utilizes Gemini to find people in aerial frames with confidence scores and bounding boxes, streamed live to operators over WebSockets.",
    tags: ["FastAPI", "Gemini", "MongoDB", "WebSockets", "Docker"],
    image: "/projects/merit.webp",
    href: "https://github.com/Spring-2025-PNM-Project/SARDrone-Backend",
  },
  {
    title: "Lookout",
    blurb:
      "AI surveillance that flags the threats you define. Live webcam feeds go to Gemini for video analysis, with a Fetch.ai agent that turns plain-English requests into new detection prompts.",
    tags: ["React", "Flask", "Gemini", "Fetch.ai", "MongoDB"],
    image: "/projects/lookout.webp",
    href: "https://github.com/marvzhai/Dyno",
  },
];

// Shown in the hero and the Contact section. Replace the placeholder email / LinkedIn.
export const contacts = [
  { label: "Email", href: "mailto:marvzhai@gmail.com" },
  { label: "GitHub", href: "https://github.com/marvzhai" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/marvinzhai" },
];

// White-on-transparent logos (public/tech, from Simple Icons, CC0) scattered over the hero landscape.
// Only technologies that have a logo are listed; add a PNG to public/tech and a line here to include more.
export const techLogos: { label: string; src: string }[] = [
  { label: "Python", src: "/tech/python.png" },
  { label: "Docker", src: "/tech/docker.png" },
  { label: "PostgreSQL", src: "/tech/postgresql.png" },
  { label: "MCP", src: "/tech/modelcontextprotocol.png" },
  { label: "MongoDB", src: "/tech/mongodb.png" },
  { label: "React", src: "/tech/react.png" },
  { label: "Express.js", src: "/tech/express.png" },
  { label: "TypeScript", src: "/tech/typescript.png" },
  { label: "Next.js", src: "/tech/nextdotjs.png" },
  { label: "Node.js", src: "/tech/nodedotjs.png" },
  { label: "FastAPI", src: "/tech/fastapi.png" },
  { label: "Redis", src: "/tech/redis.png" },
  { label: "Elasticsearch", src: "/tech/elasticsearch.png" },
  { label: "Claude", src: "/tech/claude.png" },
  { label: "Gemini", src: "/tech/googlegemini.png" },
  { label: "Flask", src: "/tech/flask.png" },
  { label: "Nginx", src: "/tech/nginx.png" },
];
