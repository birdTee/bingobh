// GET /api/config -> { items: [{ n, name?, url? }], updated }  (public, used by the game pages)
// Cached at Vercel's edge for 30s so many players opening the game cost only a few storage operations.
// The admin page adds ?fresh=<time> to skip the cache.
import { loadConfig } from "./_lib.js";
export default async function handler(req, res) {
  let cfg;
  try { cfg = await loadConfig(); } catch (e) { cfg = { items: [], updated: null, error: "storage-unavailable" }; }
  const fresh = /[?&]fresh=/.test(req.url || "");
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", fresh ? "no-store" : "public, max-age=0, s-maxage=30, stale-while-revalidate=300");
  res.end(JSON.stringify(cfg));
}
