// POST /api/save { items: [{ n, name?, url? }] } -> saves names/images for all slots, removes unused images
import { send, authorized, readJson, cleanConfig, saveConfig } from "./_lib.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!authorized(req)) return send(res, 401, { error: "wrong password" });
  try {
    const cfg = cleanConfig(await readJson(req));
    const r = await saveConfig(cfg);
    send(res, 200, { ok: true, count: cfg.items.length, removed: r.removed, updated: cfg.updated });
  } catch (e) {
    send(res, 500, { error: String(e.message || e) });
  }
}
