/** A small Python syntax colourer. Returns one HTML string per line of code. */
const KEYWORDS = new Set(
  "and as assert async await break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False".split(" "),
);
const BUILTINS = new Set(
  "print input len range int float str bool list dict set tuple type sum min max abs round sorted reversed enumerate zip map filter open isinstance format any all pow divmod chr ord hex bin id iter next repr super vars dir getattr setattr hasattr".split(" "),
);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOKEN = /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g;

/** A stretch of the code (characters s up to e) that gets an extra look, e.g. a search hit or a matching bracket. */
export interface Mark {
  s: number;
  e: number;
  cls: string;
}

const OPEN = "([{";
const CLOSE = ")]}";

/**
 * Brackets next to the caret: the pair is lit up when it matches, and shown in red when it has no partner.
 * Brackets inside strings and comments are ignored.
 */
export function bracketMarks(code: string, caret: number): Mark[] {
  const stack: { c: string; i: number }[] = [];
  const partner = new Map<number, number>();
  const lonely = new Set<number>();
  for (const m of code.matchAll(TOKEN)) {
    const ch = m[5];
    if (!ch || !(OPEN.includes(ch) || CLOSE.includes(ch))) continue;
    const i = m.index ?? 0;
    if (OPEN.includes(ch)) stack.push({ c: ch, i });
    else {
      const top = stack[stack.length - 1];
      if (top && OPEN.indexOf(top.c) === CLOSE.indexOf(ch)) {
        partner.set(top.i, i);
        partner.set(i, top.i);
        stack.pop();
      } else lonely.add(i);
    }
  }
  stack.forEach((s) => lonely.add(s.i));
  for (const p of [caret - 1, caret]) {
    if (partner.has(p)) return [p, partner.get(p)!].map((x) => ({ s: x, e: x + 1, cls: "tk-bm" }));
    if (lonely.has(p)) return [{ s: p, e: p + 1, cls: "tk-bm bad" }];
  }
  return [];
}

export function highlightLines(code: string, errorLine: number | null, marks: Mark[] = []): string[] {
  const lines: string[] = [""];
  const raw = (cls: string, text: string) => {
    const parts = text.split("\n");
    parts.forEach((part, i) => {
      if (i > 0) lines.push("");
      if (part) lines[lines.length - 1] += cls ? `<span class="${cls}">${esc(part)}</span>` : esc(part);
    });
  };
  /** Writes a token, cutting it where a mark starts or ends so the mark can have its own colour. */
  const push = (cls: string, text: string, abs: number) => {
    if (!marks.length) return raw(cls, text);
    let i = 0;
    while (i < text.length) {
      const pos = abs + i;
      const mk = marks.find((m) => pos >= m.s && pos < m.e);
      let end = text.length;
      for (const m of marks) if (m.s > pos && m.s - abs < end) end = m.s - abs;
      if (mk) end = Math.min(end, mk.e - abs);
      raw(mk ? `${cls} ${mk.cls}`.trim() : cls, text.slice(i, end));
      i = end;
    }
  };

  let prev = ""; // the last keyword seen, so the name after def/class gets a colour
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (m[1]) push("tk-com", m[1], at);
    else if (m[2]) push("tk-str", m[2], at);
    else if (m[3]) push("tk-num", m[3], at);
    else if (m[4]) {
      const w = m[4];
      const next = code[at + w.length];
      if (KEYWORDS.has(w)) {
        push("tk-kw", w, at);
        prev = w;
        continue;
      }
      if (prev === "def" || prev === "class") push("tk-def", w, at);
      else if (next === "(" || BUILTINS.has(w)) push(BUILTINS.has(w) ? "tk-fn" : "tk-call", w, at);
      else push("", w, at);
    } else push("", m[5], at);
    if (!(m[5] && !/\S/.test(m[5]))) prev = ""; // spaces keep it; anything else clears it
  }

  return lines.map((html, i) => `<span class="cl${errorLine === i + 1 ? " err" : ""}">${html || " "}</span>`);
}
