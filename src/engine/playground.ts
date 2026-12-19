import { useSyncExternalStore } from "react";

/** An "environment" is one saved program: its code, and the answers fed to input(). */
export interface Env {
  id: string;
  name: string;
  code: string;
  input: string;
  created: number;
  updated: number;
}

export interface Template {
  id: string;
  label: string;
  blurb: string;
  code: string;
  input: string;
}

export const TEMPLATES: Template[] = [
  { id: "blank", label: "Blank", blurb: "Start from nothing", code: "# Write your code here\n", input: "" },
  {
    id: "hello", label: "Hello world", blurb: "Print some text",
    code: '# My first program\nname = "friend"\nprint("Hello,", name + "!")\nprint("Welcome to Python.")\n', input: "",
  },
  {
    id: "ask", label: "Ask a question", blurb: "Use input()",
    code: '# Ask questions and answer back\nname = input("What is your name? ")\nprint("Nice to meet you,", name)\nage = int(input("How old are you? "))\nprint("Next year you will be", age + 1)\n',
    input: "Sam\n12",
  },
  {
    id: "loops", label: "Loops and lists", blurb: "Repeat things",
    code: '# Loops and lists\nfruits = ["apple", "banana", "cherry"]\nfor fruit in fruits:\n    print("I like", fruit)\n\nfor i in range(1, 6):\n    print(i, "x 3 =", i * 3)\n', input: "",
  },
  {
    id: "functions", label: "Functions", blurb: "Reusable code",
    code: '# Functions\ndef greet(name):\n    return "Hi " + name + "!"\n\nprint(greet("Ada"))\nprint(greet("Linus"))\n\ndef square(n):\n    return n * n\n\nprint(square(7))\n', input: "",
  },
  {
    id: "calc", label: "Tiny calculator", blurb: "Numbers and maths",
    code: '# Tiny calculator\na = float(input("First number: "))\nb = float(input("Second number: "))\nprint("Sum:", a + b)\nprint("Product:", a * b)\n', input: "6\n7",
  },
];

const KEY = "concode:playground:v1";

/** Keeps storage small: once there are more than this, the least recently edited ones are dropped. */
const MAX_ENVS = 100;
function capped(list: Env[]): Env[] {
  if (list.length <= MAX_ENVS) return list;
  const keep = new Set([...list].sort((a, b) => b.updated - a.updated).slice(0, MAX_ENVS).map((e) => e.id));
  return list.filter((e) => keep.has(e.id));
}

function load(): Env[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? capped(list) : [];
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

export function createEnv(name: string, templateId: string): string {
  const t = TEMPLATES.find((x) => x.id === templateId) ?? TEMPLATES[0];
  const now = Date.now();
  const id = `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  commit(capped([{ id, name: name.trim() || "My program", code: t.code, input: t.input, created: now, updated: now }, ...state]));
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
