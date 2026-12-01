import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const { SPOTIFY_CLIENT_ID: ID, SPOTIFY_CLIENT_SECRET: SECRET, SPOTIFY_REFRESH_TOKEN: REFRESH } = process.env;

let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.expires > Date.now() + 30_000) return cached.token;
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${ID}:${SECRET}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: REFRESH! }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error("token");
  const d = await r.json();
  cached = { token: d.access_token, expires: Date.now() + d.expires_in * 1000 };
  return cached.token;
}

type Track = {
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  external_urls: { spotify: string };
  duration_ms: number;
};

const shape = (t: Track, isPlaying: boolean, progressMs = 0) => ({
  configured: true,
  isPlaying,
  title: t.name,
  artist: t.artists.map((a) => a.name).join(", "),
  album: t.album.name,
  // images are largest first; the card shows a small square
  art: t.album.images[t.album.images.length - 2]?.url ?? t.album.images[0]?.url ?? null,
  url: t.external_urls.spotify,
  progressMs,
  durationMs: t.duration_ms,
});

const json = (body: unknown) => NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });

export async function GET() {
  if (!ID || !SECRET || !REFRESH) return json({ configured: false });
  try {
    const token = await accessToken();
    const headers = { Authorization: `Bearer ${token}` };
    const now = await fetch("https://api.spotify.com/v1/me/player/currently-playing", { headers, cache: "no-store" });
    if (now.status === 200) {
      const d = await now.json();
      if (d?.item?.type === "track") return json(shape(d.item, !!d.is_playing, d.progress_ms ?? 0));
    }
    // nothing playing (204), an ad, or a podcast: show the last played track instead
    const recent = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", { headers, cache: "no-store" });
    if (recent.ok) {
      const d = await recent.json();
      const t = d?.items?.[0]?.track;
      if (t) return json(shape(t, false));
    }
    return json({ configured: true, empty: true });
  } catch {
    return json({ configured: true, error: true });
  }
}
