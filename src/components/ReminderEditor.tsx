import { useState } from "react";
import { updateReminders, useSettings } from "../engine/settings";
import { enableReminders, remindersSupported, sendTestReminder, syncReminders } from "../engine/reminders";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PRESETS: { label: string; days: number[] }[] = [
  { label: "Every day", days: [0, 1, 2, 3, 4, 5, 6] },
  { label: "Weekdays", days: [1, 2, 3, 4, 5] },
  { label: "Weekends", days: [0, 6] },
  { label: "Mon, Wed, Fri", days: [1, 3, 5] },
];

const same = (a: number[], b: number[]) => a.length === b.length && a.every((d) => b.includes(d));
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Time, how often, and the streak saver. With `withSwitch` it also shows the on/off switch
 * (the settings page); the intro turns reminders on with its own button.
 */
export default function ReminderEditor({ withSwitch }: { withSwitch?: boolean }) {
  const { reminders: r } = useSettings();
  const [note, setNote] = useState("");

  if (!remindersSupported)
    return <p className="muted">Reminders work in the Android app, even when it is closed. Install it from the releases page to use them.</p>;

  const toggle = async (on: boolean) => {
    if (!on) return updateReminders({ enabled: false }), setNote("");
    const result = await enableReminders();
    if (result === "granted") {
      updateReminders({ enabled: true });
      const r2 = await syncReminders();
      setNote(r2.ok ? "Reminders are on. They arrive even when the app is closed." : `Could not set reminders: ${r2.message}`);
    } else {
      updateReminders({ enabled: false });
      setNote("Notifications are blocked. Turn them on for Concode in your phone's settings, then try again.");
    }
  };

  const toggleDay = (d: number) => {
    const days = r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d].sort();
    if (days.length) updateReminders({ days });
  };

  const body = (
    <div className="remind-body">
      <label className="field">
        <span>Time</span>
        <input
          className="time-input"
          type="time"
          value={`${pad(r.hour)}:${pad(r.minute)}`}
          onChange={(e) => {
            const [h, m] = e.target.value.split(":").map(Number);
            if (!Number.isNaN(h) && !Number.isNaN(m)) updateReminders({ hour: h, minute: m });
          }}
        />
      </label>

      <div className="field">
        <span>How often</span>
        <div className="chips" role="group" aria-label="How often">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className={`chip ${same(p.days, r.days) ? "on" : ""}`} onClick={() => updateReminders({ days: p.days })}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="days" role="group" aria-label="Pick days">
          {DAY_LETTERS.map((l, d) => (
            <button key={d} type="button" className={`day ${r.days.includes(d) ? "on" : ""}`} aria-label={DAY_NAMES[d]} aria-pressed={r.days.includes(d)} onClick={() => toggleDay(d)}>
              {l}
            </button>
          ))}
        </div>
      </div>

      <label className="switch-row">
        <span>
          Streak saver
          <small className="muted block">An extra nudge at 8 pm if your streak is about to end.</small>
        </span>
        <input type="checkbox" checked={r.streakSaver} onChange={(e) => updateReminders({ streakSaver: e.target.checked })} />
      </label>

      {withSwitch && (
        <button
          type="button"
          className="btn"
          onClick={async () => setNote((await sendTestReminder()).message)}
        >
          Send a test
        </button>
      )}
    </div>
  );

  return (
    <div className="reminders">
      {withSwitch && (
        <label className="switch-row">
          <span>Practice reminders</span>
          <input type="checkbox" checked={r.enabled} onChange={(e) => void toggle(e.target.checked)} />
        </label>
      )}
      {(!withSwitch || r.enabled) && body}
      {note && <p className="panel-note" aria-live="polite">{note}</p>}
      {(!withSwitch || r.enabled) && (
        <p className="muted small">Not arriving? Some phones stop background apps. Set Concode's battery use to "Unrestricted" in your phone's app settings.</p>
      )}
    </div>
  );
}
