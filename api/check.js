// POST /api/check -> 200 if the x-admin-key header is the admin password
import { send, authorized } from "./_lib.js";
export default async function handler(req, res) {
  if (!process.env.ADMIN_PASSWORD) return send(res, 500, { error: "ADMIN_PASSWORD is not set on Vercel" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return send(res, 500, { error: "Blob storage is not connected" });
  if (!authorized(req)) return send(res, 401, { error: "wrong password" });
  send(res, 200, { ok: true });
}
