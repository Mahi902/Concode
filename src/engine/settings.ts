import { useSyncExternalStore } from "react";

export interface Reminders {
  enabled: boolean;
  hour: number; // 0..23
  minute: number; // 0..59
  days: number[]; // 0 = Sunday ... 6 = Saturday
  streakSaver: boolean; // an extra evening nudge when your streak is about to end
}

export interface Settings {
  motion: boolean; // animations and confetti
  introDone: boolean; // false until the welcome tour has been seen
  name: string;
  dailyGoal: number; // XP per day
  autocomplete: boolean; // code suggestions in the Playground, locked until turned on
  proTools: boolean; // bracket help, find and replace, comment shortcut: locked until turned on
  codeWrap: boolean; // wrap long lines in the Playground instead of scrolling sideways
  reminders: Reminders;
}

const KEY = "concode:settings:v1";
const defaults: Settings = {
  motion: true,
  introDone: false,
  name: "",
  dailyGoal: 60,
  autocomplete: false,
  proTools: false,
  codeWrap: false,
  reminders: { enabled: false, hour: 18, minute: 0, days: [0, 1, 2, 3, 4, 5, 6], streakSaver: true },
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    return { ...defaults, ...saved, reminders: { ...defaults.reminders, ...(saved.reminders ?? {}) } };
  } catch {
    return defaults;
  }
}

let state: Settings = load();
const listeners = new Set<() => void>();

function apply(s: Settings) {
  document.documentElement.dataset.motion = s.motion ? "on" : "off";
}
apply(state);

function commit(next: Settings) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* lasts for this session only */
  }
  apply(state);
  listeners.forEach((l) => l());
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  commit({ ...state, [key]: value });
}

export function updateReminders(patch: Partial<Reminders>) {
  commit({ ...state, reminders: { ...state.reminders, ...patch } });
}

export const getSettings = () => state;
export const subscribeSettings = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useSettings(): Settings {
  return useSyncExternalStore(subscribeSettings, getSettings);
}
