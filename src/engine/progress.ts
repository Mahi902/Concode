import { useSyncExternalStore } from "react";
import { earnedIds, MASTER_LESSON, type Stats } from "./badges";

export interface LessonRecord {
  bestAccuracy: number; // 0..1
  timesCompleted: number;
}
export interface BadgeRecord {
  at: string; // ISO date it was earned
  seen: boolean; // false until the unlock pop-up has been dismissed
}
export interface Progress {
  xp: number;
  streak: number; // days in a row. Drops to 0 the moment a whole day is missed.
  longestStreak: number;
  lastDay: string | null; // YYYY-MM-DD (local) of the last finished lesson
  completed: Record<string, LessonRecord>; // key: "<course>/<lesson>"
  badges: Record<string, BadgeRecord>;
  today: { day: string; xp: number }; // XP earned on that day, for the daily goal
  broken: { length: number; seen: boolean } | null; // set when a streak just ended
  last: { course: string; lesson: string } | null; // for the Continue card
  // Store. `xp` is everything you ever earned (levels and badges use it, so they never go down).
  // What you can spend is xp - spent.
  spent: number;
  shields: number; // streak protections you own
  lastShieldBuy: string | null; // YYYY-MM-DD of the last streak protection purchase (one per week)
  shielded: { days: number; seen: boolean } | null; // set when protections just saved your streak
  playground: boolean; // Playground unlocked forever
  extraEnvs: number; // environments bought on top of the free ones
}

const KEY = "concode:progress:v1";
const empty: Progress = {
  xp: 0, streak: 0, longestStreak: 0, lastDay: null, completed: {},
  badges: {}, today: { day: "", xp: 0 }, broken: null, last: null,
  spent: 0, shields: 0, lastShieldBuy: null, shielded: null, playground: false, extraEnvs: 0,
};

/** Store prices. */
export const PRICES = { shield: 20, playground: 50, env: 10 } as const;
export const FREE_ENVS = 5; // environments you get when you unlock the Playground
export const MAX_ENVS = 100; // the most environments there can ever be
export const SHIELD_EVERY_DAYS = 7;

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const yesterdayKey = () => dayKey(new Date(Date.now() - 86_400_000));

/** Fills in anything an older save is missing. */
function normalise(raw: Partial<Progress>): Progress {
  const p = { ...empty, ...raw } as Progress;
  p.longestStreak = Math.max(p.longestStreak ?? 0, p.streak ?? 0);
  const n = (v: unknown) => (typeof v === "number" && v > 0 ? Math.floor(v) : 0);
  p.spent = Math.min(n(p.spent), p.xp);
  p.shields = n(p.shields);
  p.extraEnvs = n(p.extraEnvs);
  p.playground = p.playground === true;
  p.lastShieldBuy = typeof p.lastShieldBuy === "string" ? p.lastShieldBuy : null;
  return p;
}

/** Whole days from one YYYY-MM-DD to another. */
function daysBetween(a: string, b: string) {
  const t = (k: string) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86_400_000);
}

/**
 * The streak rule: you must finish a lesson every day. If a whole day goes by with no lesson
 * (the last lesson was before yesterday), the streak is gone: it goes back to 0 and we remember
 * how long it was so Conny can say so.
 * Streak protections change that: each one covers one missed day. If you own enough for every
 * day you missed, they are used up and the streak carries on. If you do not own enough, the
 * streak ends and your protections are kept.
 */
function settle(p: Progress): Progress {
  if (p.streak > 0 && p.lastDay !== dayKey() && p.lastDay !== yesterdayKey()) {
    const missed = p.lastDay ? daysBetween(p.lastDay, dayKey()) - 1 : Infinity;
    if (missed > 0 && p.shields >= missed) {
      return { ...p, shields: p.shields - missed, lastDay: yesterdayKey(), shielded: { days: missed, seen: false } };
    }
    return { ...p, streak: 0, broken: { length: p.streak, seen: false } };
  }
  return p;
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? settle(normalise(JSON.parse(raw))) : empty;
  } catch {
    return empty;
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: progress lasts for this session only */
  }
}

function commit(next: Progress) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}
persist();

/** Re-checks the streak. Runs when the app comes back to the front and once a minute. */
export function checkStreak() {
  const next = settle(state);
  if (next !== state) commit(next);
}
if (typeof window !== "undefined") {
  window.addEventListener("focus", checkStreak);
  document.addEventListener("visibilitychange", () => !document.hidden && checkStreak());
  setInterval(checkStreak, 60_000);
}

export const getProgress = () => state;
export const subscribeProgress = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const lessonKey = (courseId: string, lessonId: string) => `${courseId}/${lessonId}`;

const statsOf = (p: Progress): Stats => ({
  xp: p.xp,
  longestStreak: p.longestStreak,
  lessons: Object.keys(p.completed).length,
  perfect: Object.values(p.completed).filter((r) => r.bestAccuracy >= 1).length,
  pythonMaster: p.completed[MASTER_LESSON] ? 1 : 0,
});

