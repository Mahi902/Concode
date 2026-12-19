import { useSyncExternalStore } from "react";

export interface LessonRecord {
  bestAccuracy: number; // 0..1
  timesCompleted: number;
}
export interface Progress {
  xp: number;
  streak: number;
  lastDay: string | null; // YYYY-MM-DD (local)
  completed: Record<string, LessonRecord>; // key: "<course>/<lesson>"
}

const KEY = "concode:progress:v1";
const empty: Progress = { xp: 0, streak: 0, lastDay: null, completed: {} };

const day = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

function commit(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: progress lasts for this session only */
  }
  listeners.forEach((l) => l());
}

export const lessonKey = (courseId: string, lessonId: string) => `${courseId}/${lessonId}`;

export function completeLesson(courseId: string, lessonId: string, xp: number, accuracy: number) {
  const today = day();
  const yesterday = day(new Date(Date.now() - 86_400_000));
  let streak = state.streak;
  if (state.lastDay !== today) streak = state.lastDay === yesterday ? streak + 1 : 1;

  const key = lessonKey(courseId, lessonId);
  const prev = state.completed[key];
  commit({
    xp: state.xp + xp,
    streak,
    lastDay: today,
    completed: {
      ...state.completed,
      [key]: {
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        timesCompleted: (prev?.timesCompleted ?? 0) + 1,
      },
    },
  });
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
    commit({ ...empty, ...d });
    return true;
  } catch {
    return false;
  }
}

export function resetProgress() {
  commit(empty);
}

/** Streak only counts if you played today or yesterday. */
export function liveStreak(p: Progress): number {
  if (!p.lastDay) return 0;
  return p.lastDay === day() || p.lastDay === day(new Date(Date.now() - 86_400_000)) ? p.streak : 0;
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}
