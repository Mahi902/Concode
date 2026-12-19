import { useSyncExternalStore } from "react";
import { envAllowance, getProgress } from "./progress";

/** An "environment" is one saved program: its code, and the answers fed to input(). */
export interface Env {
  id: string;
  lang: string; // which playground it belongs to, e.g. "python"
  name: string;
  code: string;
  input: string;
  created: number;
  updated: number;
}

export interface Template {
  id: string;
  lang: string;
  label: string;
  blurb: string;
  code: string;
  input: string;
}

export const TEMPLATES: Template[] = [
  { id: "blank", lang: "python", label: "Blank", blurb: "Start from nothing", code: "# Write your code here\n", input: "" },
  {
    id: "hello", lang: "python", label: "Hello world", blurb: "Print some text",
    code: '# My first program\nname = "friend"\nprint("Hello,", name + "!")\nprint("Welcome to Python.")\n', input: "",
  },
  {
    id: "ask", lang: "python", label: "Ask a question", blurb: "Use input()",
    code: '# Ask questions and answer back\nname = input("What is your name? ")\nprint("Nice to meet you,", name)\nage = int(input("How old are you? "))\nprint("Next year you will be", age + 1)\n',
    input: "",
  },
  {
    id: "loops", lang: "python", label: "Loops and lists", blurb: "Repeat things",
    code: '# Loops and lists\nfruits = ["apple", "banana", "cherry"]\nfor fruit in fruits:\n    print("I like", fruit)\n\nfor i in range(1, 6):\n    print(i, "x 3 =", i * 3)\n', input: "",
  },
  {
    id: "functions", lang: "python", label: "Functions", blurb: "Reusable code",
    code: '# Functions\ndef greet(name):\n    return "Hi " + name + "!"\n\nprint(greet("Ada"))\nprint(greet("Linus"))\n\ndef square(n):\n    return n * n\n\nprint(square(7))\n', input: "",
  },
  {
    id: "calc", lang: "python", label: "Tiny calculator", blurb: "Numbers and maths",
    code: '# Tiny calculator\na = float(input("First number: "))\nb = float(input("Second number: "))\nprint("Sum:", a + b)\nprint("Product:", a * b)\n', input: "",
  },
];

export const templatesFor = (lang: string) => TEMPLATES.filter((t) => t.lang === lang);

const KEY = "concode:playground:v1";

/** How many you may have comes from the store (see envAllowance in progress.ts). */

function load(): Env[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.map((e: Env) => ({ ...e, lang: e.lang ?? "python" })) : [];
  } catch {
    return [];
  }
}

let state: Env[] = load();
const listeners = new Set<() => void>();

function commit(next: Env[]) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* lasts for this session only */
  }
  listeners.forEach((l) => l());
}

/** Makes a new environment and returns its id, or null when you are already at the limit. */
export function createEnv(name: string, templateId: string, lang: string): string | null {
  if (state.length >= envAllowance(getProgress())) return null;
  const t = templatesFor(lang).find((x) => x.id === templateId) ?? templatesFor(lang)[0];
  const now = Date.now();
  const id = `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  commit([{ id, lang, name: name.trim() || "My program", code: t.code, input: t.input, created: now, updated: now }, ...state]);
  return id;
}

export function updateEnv(id: string, patch: Partial<Pick<Env, "name" | "code" | "input">>) {
  commit(state.map((e) => (e.id === id ? { ...e, ...patch, updated: Date.now() } : e)));
}

export function deleteEnv(id: string) {
  commit(state.filter((e) => e.id !== id));
}

const subscribe = (cb: () => void) => (listeners.add(cb), () => listeners.delete(cb));
export const useEnvs = () => useSyncExternalStore(subscribe, () => state);
export const useEnv = (id: string) => useEnvs().find((e) => e.id === id);
