// Shared helpers for the admin API. Files starting with "_" are not exposed as endpoints.
import { list, put, del } from "@vercel/blob";

export const SLOTS = 100;   // most characters allowed
export const MIN_SLOTS = 25; // a 5x5 card needs at least 25
const CONFIG_PREFIX = "config/config-";

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

// Password check: header x-admin-key must equal the ADMIN_PASSWORD environment variable.
export function authorized(req) {
  const want = process.env.ADMIN_PASSWORD;
  const got = req.headers["x-admin-key"];
  if (!want || typeof got !== "string" || got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

export async function readJson(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  if (req.body && Buffer.isBuffer(req.body)) chunks.push(req.body);
  else for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

async function allBlobs(prefix) {
  const out = []; let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

// The newest config file wins; each save writes a new file so CDN caching never serves an old one.
export async function loadConfig() {
  const blobs = await allBlobs(CONFIG_PREFIX);
  if (!blobs.length) return { items: [], updated: null };
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const r = await fetch(blobs[0].url, { cache: "no-store" });
  if (!r.ok) return { items: [], updated: null };
  return await r.json();
}

// { chars: [{ d?: default picture 1..75, name?, url? }] } in game order, 25..100 entries
export function cleanConfig(input) {
  const okUrl = u => typeof u === "string" && /^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\//i.test(u);
  const chars = [];
  for (const c of Array.isArray(input?.chars) ? input.chars.slice(0, SLOTS) : []) {
    if (!c || typeof c !== "object") continue;
    const o = {}, d = Number(c.d);
    if (Number.isInteger(d) && d >= 1 && d <= 75) o.d = d;
    if (typeof c.name === "string" && c.name.trim()) o.name = c.name.trim().slice(0, 40);
    if (okUrl(c.url)) o.url = c.url;
    if (okUrl(c.src)) o.src = c.src;
    if (c.crop && typeof c.crop === "object") {
      const x = Number(c.crop.x), y = Number(c.crop.y), z = Number(c.crop.z);
      if ([x, y, z].every(Number.isFinite)) o.crop = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)), z: Math.min(5, Math.max(1, z)) };
    }
    chars.push(o);
  }
  if (chars.length < MIN_SLOTS) throw new Error(`need at least ${MIN_SLOTS} characters`);
  return { chars, frame: input?.frame === "square" ? "square" : "circle", updated: new Date().toISOString() };
}

export async function saveConfig(cfg) {
  const r = await put(CONFIG_PREFIX + Date.now() + ".json", JSON.stringify(cfg), {
    access: "public", contentType: "application/json", addRandomSuffix: false, cacheControlMaxAge: 60
  });
  // drop older config files and images no longer used by any slot
  const old = (await allBlobs(CONFIG_PREFIX)).filter(b => b.url !== r.url).map(b => b.url);
  const used = new Set((cfg.chars || []).flatMap(i => [i.url, i.src]).filter(Boolean));
  const unused = (await allBlobs("chars/")).filter(b => !used.has(b.url)).map(b => b.url);
  const gone = [...old, ...unused];
  if (gone.length) await del(gone);
  return { url: r.url, removed: unused.length };
}

export { put, allBlobs };
