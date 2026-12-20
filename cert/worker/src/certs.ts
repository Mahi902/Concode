import type { Env } from "./types";
import { b64decode, b64encode, randomInt } from "./util";

export const COURSES: Record<string, { title: string; code: string }> = {
  python: { title: "Python Master", code: "PY" },
};

// No 0, O, 1, I or L, so ids are easy to read out loud.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Random, unguessable, readable: CNC-PY-7F3K-92QD */
export function newCertificateId(code: string): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `CNC-${code}-${s.slice(0, 4)}-${s.slice(4)}`;
}
export const ID_PATTERN = /^CNC-[A-Z]{2}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;

function parseKey(raw: string | undefined): JsonWebKey | null {
  if (!raw) return null;
  try { return JSON.parse(raw) as JsonWebKey; } catch { return null; }
}

/** The public half of the signing key, safe to publish. */
export function publicKeyOf(env: Env): JsonWebKey | null {
  const k = parseKey(env.SIGNING_KEY);
  if (!k || k.kty !== "OKP" || !k.x) return null;
  return { kty: "OKP", crv: "Ed25519", x: k.x };
}

export async function sign(env: Env, text: string): Promise<string> {
  const jwk = parseKey(env.SIGNING_KEY);
  if (!jwk) throw new Error("signing_not_configured");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "Ed25519" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "Ed25519" }, key, new TextEncoder().encode(text));
  return b64encode(new Uint8Array(sig));
}

export async function verify(env: Env, text: string, signature: string): Promise<boolean> {
  const jwk = publicKeyOf(env);
  if (!jwk) return false;
  try {
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "Ed25519" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "Ed25519" }, key, b64decode(signature), new TextEncoder().encode(text));
  } catch { return false; }
}
