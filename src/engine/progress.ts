import { useSyncExternalStore } from "react";
import { earnedIds, type Stats } from "./badges";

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
}

const KEY = "concode:progress:v1";
const empty: Progress = {
  xp: 0, streak: 0, longestStreak: 0, lastDay: null, completed: {},
  badges: {}, today: { day: "", xp: 0 }, broken: null, last: null,
};

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const yesterdayKey = () => dayKey(new Date(Date.now() - 86_400_000));

/** Fills in anything an older save is missing. */
function normalise(raw: Partial<Progress>): Progress {
  const p = { ...empty, ...raw } as Progress;
  p.longestStreak = Math.max(p.longestStreak ?? 0, p.streak ?? 0);
  return p;
}

/**
 * The streak rule: you must finish a lesson every day. If a whole day goes by with no lesson
 * (the last lesson was before yesterday), the streak is gone: it goes back to 0 and we remember
 * how long it was so Conny can say so.
 */
function settle(p: Progress): Progress {
  if (p.streak > 0 && p.lastDay !== dayKey() && p.lastDay !== yesterdayKey()) {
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
