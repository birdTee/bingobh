// POST /api/save { chars: [{ d?, name?, url? }] } -> saves the character list (25-100), removes unused images
import { send, authorized, readJson, cleanConfig, saveConfig } from "./_lib.js";
export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!authorized(req)) return send(res, 401, { error: "wrong password" });
  try {
    const cfg = cleanConfig(await readJson(req));
    const r = await saveConfig(cfg);
    send(res, 200, { ok: true, count: cfg.chars.length, removed: r.removed, updated: cfg.updated });
  } catch (e) {
    send(res, /need at least/.test(e.message) ? 400 : 500, { error: String(e.message || e) });
  }
}
