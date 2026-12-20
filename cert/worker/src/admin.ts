import type { Env } from "./types";
import { COURSES, ID_PATTERN, newCertificateId, publicKeyOf, sign, verify } from "./certs";
import { KINDS, readBlob } from "./identity";
import { json, safeEqual } from "./util";

async function authorized(request: Request, env: Env): Promise<boolean> {
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 20 || !given) return false;
  return safeEqual(given, env.ADMIN_TOKEN);
}

const cleanName = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const n = v.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  return n.length >= 2 && n.length <= 100 ? n : null;
};

export async function handleAdmin(request: Request, env: Env, path: string): Promise<Response> {
  if (!(await authorized(request, env))) return json({ error: "unauthorized" }, 401);
  const method = request.method;

  if (path === "/api/admin/queue" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT r.attempt_id, r.submitted_at, a.score, a.total, a.review_status, a.events
       FROM identity_records r JOIN attempts a ON a.id = r.attempt_id
       WHERE r.status = 'pending' ORDER BY r.submitted_at LIMIT 100`,
    ).all<{ attempt_id: string; submitted_at: number; score: number; total: number; review_status: string; events: string }>();
    return json(results.map((r) => ({
      attemptId: r.attempt_id, submittedAt: r.submitted_at, score: r.score, total: r.total, reviewStatus: r.review_status,
      eventCount: (JSON.parse(r.events) as unknown[]).length,
    })));
  }

  if (path === "/api/admin/certificates" && method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, holder_name, course, issued_at, status, revoked_reason FROM certificates ORDER BY issued_at DESC LIMIT 200",
    ).all();
    return json(results);
  }

  let m = path.match(/^\/api\/admin\/identity\/([0-9a-f-]{36})$/);
  if (m && method === "GET") {
    const rec = await env.DB.prepare("SELECT * FROM identity_records WHERE attempt_id = ?").bind(m[1]).first();
    const att = await env.DB.prepare(
      "SELECT course, started_at, finished_at, total, score, result, events, review_status FROM attempts WHERE id = ?",
    ).bind(m[1]).first<{ events: string } & Record<string, unknown>>();
    if (!rec || !att) return json({ error: "not_found" }, 404);
    return json({ record: rec, attempt: { ...att, events: JSON.parse(att.events) } });
  }

  m = path.match(/^\/api\/admin\/identity\/([0-9a-f-]{36})\/blob\/(pii|id|selfie)$/);
  if (m && method === "GET") {
    if (!KINDS.includes(m[2] as never)) return json({ error: "bad_kind" }, 400);
    const blob = await readBlob(env, m[1], m[2]);
    return blob ? new Response(blob, { headers: { "content-type": "text/plain", "cache-control": "no-store" } }) : json({ error: "not_found" }, 404);
  }

  m = path.match(/^\/api\/admin\/identity\/([0-9a-f-]{36})\/(approve|reject)$/);
  if (m && method === "POST") {
    const [, attemptId, action] = m;
    let body: { name?: unknown; reason?: unknown };
    try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400); }

    const rec = await env.DB.prepare("SELECT status FROM identity_records WHERE attempt_id = ?").bind(attemptId).first<{ status: string }>();
    if (!rec || rec.status !== "pending") return json({ error: "not_pending" }, 409);

    if (action === "reject") {
      const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";
      if (!reason) return json({ error: "reason_required" }, 400);
      await env.DB.prepare("UPDATE identity_records SET status = 'rejected', reviewed_at = ?, reject_reason = ? WHERE attempt_id = ?")
        .bind(Date.now(), reason, attemptId).run();
      return json({ state: "rejected" });
    }

    const name = cleanName(body.name);
    if (!name) return json({ error: "bad_name" }, 400);
    const att = await env.DB.prepare("SELECT course, result FROM attempts WHERE id = ?").bind(attemptId).first<{ course: string; result: string }>();
    if (!att || att.result !== "pass") return json({ error: "exam_not_passed" }, 403);
    const course = COURSES[att.course];
    if (!course) return json({ error: "unknown_course" }, 400);
    if (!publicKeyOf(env)) return json({ error: "signing_not_configured" }, 503);

    const now = Date.now();
    const id = newCertificateId(course.code);
    const payload = JSON.stringify({ v: 1, id, name, course: course.title, issued: new Date(now).toISOString().slice(0, 10) });
    const signature = await sign(env, payload);
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO certificates (id, attempt_id, course, holder_name, issued_at, payload, signature, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'valid')",
      ).bind(id, attemptId, att.course, name, now, payload, signature),
      env.DB.prepare("UPDATE identity_records SET status = 'approved', reviewed_at = ?, certificate_id = ? WHERE attempt_id = ?")
        .bind(now, id, attemptId),
    ]);
    return json({ state: "approved", certificateId: id });
  }

  m = path.match(/^\/api\/admin\/certificates\/([A-Z0-9-]+)\/(revoke|restore)$/);
  if (m && method === "POST" && ID_PATTERN.test(m[1])) {
    let body: { reason?: unknown } = {};
    try { body = await request.json(); } catch { /* restore needs no body */ }
    if (m[2] === "revoke") {
      const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";
      if (!reason) return json({ error: "reason_required" }, 400);
      const r = await env.DB.prepare("UPDATE certificates SET status = 'revoked', revoked_at = ?, revoked_reason = ? WHERE id = ?")
        .bind(Date.now(), reason, m[1]).run();
      return r.meta.changes ? json({ status: "revoked" }) : json({ error: "not_found" }, 404);
    }
    const r = await env.DB.prepare("UPDATE certificates SET status = 'valid', revoked_at = NULL, revoked_reason = NULL WHERE id = ?").bind(m[1]).run();
    return r.meta.changes ? json({ status: "valid" }) : json({ error: "not_found" }, 404);
  }

  return json({ error: "not_found" }, 404);
}

/** Public lookup. Returns only what belongs on a certificate: never the score, photo or documents. */
export async function publicCertificate(env: Env, rawId: string): Promise<Response> {
  const id = rawId.toUpperCase();
  if (!ID_PATTERN.test(id)) return json({ error: "not_found" }, 404);
  const row = await env.DB.prepare(
    "SELECT id, holder_name, payload, signature, status, revoked_at, revoked_reason FROM certificates WHERE id = ?",
  ).bind(id).first<{ id: string; holder_name: string; payload: string; signature: string; status: string; revoked_at: number | null; revoked_reason: string | null }>();
  if (!row) return json({ error: "not_found" }, 404);
  const p = JSON.parse(row.payload) as { course: string; issued: string };
  return json({
    id: row.id, name: row.holder_name, course: p.course, issued: p.issued,
    status: row.status,
    revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString().slice(0, 10) : undefined,
    revokedReason: row.status === "revoked" ? row.revoked_reason : undefined,
    payload: row.payload, signature: row.signature, publicKey: publicKeyOf(env),
    signatureValid: await verify(env, row.payload, row.signature),
  });
}
