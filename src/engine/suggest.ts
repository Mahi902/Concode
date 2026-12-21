/**
 * Code suggestions for the Playground. Pure functions: give it the code and the caret position,
 * get back a few things worth offering. No network, no AI, so it works offline and instantly.
 */
export type Kind = "snippet" | "keyword" | "builtin" | "name" | "method" | "module";

export interface Suggestion {
  label: string; // what the chip shows
  insert: string; // what gets typed. [[ ]] marks text to leave selected so you can type over it.
  kind: Kind;
  replace: boolean; // true: replaces the word being typed. false: just adds after the caret.
  back?: number; // move the caret this many characters left after inserting
}
export interface Result {
  word: string; // the partly typed word (empty right after a dot)
  items: Suggestion[];
}

const MAX = 8;

/** Keywords that are normally followed by something, so a space is added. */
const SPACED = new Set("for while if elif in not and or return import from as del lambda with raise assert global nonlocal yield is".split(" "));
const KEYWORDS = "and as assert break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False".split(" ");
const BUILTINS = "print input len range int float str bool list dict set tuple type sum min max abs round sorted reversed enumerate zip map filter open isinstance format any all pow divmod chr ord hex bin id iter next repr super vars dir getattr setattr hasattr".split(" ");
const NO_ARGS = new Set<string>(); // builtins that are called with nothing in the brackets: none here

/** Starter code for the keywords beginners reach for most. They are working examples to edit. */
const SNIPPETS: { key: string; label: string; text: string }[] = [
  { key: "for", label: "for loop", text: "for i in range([[5]]):\n    print(i)" },
  { key: "while", label: "while loop", text: "i = 0\nwhile i < [[5]]:\n    print(i)\n    i += 1" },
  { key: "if", label: "if", text: 'if [[x > 0]]:\n    print("yes")' },
  { key: "elif", label: "elif", text: 'elif [[x == 0]]:\n    print("zero")' },
  { key: "else", label: "else", text: 'else:\n    [[print("otherwise")]]' },
  { key: "def", label: "function", text: 'def [[greet]](name):\n    return "Hi " + name' },
  { key: "class", label: "class", text: "class [[Dog]]:\n    def __init__(self, name):\n        self.name = name" },
  { key: "with", label: "with open", text: 'with open("[[notes.txt]]", "w") as f:\n    f.write("hello")' },
  { key: "if", label: "if __name__", text: 'if __name__ == "__main__":\n    [[main()]]' },
  { key: "import", label: "import", text: "import [[math]]" },
  { key: "try", label: "try / except", text: 'try:\n    [[number = int(input())]]\nexcept ValueError:\n    print("That was not a number")' },
];

/** Methods, with `args: true` when you usually put something inside the brackets. */
type M = [name: string, args: boolean, plain?: boolean];
/** Module names that are values, not functions, so they get no brackets. */
const CONSTS = new Set("pi e inf argv path version ascii_letters ascii_lowercase ascii_uppercase digits punctuation".split(" "));
const STR: M[] = [["upper", false], ["lower", false], ["title", false], ["capitalize", false], ["strip", false], ["split", true], ["replace", true], ["join", true], ["startswith", true], ["endswith", true], ["find", true], ["count", true], ["isdigit", false], ["isalpha", false], ["format", true]];
const LIST: M[] = [["append", true], ["extend", true], ["insert", true], ["remove", true], ["pop", false], ["sort", false], ["reverse", false], ["index", true], ["count", true], ["clear", false], ["copy", false]];
const DICT: M[] = [["keys", false], ["values", false], ["items", false], ["get", true], ["pop", true], ["update", true], ["setdefault", true], ["clear", false], ["copy", false]];
const SET: M[] = [["add", true], ["remove", true], ["discard", true], ["union", true], ["intersection", true], ["difference", true], ["issubset", true], ["pop", false], ["clear", false], ["copy", false]];
const FILE: M[] = [["read", false], ["readline", false], ["readlines", false], ["write", true], ["close", false], ["seek", true]];
const UNKNOWN: M[] = dedupe([...STR, ...LIST, ...DICT]);

