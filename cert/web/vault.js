/* Browser-side sealing for identity files.
   A random AES-256-GCM key encrypts the data. That key is then locked with the owner's RSA-OAEP PUBLIC key.
   The server stores only the sealed result and cannot open it. The owner's private key opens it in the admin page. */
(function (g) {
  const b64 = (u8) => {
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const RSA = { name: "RSA-OAEP", hash: "SHA-256" };

  /** Returns a sealed envelope as a single-line JSON string. */
  async function seal(publicJwk, bytes) {
    if (publicJwk.d) throw new Error("That is a private key. Refusing to use it.");
    const pub = await crypto.subtle.importKey("jwk", publicJwk, RSA, false, ["encrypt"]);
    const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, bytes));
    const wrapped = new Uint8Array(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pub, await crypto.subtle.exportKey("raw", aes)));
    return JSON.stringify({ v: 1, k: b64(wrapped), iv: b64(iv), c: b64(ct) });
  }

  /** Opens a sealed envelope with the owner's private key. Returns the original bytes. */
  async function open(privateJwk, sealed) {
    const env = typeof sealed === "string" ? JSON.parse(sealed) : sealed;
    if (env.v !== 1) throw new Error("Unknown format");
    const priv = await crypto.subtle.importKey("jwk", privateJwk, RSA, false, ["decrypt"]);
    const raw = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, priv, unb64(env.k));
    const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(env.iv) }, aes, unb64(env.c)));
  }

  const sealJson = (publicJwk, obj) => seal(publicJwk, new TextEncoder().encode(JSON.stringify(obj)));
  const openJson = async (privateJwk, sealed) => JSON.parse(new TextDecoder().decode(await open(privateJwk, sealed)));

  g.Vault = { seal, open, sealJson, openJson, b64, unb64 };
})(globalThis);
