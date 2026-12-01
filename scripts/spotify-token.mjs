// One-time helper: logs you in to Spotify and prints a refresh token for .env.local.
//   1. Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local
//   2. In your Spotify app settings add the redirect URI  http://127.0.0.1:3000/callback
//   3. Stop `npm run dev` (it uses port 3000), then run:  node scripts/spotify-token.mjs
//      (another port: node scripts/spotify-token.mjs 8888, and register that URI instead)
import http from "node:http";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";

const env = {};
try {
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}
const id = process.env.SPOTIFY_CLIENT_ID || env.SPOTIFY_CLIENT_ID;
const secret = process.env.SPOTIFY_CLIENT_SECRET || env.SPOTIFY_CLIENT_SECRET;
if (!id || !secret) {
  console.error("Missing SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET in .env.local");
  process.exit(1);
}

const PORT = Number(process.argv[2]) || 3000;
const redirect = `http://127.0.0.1:${PORT}/callback`;
const scope = "user-read-currently-playing user-read-recently-played";
const authUrl =
  "https://accounts.spotify.com/authorize?" +
  new URLSearchParams({ response_type: "code", client_id: id, scope, redirect_uri: redirect });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400).end("Spotify returned no code: " + (url.searchParams.get("error") || "unknown"));
    return;
  }
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect }),
  });
  const data = await r.json();
  if (!data.refresh_token) {
    res.writeHead(500).end("Token exchange failed: " + (data.error_description || data.error));
    console.error("Token exchange failed:", data.error_description || data.error);
    server.close();
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain" }).end("Done. You can close this tab and go back to the terminal.");
  console.log("\nAdd this line to .env.local:\n\nSPOTIFY_REFRESH_TOKEN=" + data.refresh_token + "\n");
  server.close();
});

server.on("error", (e) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${PORT} is busy. Stop npm run dev (or whatever uses it) and run this again.` : e);
  process.exit(1);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Opening Spotify login. If nothing opens, visit:\n" + authUrl + "\n");
  execFile("open", [authUrl], () => {});
});
