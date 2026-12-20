// End-to-end test of identity checks and certificates against a running Worker.
// Start it with: npx wrangler dev --var TIMER_SCALE:0.1 --var PAPER_SIZE:5 --var RETENTION_DAYS:0 --test-scheduled
// (after: node scripts/gen-keys.mjs --dev), then: node scripts/identity-test.mjs http://localhost:8787
import { readFileSync } from "node:fs";
await import(new URL("../../web/vault.js", import.meta.url));
const Vault = globalThis.Vault;

const base = process.argv[2] ?? "http://localhost:8787";
const bank = JSON.parse(readFileSync(new URL("../bank/sample-bank.json", import.meta.url), "utf8"));
const adminToken = readFileSync(new URL("../.admin-token", import.meta.url), "utf8").trim();
const privateJwk = JSON.parse(readFileSync(new URL("../vault-private.jwk.json", import.meta.url), "utf8"));
const lookup = (m) => bank.find((q) => q.stem === m.stem && (q.code ?? null) === (m.code ?? null) && m.options.includes(q.correct));

let failures = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!ok) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = (path, opts = {}) => fetch(base + path, opts);
const admin = (path, opts = {}) => fetch(base + path, { ...opts, headers: { authorization: `Bearer ${adminToken}`, "content-type": "application/json", ...(opts.headers ?? {}) } });
const post = (path, body, headers) => ({ method: "POST", body: JSON.stringify(body), headers });

