import { useSyncExternalStore } from "react";

export interface Settings {
  motion: boolean; // animations and confetti
}
const KEY = "concode:settings:v1";
const defaults: Settings = { motion: true };

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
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

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  state = { ...state, [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* lasts for this session only */
  }
  apply(state);
  listeners.forEach((l) => l());
}

export const getSettings = () => state;

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}