const MODULES: Record<string, M[]> = {
  math: [["sqrt", true], ["floor", true], ["ceil", true], ["pow", true], ["sin", true], ["cos", true], ["tan", true], ["log", true], ["log10", true], ["factorial", true], ["gcd", true], ["radians", true], ["degrees", true], ["hypot", true], ["fabs", true], ["pi", false], ["e", false], ["inf", false]],
  random: [["randint", true], ["choice", true], ["random", false], ["shuffle", true], ["randrange", true], ["sample", true], ["uniform", true]],
  time: [["sleep", true], ["time", false]],
  datetime: [["datetime", false], ["date", false], ["timedelta", true]],
  json: [["dumps", true], ["loads", true], ["dump", true], ["load", true]],
  os: [["listdir", true], ["getcwd", false], ["makedirs", true], ["mkdir", true], ["remove", true], ["rename", true], ["path", false]],
  sys: [["argv", false], ["exit", true], ["version", false], ["path", false]],
  re: [["search", true], ["match", true], ["findall", true], ["sub", true], ["split", true], ["compile", true]],
  statistics: [["mean", true], ["median", true], ["mode", true], ["stdev", true]],
  collections: [["Counter", true], ["defaultdict", true], ["deque", true], ["OrderedDict", true]],
  itertools: [["permutations", true], ["combinations", true], ["product", true], ["chain", true], ["cycle", true], ["count", true]],
  string: [["ascii_letters", false], ["ascii_lowercase", false], ["ascii_uppercase", false], ["digits", false], ["punctuation", false]],
};
const MODULE_NAMES = ["math", "random", "time", "datetime", "json", "string", "statistics", "collections", "itertools", "os", "sys", "re"];

function dedupe(list: M[]): M[] {
  const seen = new Set<string>();
  return list.filter(([n]) => !seen.has(n) && seen.add(n));
}

/** Is the caret in normal code, inside a string, or inside a comment? */
function contextAt(before: string): "code" | "string" | "comment" {
  let i = 0;
  let state: "code" | "string" | "comment" = "code";
  let quote = "";
  while (i < before.length) {
    const c = before[i];
    if (state === "comment") {
      if (c === "\n") state = "code";
    } else if (state === "string") {
      if (c === "\\") i++;
      else if (quote.length === 3 ? before.startsWith(quote, i) : c === quote) {
        i += quote.length - 1;
        state = "code";
      } else if (quote.length === 1 && c === "\n") state = "code"; // an unclosed one-line string ends at the line end
    } else if (c === "#") state = "comment";
    else if (c === '"' || c === "'") {
      quote = before.startsWith(c.repeat(3), i) ? c.repeat(3) : c;
      i += quote.length - 1;
      state = "string";
    }
    i++;
  }
  return state;
}

