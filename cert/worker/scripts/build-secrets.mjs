// Collects the Worker secrets from GitHub secrets (passed in as S_* environment variables), checks they are the right
// kind of key, and prints JSON for `wrangler secret bulk`. Refuses to upload a private vault key.
const out = {};
const fail = (m) => { console.error("::error title=Secret problem::" + m); process.exit(1); };
const get = (k) => (process.env["S_" + k] ?? "").trim();

const admin = get("ADMIN_TOKEN");
if (admin) { if (admin.length < 20) fail("ADMIN_TOKEN is too short. Use the one made by the key page (it is about 43 characters)."); out.ADMIN_TOKEN = admin; }

const signing = get("SIGNING_KEY");
if (signing) {
  let k; try { k = JSON.parse(signing); } catch { fail("SIGNING_KEY is not valid JSON. Paste the whole value from the key page."); }
  if (k.kty !== "OKP" || k.crv !== "Ed25519" || !k.d || !k.x) fail("SIGNING_KEY must be the Ed25519 private key from the key page.");
  out.SIGNING_KEY = JSON.stringify(k);
}

const vault = get("VAULT_PUBLIC_KEY");
if (vault) {
  let k; try { k = JSON.parse(vault); } catch { fail("VAULT_PUBLIC_KEY is not valid JSON. Paste the whole value from the key page."); }
  if (k.d || k.p || k.q) fail("VAULT_PUBLIC_KEY contains PRIVATE key parts. Never upload the private vault key. Paste the PUBLIC one.");
  if (k.kty !== "RSA" || !k.n) fail("VAULT_PUBLIC_KEY must be the RSA public key from the key page.");
  out.VAULT_PUBLIC_KEY = JSON.stringify(k);
}
console.log(JSON.stringify(out));
