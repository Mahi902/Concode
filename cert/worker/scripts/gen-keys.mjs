// Makes the three secrets the identity and certificate features need.
//   node scripts/gen-keys.mjs --dev      writes .dev.vars and vault-private.jwk.json for local testing
//   node scripts/gen-keys.mjs            prints the values (the browser page web/setup-keys.html does the same)
import { writeFileSync } from "node:fs";

const b64url = (u8) => Buffer.from(u8).toString("base64url");
const admin = b64url(crypto.getRandomValues(new Uint8Array(32)));
const sign = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
const signingKey = JSON.stringify(await crypto.subtle.exportKey("jwk", sign.privateKey));
const vault = await crypto.subtle.generateKey(
  { name: "RSA-OAEP", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
const vaultPublic = JSON.stringify(await crypto.subtle.exportKey("jwk", vault.publicKey));
const vaultPrivate = JSON.stringify(await crypto.subtle.exportKey("jwk", vault.privateKey));

if (process.argv.includes("--dev")) {
  writeFileSync(".dev.vars", `ADMIN_TOKEN='${admin}'\nSIGNING_KEY='${signingKey}'\nVAULT_PUBLIC_KEY='${vaultPublic}'\n`);
  writeFileSync("vault-private.jwk.json", vaultPrivate);
  writeFileSync(".admin-token", admin);
  console.log("Wrote .dev.vars, vault-private.jwk.json and .admin-token (all git-ignored).");
} else {
  console.log(`ADMIN_TOKEN\n${admin}\n\nSIGNING_KEY\n${signingKey}\n\nVAULT_PUBLIC_KEY\n${vaultPublic}\n\nvault-private.jwk.json (KEEP OFFLINE, never upload)\n${vaultPrivate}`);
}
