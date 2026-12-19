/** A small Python syntax colourer. Returns one HTML string per line of code. */
const KEYWORDS = new Set(
  "and as assert async await break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False".split(" "),
);
const BUILTINS = new Set(
  "print input len range int float str bool list dict set tuple type sum min max abs round sorted reversed enumerate zip map filter open isinstance format".split(" "),
);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOKEN = /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g;

export function highlightLines(code: string, errorLine: number | null): string[] {
  const lines: string[] = [""];
  const push = (cls: string, text: string) => {
    const parts = text.split("\n");
    parts.forEach((part, i) => {
      if (i > 0) lines.push("");
      if (part) lines[lines.length - 1] += cls ? `<span class="${cls}">${esc(part)}</span>` : esc(part);
    });
  };

  let prev = ""; // the last keyword seen, so the name after def/class gets a colour
  for (const m of code.matchAll(TOKEN)) {
    if (m[1]) push("tk-com", m[1]);
    else if (m[2]) push("tk-str", m[2]);
    else if (m[3]) push("tk-num", m[3]);
    else if (m[4]) {
      const w = m[4];
      const next = code[(m.index ?? 0) + w.length];
      if (KEYWORDS.has(w)) {
        push("tk-kw", w);
        prev = w;
        continue;
      }
      if (prev === "def" || prev === "class") push("tk-def", w);
      else if (next === "(" || BUILTINS.has(w)) push(BUILTINS.has(w) ? "tk-fn" : "tk-call", w);
      else push("", w);
    } else push("", m[5]);
    if (!(m[5] && !/\S/.test(m[5]))) prev = ""; // spaces keep it; anything else clears it
  }

  return lines.map((html, i) => `<span class="cl${errorLine === i + 1 ? " err" : ""}">${html || " "}</span>`);
}
