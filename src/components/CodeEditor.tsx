import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { bracketMarks, highlightLines, type Mark } from "../engine/highlight";
import { suggest, type Suggestion } from "../engine/suggest";
import { useSettings } from "../engine/settings";

interface Props {
  value: string;
  onChange: (v: string) => void;
  errorLine: number | null;
  onRun: () => void;
  suggestions: boolean; // off unless turned on in Settings
  /** Where to put the key row and suggestions (the bottom of the screen). Without it they sit under the code box. */
  dock?: HTMLElement | null;
}

/** Keys a phone keyboard makes awkward. `back` moves the caret left after inserting (to sit between a pair). */
const KEYS: { label: string; text: string; back?: number; wide?: boolean }[] = [
  { label: "Tab", text: "    ", wide: true },
  { label: "()", text: "()", back: 1 },
  { label: "[]", text: "[]", back: 1 },
  { label: "{}", text: "{}", back: 1 },
  { label: '""', text: '""', back: 1 },
  { label: "''", text: "''", back: 1 },
  { label: ":", text: ":" },
  { label: "=", text: "=" },
  { label: "#", text: "#" },
  { label: "_", text: "_" },
  { label: ".", text: "." },
  { label: ",", text: "," },
  { label: "+", text: "+" },
  { label: "-", text: "-" },
  { label: "*", text: "*" },
  { label: "/", text: "/" },
  { label: "<", text: "<" },
  { label: ">", text: ">" },
  { label: ")", text: ")" },
  { label: "]", text: "]" },
  { label: "}", text: "}" },
];

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
const CLOSERS = new Set([")", "]", "}", '"', "'"]);
const WORD = /\w/;