/** Names the person has made: functions, classes, variables, loop variables, parameters, imports. */
function userNames(code: string): { vars: string[]; funcs: string[] } {
  const vars = new Set<string>();
  const funcs = new Set<string>();
  for (const m of code.matchAll(/^[ \t]*(?:def|class)\s+([A-Za-z_]\w*)\s*(\([^)]*\))?/gm)) {
    funcs.add(m[1]);
    for (const p of (m[2] ?? "").slice(1, -1).split(",")) {
      const n = p.split("=")[0].replace(/[*:].*$/, "").trim();
      if (/^[A-Za-z_]\w*$/.test(n) && n !== "self") vars.add(n);
    }
  }
  for (const m of code.matchAll(/^[ \t]*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(?:[-+*/%]?=)(?!=)/gm)) m[1].split(",").forEach((n) => vars.add(n.trim()));
  for (const m of code.matchAll(/\bfor\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+in\b/g)) m[1].split(",").forEach((n) => vars.add(n.trim()));
  for (const m of code.matchAll(/\bimport\s+([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?/g)) vars.add(m[2] ?? m[1]);
  for (const m of code.matchAll(/\bas\s+([A-Za-z_]\w*)/g)) vars.add(m[1]);
  KEYWORDS.forEach((k) => vars.delete(k));
  return { vars: [...vars], funcs: [...funcs] };
}

/** What you can reach with self.: everything assigned to self in the code, and the methods you wrote. */
function selfMembers(code: string): M[] {
  const out = new Map<string, boolean>();
  const methods = new Map<string, boolean>();
  for (const m of code.matchAll(/^[ \t]+def\s+([A-Za-z_]\w*)\s*\(\s*self\s*(,)?/gm)) if (!m[1].startsWith("__")) methods.set(m[1], !!m[2]);
  for (const m of code.matchAll(/\bself\.([A-Za-z_]\w*)\s*(?:[-+*/%]?=)(?!=)/g)) if (!methods.has(m[1])) out.set(m[1], false);
  return [...[...out].map(([n]) => [n, false, true] as M), ...[...methods].map(([n, args]) => [n, args, false] as M)];
}

/** Best guess at which methods fit the thing before the dot. */
function methodsFor(code: string, before: string): M[] {
  const left = before.slice(0, before.length - 1).replace(/\s+$/, ""); // text before the dot
  if (/["']$/.test(left)) return STR;
  if (/\]$/.test(left)) return LIST;
  if (/\}$/.test(left)) return DICT;
  const id = left.match(/([A-Za-z_]\w*)$/)?.[1];
  if (!id) return UNKNOWN;
  if (MODULES[id]) return MODULES[id];
  if (id === "self") return selfMembers(code);

  const asFile = new RegExp(`\\bopen\\([^\\n]*\\)\\s+as\\s+${id}\\b`).test(before);
  if (asFile) return FILE;
  let rhs = "";
  for (const m of before.matchAll(new RegExp(`(?:^|\\n)[ \\t]*${id}\\s*=(?!=)\\s*([^\\n]*)`, "g"))) rhs = m[1].trim();
  if (/^[fFrRbB]?["']/.test(rhs) || /^(input|str)\(/.test(rhs) || /\.(upper|lower|strip|title|join|replace|format)\(/.test(rhs)) return STR;
  if (/^\[/.test(rhs) || /^(list|sorted)\(/.test(rhs) || /\.split\(/.test(rhs)) return LIST;
  if (/^\{.*:/.test(rhs) || /^dict\(/.test(rhs) || /^defaultdict\(/.test(rhs)) return DICT;
  if (/^set\(/.test(rhs) || /^\{[^:]*\}$/.test(rhs)) return SET;
  if (/^open\(/.test(rhs)) return FILE;
  if (/^-?\d/.test(rhs) || /^(int|float|len|round)\(/.test(rhs)) return []; // numbers have no helpful methods
  return UNKNOWN;
}

const starts = (a: string, b: string) => a.toLowerCase().startsWith(b.toLowerCase());

export function suggest(code: string, caret: number): Result {
  const before = code.slice(0, caret);
  const after = code.slice(caret);
  const none: Result = { word: "", items: [] };
  if (contextAt(before) !== "code") return none;

  const word = before.match(/[A-Za-z_]\w*$/)?.[0] ?? "";
  const start = caret - word.length;
  const prev = before[start - 1];
  const nextChar = after[0] ?? "";
  const lineStart = before.lastIndexOf("\n") + 1;
  const linePrefix = before.slice(lineStart, start);
  const items: Suggestion[] = [];
  const add = (s: Suggestion) => items.length < MAX && !items.some((x) => x.label === s.label && x.kind === s.kind) && items.push(s);

  // After a dot: methods and module functions.
  if (prev === ".") {
    const dotBefore = before.slice(0, start);
    for (const [n, args, plain] of methodsFor(code, dotBefore)) {
      if (!starts(n, word) || n === word) continue;
      const call = nextChar === "("; // already has its brackets
      const isConst = plain || CONSTS.has(n);
      add({ label: isConst ? n : `${n}()`, insert: isConst || call ? n : `${n}()`, kind: "method", replace: true, back: isConst || call ? 0 : args ? 1 : 0 });
    }
    return { word, items };
  }

  // After "import " or "from ": module names.
  if (/^\s*(?:import|from)\s+$/.test(linePrefix)) {
    for (const n of MODULE_NAMES) if (starts(n, word) && n !== word) add({ label: n, insert: n, kind: "module", replace: true });
    return { word, items };
  }

  if (!word) return none;

  // Starter code, only for a word at the very start of a line.
  if (/^\s*$/.test(linePrefix)) {
    for (const s of SNIPPETS) if (starts(s.key, word)) add({ label: s.label, insert: s.text, kind: "snippet", replace: true });
  }

  const { vars, funcs } = userNames(code.slice(0, start) + code.slice(caret));
  const known = new Set([...vars, ...funcs]);

  // Names the person already made.
  for (const n of funcs) if (starts(n, word)) pushName(n, true);
  for (const n of vars) if (starts(n, word) && !funcs.includes(n)) pushName(n, false);

  function pushName(n: string, fn: boolean) {
    if (n === word) {
      if (fn && nextChar !== "(") add({ label: `${n}()`, insert: "()", kind: "name", replace: false, back: 1 });
      return;
    }
    add({ label: fn ? `${n}()` : n, insert: fn && nextChar !== "(" ? `${n}()` : n, kind: "name", replace: true, back: fn && nextChar !== "(" ? 1 : 0 });
  }

  for (const k of KEYWORDS) {
    if (!starts(k, word) || k === word || known.has(k)) continue;
    if (SNIPPETS.some((s) => s.key === k) && /^\s*$/.test(linePrefix)) continue; // the snippet chip covers it
    add({ label: k, insert: SPACED.has(k) ? `${k} ` : k, kind: "keyword", replace: true });
  }
  for (const b of BUILTINS) {
    if (!starts(b, word) || known.has(b)) continue;
    if (b === word) {
      if (nextChar !== "(") add({ label: `${b}()`, insert: "()", kind: "builtin", replace: false, back: NO_ARGS.has(b) ? 0 : 1 });
      continue;
    }
    add({ label: `${b}()`, insert: nextChar === "(" ? b : `${b}()`, kind: "builtin", replace: true, back: nextChar === "(" ? 0 : 1 });
  }
  return { word, items };
}
