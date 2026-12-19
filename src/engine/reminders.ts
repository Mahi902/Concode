import { Capacitor } from "@capacitor/core";
import type { LocalNotificationSchema } from "@capacitor/local-notifications";
import { getSettings, subscribeSettings } from "./settings";
import { dayKey, getProgress, subscribeProgress } from "./progress";

/**
 * Practice reminders. They are scheduled with Android's own alarm system (local notifications),
 * so they arrive even when the app is closed and again after the phone restarts.
 * The web version cannot do this, so everything here quietly does nothing there.
 */
export const remindersSupported = Capacitor.isNativePlatform();

const CHANNEL = "practice";
const SMALL_ICON = "ic_stat_concode";
const WEEKDAY_IDS = [1, 2, 3, 4, 5, 6, 7]; // one repeating reminder per weekday
const SAVER_ID = 11; // "your streak is about to end"
const TEST_ID = 99;

const MESSAGES: { title: string; body: string }[] = [
  { title: "Conny is waiting", body: "One short lesson is all it takes today." },
  { title: "Time for a tiny lesson", body: "Five minutes of coding and you're done for the day." },
  { title: "Your streak is cheering for you", body: "Come and keep it growing." },
  { title: "Ready to learn something new?", body: "Your next lesson is open and waiting." },
  { title: "Quick code break?", body: "A little practice now makes tomorrow easier." },
  { title: "Conny saved you a seat", body: "Come back for one lesson. You've got this." },
  { title: "Weekend coding?", body: "A relaxed lesson is a great way to start." },
];

async function api() {
  return (await import("@capacitor/local-notifications")).LocalNotifications;
}

export type PermissionResult = "granted" | "denied" | "unsupported";

/** Asks Android for permission to show notifications (needed on Android 13 and newer). */
export async function enableReminders(): Promise<PermissionResult> {
  if (!remindersSupported) return "unsupported";
  try {
    const n = await api();
    let st = await n.checkPermissions();
    if (st.display !== "granted") st = await n.requestPermissions();
    return st.display === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

export interface SyncResult {
  ok: boolean;
  scheduled: number; // how many notifications Android now holds for us
  message?: string; // what went wrong, in plain words
}

let running = false;
let again = false;
let lastResult: SyncResult = { ok: true, scheduled: 0 };

/** Makes the scheduled notifications match the current settings and streak. */
export async function syncReminders(): Promise<SyncResult> {
  if (!remindersSupported) return { ok: false, scheduled: 0, message: "Reminders need the Android app." };
  if (running) {
    again = true;
    return lastResult;
  }
  running = true;
  let result: SyncResult;
  try {
    const n = await api();
    await n.cancel({ notifications: [...WEEKDAY_IDS, SAVER_ID].map((id) => ({ id })) });

    const s = getSettings().reminders;
    if (!s.enabled) {
      result = { ok: true, scheduled: 0 };
    } else if ((await n.checkPermissions()).display !== "granted") {
      result = { ok: false, scheduled: 0, message: "Notifications are blocked for Concode. Turn them on in your phone's settings." };
    } else {
      await n.createChannel({
        id: CHANNEL,
        name: "Practice reminders",
        description: "Friendly nudges to keep your streak going",
        importance: 4,
        visibility: 1,
        vibration: true,
      });

      const list: LocalNotificationSchema[] = s.days.map((d) => ({
        id: d + 1,
        ...MESSAGES[d],
        channelId: CHANNEL,
        smallIcon: SMALL_ICON,
        schedule: { on: { weekday: d + 1, hour: s.hour, minute: s.minute, second: 0 }, allowWhileIdle: true },
      }));

      // Streak saver: one extra nudge at 8 pm on the next evening your streak could end.
      const p = getProgress();
      if (s.streakSaver && p.streak > 0) {
        const hour = s.hour === 20 ? 21 : 20;
        const at = new Date();
        at.setHours(hour, 0, 0, 0);
        if (p.lastDay === dayKey()) at.setDate(at.getDate() + 1); // already practised: guard tomorrow
        if (at.getTime() > Date.now() + 60_000) {
          list.push({
            id: SAVER_ID,
            title: "Don't lose your streak",
            body: `Your ${p.streak}-day streak ends at midnight. One quick lesson keeps it alive.`,
            channelId: CHANNEL,
            smallIcon: SMALL_ICON,
            schedule: { at, allowWhileIdle: true },
          });
        }
      }
      await n.schedule({ notifications: list });
      const pending = await n.getPending();
      const mine = pending.notifications.filter((x) => x.id !== TEST_ID).length;
      result = mine > 0 ? { ok: true, scheduled: mine } : { ok: false, scheduled: 0, message: "Android did not keep the reminders. Try again." };
    }
  } catch (e) {
    console.warn("Could not schedule reminders", e);
    result = { ok: false, scheduled: 0, message: e instanceof Error ? e.message : String(e) };
  } finally {
    running = false;
  }
  lastResult = result;
  if (again) {
    again = false;
    void syncReminders();
  }
  return result;
}

/** Shows a notification in a few seconds so you can see what reminders look like. */
export async function sendTestReminder(): Promise<{ ok: boolean; message: string }> {
  try {
    if ((await enableReminders()) !== "granted")
      return { ok: false, message: "Notifications are blocked. Turn them on for Concode in your phone's settings." };
    const n = await api();
    await n.createChannel({ id: CHANNEL, name: "Practice reminders", description: "Friendly nudges to keep your streak going", importance: 4, visibility: 1, vibration: true });
    await n.schedule({
      notifications: [
        {
          id: TEST_ID,
          title: "Conny says hi",
          body: "This is what your practice reminder looks like.",
          channelId: CHANNEL,
          smallIcon: SMALL_ICON,
          schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
        },
      ],
    });
    return { ok: true, message: "Test sent. Close the app and watch your notifications for a few seconds." };
  } catch (e) {
    return { ok: false, message: `Could not send: ${e instanceof Error ? e.message : String(e)}` };
  }
}

/** Call once at start-up. Keeps notifications in step with settings, progress and app focus. */
export function startReminderSync() {
  if (!remindersSupported) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void syncReminders(), 600);
  };
  subscribeSettings(soon);
  subscribeProgress(soon);
  import("@capacitor/app").then(({ App }) => App.addListener("appStateChange", (st) => st.isActive && soon()));
  soon();
}
