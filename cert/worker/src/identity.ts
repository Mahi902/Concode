import type { Env } from "./types";
import { intVar, json } from "./util";

/**
 * The learner's browser encrypts every identity file with the owner's PUBLIC key before sending it.
 * This server only stores the sealed text, so it can never read a name, a birthday or a photo.
 * Only the owner's private key (kept off the server) can open them.
 */

const CHUNK = 80_000;                 // keeps every database write well under D1's statement size limit
const LIMITS = { pii: 12_000, id: 1_100_000, selfie: 500_000 } as const;
type Kind = keyof typeof LIMITS;
export const KINDS: Kind[] = ["pii", "id", "selfie"];
const SEALED = /^\{"v":1,"k":"[A-Za-z0-9+/=]+","iv":"[A-Za-z0-9+/=]+","c":"[A-Za-z0-9+/=]+"\}$/;

export function vaultKey(env: Env): JsonWebKey | null {
  if (!env.VAULT_PUBLIC_KEY) return null;
  try {
    const k = JSON.parse(env.VAULT_PUBLIC_KEY) as JsonWebKey;
    return k.kty === "RSA" && k.n && !k.d ? k : null; // refuse a key that contains the private part
  } catch { return null; }
}

export async function claimStatus(env: Env, attemptId: string): Promise<Response> {
  const attempt = await env.DB.prepare("SELECT result FROM attempts WHERE id = ?").bind(attemptId).first<{ result: string }>();
  if (!attempt || attempt.result !== "pass") return json({ state: "not_passed" });
  const rec = await env.DB.prepare(
    "SELECT status, reject_reason, certificate_id FROM identity_records WHERE attempt_id = ?",
  ).bind(attemptId).first<{ status: string; reject_reason: string | null; certificate_id: string | null }>();
  if (!rec) return json({ state: "none", enabled: vaultKey(env) !== null });
  return json({
    state: rec.status, // pending | approved | rejected
    reason: rec.status === "rejected" ? rec.reject_reason : undefined,
    certificateId: rec.status === "approved" ? rec.certificate_id : undefined,
    enabled: vaultKey(env) !== null,
  });
}

export async function submitIdentity(env: Env, attemptId: string, request: Request): Promise<Response> {
  if (!vaultKey(env)) return json({ error: "identity_not_configured" }, 503);

  const attempt = await env.DB.prepare("SELECT result FROM attempts WHERE id = ?").bind(attemptId).first<{ result: string }>();
  if (!attempt || attempt.result !== "pass") return json({ error: "exam_not_passed" }, 403);

  const existing = await env.DB.prepare("SELECT status FROM identity_records WHERE attempt_id = ?").bind(attemptId).first<{ status: string }>();
  if (existing && existing.status !== "rejected") return json({ error: "already_submitted", state: existing.status }, 409);

  let body: Record<Kind, unknown>;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  const parts = {} as Record<Kind, string>;
  for (const kind of KINDS) {
    const v = body[kind];
    if (typeof v !== "string" || v.length < 100 || v.length > LIMITS[kind] || !SEALED.test(v)) {
      return json({ error: "bad_file", kind }, 400);
    }
    parts[kind] = v;
  }

  const now = Date.now();
  const statements = [
    env.DB.prepare("DELETE FROM identity_chunks WHERE attempt_id = ?").bind(attemptId),
    env.DB.prepare(
      `INSERT OR REPLACE INTO identity_records (attempt_id, status, submitted_at, reviewed_at, reject_reason, certificate_id, purged_at)
       VALUES (?, 'pending', ?, NULL, NULL, NULL, NULL)`,
    ).bind(attemptId, now),
  ];
  for (const kind of KINDS) {
    const text = parts[kind];
    for (let i = 0, seq = 0; i < text.length; i += CHUNK, seq++) {
      statements.push(env.DB.prepare("INSERT INTO identity_chunks (attempt_id, kind, seq, data) VALUES (?, ?, ?, ?)")
        .bind(attemptId, kind, seq, text.slice(i, i + CHUNK)));
    }
  }
  await env.DB.batch(statements);
  return json({ state: "pending" });
}

export async function readBlob(env: Env, attemptId: string, kind: string): Promise<string | null> {
  const { results } = await env.DB.prepare(
    "SELECT data FROM identity_chunks WHERE attempt_id = ? AND kind = ? ORDER BY seq",
  ).bind(attemptId, kind).all<{ data: string }>();
  return results.length ? results.map((r) => r.data).join("") : null;
}

/** Deletes encrypted files whose retention period is over. Certificates are kept. */
export async function purgeExpired(env: Env): Promise<number> {
  const days = intVar(env.RETENTION_DAYS, 30);
  const cutoff = Date.now() - days * 86_400_000;
  const { results } = await env.DB.prepare(
    `SELECT attempt_id FROM identity_records
     WHERE purged_at IS NULL AND ((status != 'pending' AND reviewed_at < ?) OR submitted_at < ?)
     LIMIT 15`,
  ).bind(cutoff, cutoff - 60 * 86_400_000).all<{ attempt_id: string }>();
  for (const r of results) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM identity_chunks WHERE attempt_id = ?").bind(r.attempt_id),
      env.DB.prepare("UPDATE identity_records SET purged_at = ? WHERE attempt_id = ?").bind(Date.now(), r.attempt_id),
    ]);
  }
  return results.length;
}
