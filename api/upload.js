// POST /api/upload  { n, data: "data:image/webp;base64,..." } -> { url }
// The admin page resizes images in the browser first, so bodies stay small.
import { send, authorized, readJson, put, SLOTS } from "./_lib.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!authorized(req)) return send(res, 401, { error: "wrong password" });
  try {
    const { n, data, kind } = await readJson(req);   // kind "orig" = full photo kept for re-cropping
    const slot = Number(n);
    if (!Number.isInteger(slot) || slot < 1 || slot > SLOTS) return send(res, 400, { error: "bad slot" });
    const m = /^data:(image\/(webp|png|jpeg));base64,(.+)$/.exec(data || "");
    if (!m) return send(res, 400, { error: "bad image" });
    const buf = Buffer.from(m[3], "base64");
    if (buf.length > 4 * 1024 * 1024) return send(res, 413, { error: "image too large" });
    const ext = m[2] === "jpeg" ? "jpg" : m[2];
    const r = await put(`chars/c${String(slot).padStart(2, "0")}${kind === "orig" ? "-o" : ""}.${ext}`, buf, {
      access: "public", contentType: m[1], addRandomSuffix: true, cacheControlMaxAge: 31536000
    });
    send(res, 200, { url: r.url });
  } catch (e) {
    send(res, 500, { error: String(e.message || e) });
  }
}