async function passExam() {
  const a = await (await api("/api/attempts", { method: "POST" })).json();
  const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/attempts/${a.attemptId}/ws`);
  const queue = []; let wake;
  ws.onmessage = (e) => { queue.push(JSON.parse(e.data)); wake?.(); };
  await new Promise((r) => (ws.onopen = r));
  const wait = async (pred, ms = 8000) => { const end = Date.now() + ms; for (;;) { const i = queue.findIndex(pred); if (i >= 0) return queue.splice(i, 1)[0]; const left = end - Date.now(); if (left <= 0) return null; await new Promise((r) => { wake = r; setTimeout(r, left); }); } };
  await wait((m) => m.t === "hello"); ws.send(JSON.stringify({ t: "start" }));
  for (;;) {
    const m = await wait((x) => x.t === "question" || x.t === "result");
    if (!m || m.t === "result") { return { id: a.attemptId, result: m }; }
    ws.send(JSON.stringify({ t: "answer", q: m.n - 1, choice: m.options.indexOf(lookup(m).correct) }));
  }
}
const fakeJpeg = (size) => {
  const b = new Uint8Array(size);
  for (let i = 0; i < size; i += 65536) crypto.getRandomValues(b.subarray(i, Math.min(size, i + 65536)));
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return b;
};
async function submit(id, over = {}) {
  const pub = await (await api("/api/vault-key")).json();
  const pii = { name: "Test Learner", dob: "1990-04-02", country: "Bangladesh", email: "test@example.com" };
  const idDoc = fakeJpeg(300_000), selfie = fakeJpeg(100_000);
  const body = { pii: await Vault.sealJson(pub, pii), id: await Vault.seal(pub, idDoc), selfie: await Vault.seal(pub, selfie), ...over };
  const res = await api(`/api/attempts/${id}/claim`, post(`/api/attempts/${id}/claim`, body, { "content-type": "application/json" }));
  return { res, pii, idDoc, selfie };
}

// --- setup checks ---
const cfg = await (await api("/api/config")).json();
check("identity and certificates are switched on", cfg.identityEnabled && cfg.certificatesEnabled && cfg.minAge === 18, JSON.stringify(cfg));
const pubKey = await (await api("/api/vault-key")).json();
check("vault key is public only (no private part)", pubKey.kty === "RSA" && !pubKey.d && !pubKey.p);

// --- claims need a passed exam ---
const fresh = await (await api("/api/attempts", { method: "POST" })).json();
{
  const r = await api(`/api/attempts/${fresh.attemptId}/claim`, post("", { pii: "x", id: "x", selfie: "x" }, { "content-type": "application/json" }));
  check("cannot claim without passing the exam", r.status === 403);
  const s = await (await api(`/api/attempts/${fresh.attemptId}/claim`)).json();
  check("status says not_passed", s.state === "not_passed");
}

// --- happy path ---
const A = await passExam();
check("exam passed", A.result?.status === "passed");
{
  const s = await (await api(`/api/attempts/${A.id}/claim`)).json();
  check("status is none before submitting", s.state === "none" && s.enabled === true);
}
const bad = await submit(A.id, { id: "not sealed" });
check("unsealed or junk files are refused", bad.res.status === 400);
const sub = await submit(A.id);
check("sealed identity accepted", sub.res.status === 200 && (await sub.res.json()).state === "pending");
check("second submission refused while pending", (await submit(A.id)).res.status === 409);

// --- admin protection ---
check("admin routes need a token", (await api("/api/admin/queue")).status === 401);
check("wrong admin token refused", (await api("/api/admin/queue", { headers: { authorization: "Bearer wrong-wrong-wrong-wrong-wrong" } })).status === 401);

// --- admin review and decryption roundtrip ---
const queue = await (await admin("/api/admin/queue")).json();
check("pending submission is in the queue", queue.some((q) => q.attemptId === A.id));
const detail = await (await admin(`/api/admin/identity/${A.id}`)).json();
check("review detail includes the exam events", Array.isArray(detail.attempt.events) && detail.attempt.result === "pass");
const blob = async (kind) => (await admin(`/api/admin/identity/${A.id}/blob/${kind}`)).text();
const piiBack = await Vault.openJson(privateJwk, await blob("pii"));
check("owner can read the personal details", piiBack.name === "Test Learner" && piiBack.dob === "1990-04-02");
const idBack = await Vault.open(privateJwk, await blob("id")), selfieBack = await Vault.open(privateJwk, await blob("selfie"));
check("ID photo survives chunking and decrypts exactly", idBack.length === sub.idDoc.length && idBack.every((v, i) => v === sub.idDoc[i]));
check("selfie decrypts exactly", selfieBack.length === sub.selfie.length && selfieBack.every((v, i) => v === sub.selfie[i]));
{
  const raw = await blob("pii");
  check("stored text does not contain the name in clear", !raw.includes("Test Learner") && !raw.includes("Bangladesh"));
}
{
  const other = await crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["decrypt"]);
  let failed = false; try { await Vault.open(await crypto.subtle.exportKey("jwk", other.privateKey), await blob("pii")); } catch { failed = true; }
  check("a different private key cannot open it", failed);
}

// --- approve -> certificate ---
const ap = await (await admin(`/api/admin/identity/${A.id}/approve`, post("", { name: "Test Learner" }))).json();
check("approval issues a certificate id", /^CNC-PY-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/.test(ap.certificateId ?? ""), ap.certificateId);
check("approving twice is refused", (await admin(`/api/admin/identity/${A.id}/approve`, post("", { name: "x y" }))).status === 409);
{
  const s = await (await api(`/api/attempts/${A.id}/claim`)).json();
  check("learner status shows the certificate", s.state === "approved" && s.certificateId === ap.certificateId);
}
const pub = await (await api(`/api/certificates/${ap.certificateId}`)).json();
check("public lookup is valid", pub.status === "valid" && pub.name === "Test Learner" && pub.course === "Python Master" && pub.signatureValid === true);
check("public lookup hides score, photo and documents", !("score" in pub) && !JSON.stringify(pub).match(/selfie|dob|email|country|idDoc/i));
{
  const key = await crypto.subtle.importKey("jwk", pub.publicKey, { name: "Ed25519" }, false, ["verify"]);
  const ok = await crypto.subtle.verify({ name: "Ed25519" }, key, Vault.unb64(pub.signature), new TextEncoder().encode(pub.payload));
  check("signature verifies independently with the public key", ok);
  const tampered = pub.payload.replace("Test Learner", "Someone Else");
  const bad = await crypto.subtle.verify({ name: "Ed25519" }, key, Vault.unb64(pub.signature), new TextEncoder().encode(tampered));
  check("a changed name breaks the signature", bad === false);
}
check("lookup works in lower case", (await api(`/api/certificates/${ap.certificateId.toLowerCase()}`)).status === 200);
check("unknown or malformed ids are 404", (await api("/api/certificates/CNC-PY-AAAA-AAAA")).status === 404 && (await api("/api/certificates/nope")).status === 404);

// --- revoke and restore ---
check("revoke needs a reason", (await admin(`/api/admin/certificates/${ap.certificateId}/revoke`, post("", {}))).status === 400);
await admin(`/api/admin/certificates/${ap.certificateId}/revoke`, post("", { reason: "Test revoke" }));
{
  const r = await (await api(`/api/certificates/${ap.certificateId}`)).json();
  check("revoked certificate shows as revoked", r.status === "revoked" && r.revokedReason === "Test revoke" && r.signatureValid === true);
}
await admin(`/api/admin/certificates/${ap.certificateId}/restore`, post("", {}));
check("restore makes it valid again", (await (await api(`/api/certificates/${ap.certificateId}`)).json()).status === "valid");

// --- rejection and resubmission ---
const B = await passExam();
await submit(B.id);
check("reject needs a reason", (await admin(`/api/admin/identity/${B.id}/reject`, post("", {}))).status === 400);
await admin(`/api/admin/identity/${B.id}/reject`, post("", { reason: "Name does not match the ID" }));
{
  const s = await (await api(`/api/attempts/${B.id}/claim`)).json();
  check("rejected learner sees the reason", s.state === "rejected" && s.reason === "Name does not match the ID");
}
check("rejected learner can submit again", (await submit(B.id)).res.status === 200 && (await (await api(`/api/attempts/${B.id}/claim`)).json()).state === "pending");

// --- retention clean-up (the dev server runs with RETENTION_DAYS:0) ---
const sched = await api("/__scheduled");
await sleep(500);
check("clean-up job runs", sched.status === 200);
check("reviewed files are deleted", (await admin(`/api/admin/identity/${A.id}/blob/id`)).status === 404);
check("pending files are kept", (await admin(`/api/admin/identity/${B.id}/blob/id`)).status === 200);
check("certificate survives clean-up", (await (await api(`/api/certificates/${ap.certificateId}`)).json()).status === "valid");

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
