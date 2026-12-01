import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run dev` keeps using .next. One-off verification builds set NEXT_DIST_DIR=.next-verify so they
  // never write into the folder a running dev server is watching (that made dev miss CSS updates).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Pin the project root to this folder no matter where `next` is launched from.
  // (Without it Next inferred a parent/home folder from stray lockfiles, which broke
  // file watching and module resolution, e.g. "can't resolve 'tailwindcss'".)
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;