/** A code box with line numbers, colours, auto-indent and a row of keys for symbols. */
export default function CodeEditor({ value, onChange, errorLine, onRun, suggestions, dock }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const pro = useSettings().proTools;
  const [caret, setCaret] = useState(-1); // -1 while text is selected or the box is not focused
  const lines = value.split("\n");
  const scroller = useRef<HTMLDivElement>(null);
  const findEl = useRef<HTMLInputElement>(null);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const [repl, setRepl] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [cur, setCur] = useState(0);

  /** Every place the search text appears (stops at 2000 so a one-letter search stays quick). */
  const hits = useMemo(() => {
    if (!pro || !finding || !query) return [] as number[];
    const hay = matchCase ? value : value.toLowerCase();
    const q = matchCase ? query : query.toLowerCase();
    const out: number[] = [];
    for (let i = hay.indexOf(q); i >= 0 && out.length < 2000; i = hay.indexOf(q, i + q.length)) out.push(i);
    return out;
  }, [pro, finding, query, matchCase, value]);
  const at = hits.length ? Math.min(cur, hits.length - 1) : 0;

  const marks = useMemo<Mark[]>(() => {
    const m: Mark[] = pro && caret >= 0 ? bracketMarks(value, caret) : [];
    hits.forEach((s, i) => m.push({ s, e: s + query.length, cls: i === at ? "tk-find cur" : "tk-find" }));
    return m;
  }, [pro, value, caret, hits, at, query]);
  const html = useMemo(() => highlightLines(value, errorLine, marks), [value, errorLine, marks]);
  const { codeWrap: wrap } = useSettings();
  const sug = useMemo(() => (suggestions && caret >= 0 ? suggest(value, caret) : { word: "", items: [] }), [suggestions, value, caret]);
  const width = Math.max(24, ...lines.map((l) => l.length)) + 3;
  const gutter = `calc(${String(lines.length).length}ch + 26px)`;

  const insert = (text: string, back = 0) => {
    const el = ta.current;
    if (!el) return;
    el.focus();
    // execCommand keeps the browser's undo history; setRangeText is the fallback.
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      onChange(el.value);
    }
    if (back) {
      const p = el.selectionStart - back;
      el.setSelectionRange(p, p);
    }
  };

  /** Replaces text between a and b, keeping the browser's undo history when it can. */
  const replaceRange = (a: number, b: number, text: string) => {
    const el = ta.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(a, b);
    insert(text);
  };

  /** The lines touched by the selection, as [start of first line, end of last line]. */
  const lineBlock = (el: HTMLTextAreaElement): [number, number] => {
    const a = el.value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    let b = el.value.indexOf("\n", el.selectionEnd > el.selectionStart && el.value[el.selectionEnd - 1] === "\n" ? el.selectionEnd - 1 : el.selectionEnd);
    if (b < 0) b = el.value.length;
    return [a, b];
  };

  const reshape = (fn: (line: string) => string) => {
    const el = ta.current;
    if (!el) return;
    const [a, b] = lineBlock(el);
    const next = el.value.slice(a, b).split("\n").map(fn).join("\n");
    replaceRange(a, b, next);
    el.setSelectionRange(a, a + next.length);
    track();
  };

  /** Comments the chosen lines, or removes the # when they are all commented already. */
  const toggleComment = () => {
    const el = ta.current;
    if (!el) return;
    const [a, b] = lineBlock(el);
    const rows = el.value.slice(a, b).split("\n").filter((l) => l.trim());
    const allOn = rows.length > 0 && rows.every((l) => /^\s*#/.test(l));
    reshape((l) => (!l.trim() ? l : allOn ? l.replace(/^(\s*)# ?/, "$1") : l.replace(/^(\s*)/, "$1# ")));
  };
  /** Remember where the caret is, so suggestions follow it. A selection hides them. */
  const track = () => {
    const el = ta.current;
    setCaret(el && el.selectionStart === el.selectionEnd && document.activeElement === el ? el.selectionStart : -1);
  };

  const undo = (redo = false) => {
    ta.current?.focus();
    document.execCommand(redo ? "redo" : "undo");
  };

  const reveal = (pos: number) => {
    const box = scroller.current;
    const row = box?.querySelectorAll<HTMLElement>(".code-row")[value.slice(0, pos).split("\n").length - 1];
    if (!box || !row) return;
    const r = row.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.top < b.top + 8 || r.bottom > b.bottom - 8) box.scrollTop += r.top - b.top - b.height / 3;
  };

  const goTo = (i: number) => {
    if (!hits.length) return;
    const n = (i + hits.length) % hits.length;
    setCur(n);
    ta.current?.setSelectionRange(hits[n], hits[n] + query.length);
    reveal(hits[n]);
  };

  const openFind = () => {
    const el = ta.current;
    if (el && el.selectionStart !== el.selectionEnd && !el.value.slice(el.selectionStart, el.selectionEnd).includes("\n")) setQuery(el.value.slice(el.selectionStart, el.selectionEnd));
    setFinding(true);
    setTimeout(() => findEl.current?.select(), 0);
  };

  const closeFind = () => {
    setFinding(false);
    ta.current?.focus();
  };

  const replaceOne = () => {
    if (!hits.length) return;
    onChange(value.slice(0, hits[at]) + repl + value.slice(hits[at] + query.length));
    setCur(at);
  };

  const replaceAll = () => {
    if (!hits.length) return;
    const re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), matchCase ? "g" : "gi");
    onChange(value.replace(re, () => repl));
  };

  /** Phone keyboards do not send reliable key presses, so typing is watched here: closing brackets, skipping over them, and Backspace on an empty pair. */
  useEffect(() => {
    const el = ta.current;
    if (!el || !pro) return;
    const onBefore = (ev: Event) => {
      const e = ev as InputEvent;
      if (e.isComposing) return;
      const { selectionStart: s, selectionEnd: en, value: v } = el;
      if (e.inputType === "insertText" && e.data && e.data.length === 1) {
        const ch = e.data;
        if (CLOSERS.has(ch) && s === en && v[s] === ch) {
          e.preventDefault(); // typing the closing one that is already there just steps over it
          el.setSelectionRange(s + 1, s + 1);
          return track();
        }
        const close = PAIRS[ch];
        if (!close) return;
        if (s !== en) {
          e.preventDefault(); // wrap the selected text
          const inner = v.slice(s, en);
          insert(ch + inner + close);
          el.setSelectionRange(s + 1, s + 1 + inner.length);
          return track();
        }
        if ((ch === '"' || ch === "'") && (WORD.test(v[s - 1] ?? "") || v[s - 1] === ch || WORD.test(v[s] ?? ""))) return; // an apostrophe in don't, or the 2nd of """
        if (!(ch === '"' || ch === "'") && v[s] && WORD.test(v[s])) return; // not in front of a word
        e.preventDefault();
        insert(ch + close, 1);
        return track();
      }
      if (e.inputType === "deleteContentBackward" && s === en && s > 0 && PAIRS[v[s - 1]] === v[s]) {
        e.preventDefault(); // Backspace in the middle of an empty () removes both
        replaceRange(s - 1, s + 1, "");
        track();
      }
    };
    el.addEventListener("beforeinput", onBefore);
    return () => el.removeEventListener("beforeinput", onBefore);
  });

  const apply = (s: Suggestion) => {
    const el = ta.current;
    if (!el) return;
    el.focus();
    const end = el.selectionStart;
    const start = s.replace ? end - sug.word.length : end;
    const lineStart = el.value.lastIndexOf("\n", start - 1) + 1;
    const indent = el.value.slice(lineStart, start).match(/^\s*/)![0];
    let text = s.insert.replace(/\n/g, "\n" + indent);
    // [[ ]] marks a placeholder: leave it selected so typing replaces it.
    const a = text.indexOf("[["), b = text.indexOf("]]");
    const pick = a >= 0 && b > a ? [a, b - 2] : null;
    if (pick) text = text.slice(0, a) + text.slice(a + 2, b) + text.slice(b + 2);
    el.setSelectionRange(start, end);
    insert(text, 0);
    if (pick) el.setSelectionRange(start + pick[0], start + pick[1]);
    else if (s.back) el.setSelectionRange(el.selectionStart - s.back, el.selectionStart - s.back);
    track();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      return onRun();
    }
    const mod = e.ctrlKey || e.metaKey;
    if (pro && mod && e.key.toLowerCase() === "f") {
      e.preventDefault();
      return openFind();
    }
    if (pro && mod && e.key.toLowerCase() === "h") {
      e.preventDefault();
      return openFind();
    }
    if (pro && mod && e.key === "/") {
      e.preventDefault();
      return toggleComment();
    }
    if (e.key === "Escape" && finding) return closeFind();
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const multi = el.value.slice(el.selectionStart, el.selectionEnd).includes("\n");
      if (e.shiftKey || multi) {
        // Move the chosen lines in or out by one step of four spaces.
        return reshape((l) => (e.shiftKey ? l.replace(/^( {1,4}|\t)/, "") : l ? "    " + l : l));
      }
      if (suggestions && sug.word && sug.items.length) return apply(sug.items[0]); // Tab takes the first suggestion
      return insert("    ");
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      const el = e.currentTarget;
      const before = el.value.slice(0, el.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      const indent = line.match(/^ */)![0];
      const deeper = /:\s*$/.test(line.split("#")[0]) ? "    " : "";
      e.preventDefault();
      const last = before[before.length - 1];
      const nextCh = el.value[el.selectionEnd];
      if (pro && last && PAIRS[last] && PAIRS[last] === nextCh && last !== '"' && last !== "'") {
        // Enter between ( ) or { } opens a block and keeps the closing one on its own line.
        insert("\n" + indent + "    " + "\n" + indent);
        const p = el.selectionStart - indent.length - 1;
        el.setSelectionRange(p, p);
        return;
      }
      insert("\n" + indent + deeper);
    }
  };

  const tools = (
    <>
      {suggestions && (
          <div className="suggest" role="toolbar" aria-label="Suggestions">
            {sug.items.length === 0 && <span className="suggest-empty">Suggestions show up as you type</span>}
            {sug.items.map((it) => (
              <button key={`${it.kind}-${it.label}`} type="button" className={`sug sug-${it.kind}`} onPointerDown={(e) => e.preventDefault()} onClick={() => apply(it)}>
                {it.label}
              </button>
            ))}
          </div>
        )}
        <div className="keys" role="toolbar" aria-label="Code keys">
          <button type="button" className="key act" aria-label="Undo" onPointerDown={(e) => e.preventDefault()} onClick={() => undo()}>Undo</button>
          <button type="button" className="key act" aria-label="Redo" onPointerDown={(e) => e.preventDefault()} onClick={() => undo(true)}>Redo</button>
          {pro && (
            <>
          <button type="button" className={`key act${finding ? " on" : ""}`} aria-label="Find and replace" onPointerDown={(e) => e.preventDefault()} onClick={() => (finding ? closeFind() : openFind())}>Find</button>
          <button type="button" className="key act" aria-label="Comment or uncomment the line" onPointerDown={(e) => e.preventDefault()} onClick={toggleComment}>#</button>
            </>
          )}
          {KEYS.map((k) => (
            <button
              key={k.label}
              type="button"
              className={k.wide ? "key wide" : "key"}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => insert(k.text, k.back)}
            >
              {k.label}
            </button>
          ))}
        </div>
    </>
  );

  return (
    <div className="editor">
      {pro && finding && (
        <div className="find-bar" role="search">
          <div className="find-row">
            <input
              ref={findEl}
              className="find-in"
              value={query}
              placeholder="Find"
              aria-label="Find"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(e) => {
                setQuery(e.target.value);
                setCur(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.preventDefault(), goTo(e.shiftKey ? at - 1 : at + 1));
                else if (e.key === "Escape") closeFind();
              }}
            />
            <span className="find-count">{query ? (hits.length ? `${at + 1}/${hits.length}` : "0") : ""}</span>
            <button type="button" className="find-btn" aria-label="Previous match" onClick={() => goTo(at - 1)}>▲</button>
            <button type="button" className="find-btn" aria-label="Next match" onClick={() => goTo(at + 1)}>▼</button>
            <button type="button" className={`find-btn${matchCase ? " on" : ""}`} aria-label="Match case" aria-pressed={matchCase} onClick={() => setMatchCase((v) => !v)}>Aa</button>
            <button type="button" className="find-btn" aria-label="Close find" onClick={closeFind}>✕</button>
          </div>
          <div className="find-row">
            <input
              className="find-in"
              value={repl}
              placeholder="Replace with"
              aria-label="Replace with"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(e) => setRepl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.preventDefault(), replaceOne());
                else if (e.key === "Escape") closeFind();
              }}
            />
            <button type="button" className="find-btn wide" disabled={!hits.length} onClick={replaceOne}>Replace</button>
            <button type="button" className="find-btn wide" disabled={!hits.length} onClick={replaceAll}>All</button>
          </div>
        </div>
      )}
      <div className="code-scroll" ref={scroller}>
          {/* Each number shares a row with its line, so they stay level at any text size, wrapped or not. */}
          <div className={`code-area${wrap ? " wrap" : ""}`} style={{ ["--gutter" as string]: gutter, minWidth: wrap ? undefined : `calc(${width}ch + ${gutter} + 32px)` }}>
            <div className="code-hl" aria-hidden="true">
              {html.map((line, i) => (
                <div className="code-row" key={i}>
                  <span className={`ln${errorLine === i + 1 ? " err" : ""}`}>{i + 1}</span>
                  <div className="lt" dangerouslySetInnerHTML={{ __html: line }} />
                </div>
              ))}
            </div>
            <textarea
              ref={ta}
              className="code-input"
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                setCaret(e.target.selectionStart === e.target.selectionEnd ? e.target.selectionStart : -1);
              }}
              onKeyDown={onKeyDown}
              onScroll={(e) => { e.currentTarget.scrollTop = 0; e.currentTarget.scrollLeft = 0; }}
              onKeyUp={track}
              onSelect={track}
              onClick={track}
              onFocus={track}
              onBlur={() => setCaret(-1)}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              wrap={wrap ? "soft" : "off"}
              aria-label="Python code"
            />
          </div>
      </div>
      {dock ? createPortal(tools, dock) : tools}
    </div>
  );
}
