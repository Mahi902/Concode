/* The learner's certificate claim: identity form, status, and the finished certificate link.
   Everything private is sealed in the browser (see vault.js) before it is sent. */
(function (g) {
  const KEY = "concode-claim";
  const remember = (id) => { try { localStorage.setItem(KEY, id); } catch { /* storage blocked */ } };
  const remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

  const ageOn = (dob) => {
    const d = new Date(dob + "T00:00:00Z"); if (Number.isNaN(+d)) return -1;
    const n = new Date(); let a = n.getUTCFullYear() - d.getUTCFullYear();
    if (n.getUTCMonth() < d.getUTCMonth() || (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) a--;
    return a;
  };

  /** Shrinks a photo to a JPEG small enough to store. Returns a Blob. */
  async function toJpeg(file, maxSide, maxBytes) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("We could not read that picture. Try a normal photo (JPG or PNG)."); }
    for (const factor of [1, 0.75, 0.55, 0.4]) {
      const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height)) * factor;
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale));
      const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
      for (let q = 0.88; q >= 0.5; q -= 0.1) {
        const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", q));
        if (blob && blob.size <= maxBytes) return blob;
      }
    }
    throw new Error("That picture is too detailed to shrink. Try a smaller photo.");
  }

  const REJECTED = "Your documents were not accepted.";

  function mount(box, attemptId, cfg) {
    remember(attemptId);
    const set = (...nodes) => box.replaceChildren(...nodes);
    const say = (text, bad) => h("p", { class: bad ? "note bad" : "muted" }, text);

    async function refresh() {
      set(say("Checking your certificate status..."));
      let s;
      try { s = await (await fetch(`/api/attempts/${attemptId}/claim`)).json(); }
      catch { set(say("Could not reach the server. Try again in a moment.", true), h("button", { class: "btn", onclick: refresh }, "Try again")); return; }

      if (s.state === "approved") {
        set(h("h2", {}, "Your certificate is ready"),
          h("p", {}, "Your certificate id is ", h("strong", {}, s.certificateId), "."),
          h("p", {}, h("a", { class: "btn", href: `/verify?id=${encodeURIComponent(s.certificateId)}` }, "View and download your certificate")));
      } else if (s.state === "pending") {
        set(h("h2", {}, "Waiting for review"),
          h("p", {}, "Your documents are with the reviewer. This can take a while. Come back to this page any time to check."),
          h("p", { class: "muted" }, "Your private link (keep it, it lets you check later): ", h("code", {}, `${location.origin}/?claim=${attemptId}`)),
          h("button", { class: "btn", onclick: refresh }, "Check again"));
      } else if (s.state === "rejected") {
        form(s.reason || REJECTED);
      } else if (s.state === "none") {
        if (!s.enabled) set(h("h2", {}, "Certificates are not switched on yet"), h("p", {}, "You passed the exam. The owner has not finished setting up certificates, so nothing can be issued yet."));
        else form();
      } else {
        set(say("This attempt did not pass the exam, so there is no certificate to claim.", true));
      }
    }

    function form(rejectedReason) {
      const minAge = cfg.minAge ?? 18;
      const field = (label, input, hint) => h("label", { class: "field" }, h("span", { class: "lab" }, label), input, hint ? h("span", { class: "hint" }, hint) : null);
      const name = h("input", { type: "text", autocomplete: "name", maxlength: "100", required: true });
      const dob = h("input", { type: "date", autocomplete: "bday", required: true });
      const country = h("input", { type: "text", autocomplete: "country-name", maxlength: "60", required: true });
      const email = h("input", { type: "email", autocomplete: "email", maxlength: "120", required: true });
      const idFile = h("input", { type: "file", accept: "image/*", required: true });
      const selfieFile = h("input", { type: "file", accept: "image/*", capture: "user", required: true });
      const idPrev = h("div", { class: "prev" }), selfiePrev = h("div", { class: "prev" });
      const agree = h("input", { type: "checkbox" });
      const status = h("div", { "aria-live": "polite" });
      const go = h("button", { class: "btn", type: "submit", disabled: true }, "Send for review");
      agree.addEventListener("change", () => { go.disabled = !agree.checked; });
      const blobs = {};

      const preview = (input, holder, kind, side, bytes) => input.addEventListener("change", async () => {
        holder.replaceChildren(); blobs[kind] = null;
        if (!input.files[0]) return;
        try {
          const blob = await toJpeg(input.files[0], side, bytes);
          blobs[kind] = blob;
          holder.append(h("img", { src: URL.createObjectURL(blob), alt: "Preview of the picture that will be sent" }), h("span", { class: "hint" }, `${Math.round(blob.size / 1024)} KB. Check that it is clear and readable.`));
        } catch (e) { status.replaceChildren(h("p", { class: "note bad" }, e.message)); }
      });
      preview(idFile, idPrev, "id", 1600, 480_000);
      preview(selfieFile, selfiePrev, "selfie", 720, 190_000);

      const f = h("form", { class: "claim", novalidate: true },
        h("h2", {}, "Claim your certificate"),
        rejectedReason ? h("p", { class: "note bad" }, `${REJECTED} Reason: ${rejectedReason}. You can fix it and send again.`) : null,
        h("p", { class: "muted" }, `You passed. To get a certificate we check who you are. This is for people aged ${minAge} or over.`),
        field("Full name, exactly as on your ID", name, "This is printed on your public certificate."),
        field("Date of birth", dob),
        field("Country", country),
        field("Email", email, "Kept private."),
        field("Photo of your ID (passport, national ID card or driving licence)", idFile, "Show the whole document. Every word must be readable."),
        idPrev,
        field("A photo of your face", selfieFile, "Face the camera in good light. No hat or sunglasses."),
        selfiePrev,
        h("label", { class: "check" }, agree, h("span", {}, `I agree that my details and photos are sealed in my browser, stored so that only the Concode owner can open them, checked, and deleted ${cfg.retentionDays} days after review. My name will show publicly on my certificate.`)),
        status, go);

      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const bad = (m) => status.replaceChildren(h("p", { class: "note bad" }, m));
        if (name.value.trim().length < 2) return bad("Please type your full name.");
        if (ageOn(dob.value) < minAge) return bad(`Certificates are for people aged ${minAge} or over.`);
        if (!country.value.trim()) return bad("Please type your country.");
        if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) return bad("Please type a real email address.");
        if (!blobs.id || !blobs.selfie) return bad("Please add both pictures.");
        go.disabled = true; status.replaceChildren(h("p", { class: "muted" }, "Sealing and sending. Please wait..."));
        try {
          const key = await (await fetch("/api/vault-key")).json();
          const pii = { name: name.value.trim(), dob: dob.value, country: country.value.trim(), email: email.value.trim() };
          const body = {
            pii: await Vault.sealJson(key, pii),
            id: await Vault.seal(key, new Uint8Array(await blobs.id.arrayBuffer())),
            selfie: await Vault.seal(key, new Uint8Array(await blobs.selfie.arrayBuffer())),
          };
          const res = await fetch(`/api/attempts/${attemptId}/claim`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
          if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error === "already_submitted" ? "You already sent your documents." : "The server did not accept that. Try again."); }
          refresh();
        } catch (err) { go.disabled = !agree.checked; bad(err.message || "Something went wrong. Try again."); }
      });
      set(f);
    }
    refresh();
  }

  g.Claim = { mount, remembered, ageOn };
})(globalThis);
