// GET /api/config -> { items: [{ n, name?, url? }], updated }  (public, used by the game pages)
import { send, loadConfig } from "./_lib.js";
export default async function handler(req, res) {
  try {
    const cfg = await loadConfig();
    res.setHeader("CDN-Cache-Control", "no-store");
    send(res, 200, cfg);
  } catch (e) {
    send(res, 200, { items: [], updated: null, error: "storage-unavailable" });
  }
}