export function completeLesson(courseId: string, lessonId: string, xp: number, accuracy: number) {
  const base = settle(state);
  const today = dayKey();
  let streak = base.streak;
  if (base.lastDay !== today) streak = base.lastDay === yesterdayKey() ? streak + 1 : 1;

  const key = lessonKey(courseId, lessonId);
  const prev = base.completed[key];
  const next: Progress = {
    ...base,
    xp: base.xp + xp,
    streak,
    longestStreak: Math.max(base.longestStreak, streak),
    lastDay: today,
    today: { day: today, xp: (base.today.day === today ? base.today.xp : 0) + xp },
    broken: null,
    last: { course: courseId, lesson: lessonId },
    completed: {
      ...base.completed,
      [key]: {
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        timesCompleted: (prev?.timesCompleted ?? 0) + 1,
      },
    },
  };

  const badges = { ...next.badges };
  for (const id of earnedIds(statsOf(next))) {
    if (!badges[id]) badges[id] = { at: new Date().toISOString(), seen: false };
  }
  commit({ ...next, badges });
}

/** XP earned today (resets at midnight). */
export const xpToday = (p: Progress) => (p.today.day === dayKey() ? p.today.xp : 0);

/** True when you have a streak but haven't done today's lesson yet. */
export const streakAtRisk = (p: Progress) => p.streak > 0 && p.lastDay !== dayKey();

export const unseenBadges = (p: Progress) =>
  Object.entries(p.badges)
    .filter(([, r]) => !r.seen)
    .map(([id]) => id);

export function markBadgeSeen(id: string) {
  const r = state.badges[id];
  if (r && !r.seen) commit({ ...state, badges: { ...state.badges, [id]: { ...r, seen: true } } });
}

export function dismissBroken() {
  if (state.broken) commit({ ...state, broken: { ...state.broken, seen: true } });
}

/**
 * Lessons unlock one by one: lesson N is open only when every lesson before it is finished.
 * Returns how many lessons (from the top) the person may see and open.
 */
export function unlockedCount(courseId: string, lessonIds: string[], p: Progress): number {
  let done = 0;
  while (done < lessonIds.length && p.completed[lessonKey(courseId, lessonIds[done])]) done++;
  return Math.min(done + 1, lessonIds.length);
}

/** True when every lesson of the course is finished. */
export const courseFinished = (courseId: string, lessonIds: string[], p: Progress): boolean =>
  lessonIds.length > 0 && lessonIds.every((id) => p.completed[lessonKey(courseId, id)]);

/** A short copy-able code holding all progress. */
export function exportProgress(): string {
  return btoa(JSON.stringify(state));
}

/** Restores progress from a code made by exportProgress. Returns false if the code is bad. */
export function importProgress(code: string): boolean {
  try {
    const d = JSON.parse(atob(code.trim()));
    if (typeof d.xp !== "number" || typeof d.completed !== "object" || d.completed === null) return false;
    commit(settle(normalise(d)));
    return true;
  } catch {
    return false;
  }
}

export function dismissShielded() {
  if (state.shielded) commit({ ...state, shielded: { ...state.shielded, seen: true } });
}

/** XP you can spend right now. */
export const balance = (p: Progress) => Math.max(0, p.xp - p.spent);

/** How many environments you may have: the free ones once the Playground is unlocked, plus any you bought. */
export const envAllowance = (p: Progress) => (p.playground ? Math.min(MAX_ENVS, FREE_ENVS + p.extraEnvs) : 0);

/** Days until the next streak protection can be bought (0 means you can buy one now). */
export function shieldWait(p: Progress): number {
  if (!p.lastShieldBuy) return 0;
  return Math.max(0, SHIELD_EVERY_DAYS - daysBetween(p.lastShieldBuy, dayKey()));
}

export type BuyResult = "ok" | "poor" | "wait" | "owned" | "locked" | "max";

export function buyShield(): BuyResult {
  const p = settle(state);
  if (shieldWait(p) > 0) return "wait";
  if (balance(p) < PRICES.shield) return "poor";
  commit({ ...p, spent: p.spent + PRICES.shield, shields: p.shields + 1, lastShieldBuy: dayKey() });
  return "ok";
}

export function buyPlayground(): BuyResult {
  if (state.playground) return "owned";
  if (balance(state) < PRICES.playground) return "poor";
  commit({ ...state, spent: state.spent + PRICES.playground, playground: true });
  return "ok";
}

export function buyEnv(): BuyResult {
  if (!state.playground) return "locked";
  if (envAllowance(state) >= MAX_ENVS) return "max";
  if (balance(state) < PRICES.env) return "poor";
  commit({ ...state, spent: state.spent + PRICES.env, extraEnvs: state.extraEnvs + 1 });
  return "ok";
}

export function resetProgress() {
  commit(empty);
}

/** The streak to show. It is already 0 once a day has been missed. */
export function liveStreak(p: Progress): number {
  return p.lastDay === dayKey() || p.lastDay === yesterdayKey() ? p.streak : 0;
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribeProgress, getProgress);
}
