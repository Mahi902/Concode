import { useState } from "react";
import TopBar from "../components/TopBar";
import { href } from "../router";
import { resetProgress, exportProgress, importProgress } from "../engine/progress";
import { setSetting, useSettings } from "../engine/settings";
import ReminderEditor from "../components/ReminderEditor";
import { APP_BUILD, APP_VERSION, RELEASES_PAGE, checkForUpdate, type UpdateResult } from "../engine/update";

export default function SettingsPage() {
  const s = useSettings();
  const [update, setUpdate] = useState<UpdateResult | "checking" | null>(null);
  const [backup, setBackup] = useState("");
  const [note, setNote] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const check = async () => {
    setUpdate("checking");
    setUpdate(await checkForUpdate());
  };

  return (
    <>
      <TopBar back={{ to: href(), label: "Home" }} />
      <main className="page">
        <h1 className="h1">Settings</h1>

        <section className="panel">
          <h2 className="panel-title">You</h2>
          <label className="field">
            <span>Your name</span>
            <input className="fill-input" value={s.name} maxLength={20} placeholder="What should Conny call you?" onChange={(e) => setSetting("name", e.target.value)} />
          </label>
          <div className="field">
            <span>Daily goal</span>
            <div className="chips" role="radiogroup" aria-label="Daily goal">
              {[30, 60, 120].map((g) => (
                <button key={g} role="radio" aria-checked={s.dailyGoal === g} className={`chip ${s.dailyGoal === g ? "on" : ""}`} onClick={() => setSetting("dailyGoal", g)}>{g} XP</button>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Reminders</h2>
          <ReminderEditor withSwitch />
        </section>

        <section className="panel">
          <h2 className="panel-title">App updates</h2>
          <p className="muted">Version {APP_VERSION}</p>
          <button className="btn primary" onClick={check} disabled={update === "checking"}>
            {update === "checking" ? "Checking..." : "Check for updates"}
          </button>
          {update && update !== "checking" && update.kind === "latest" && <p className="panel-note good">You have the newest version.</p>}
          {update && update !== "checking" && update.kind === "error" && <p className="panel-note bad">{update.message}</p>}
          {update && update !== "checking" && update.kind === "available" && (
            <p className="panel-note">
              Version {update.version} is ready.{" "}
              <a className="link" href={update.apkUrl}>Download the update</a>, open it, and tap Install. Your progress stays.
            </p>
          )}
          {APP_BUILD === 0 && (
            <p className="muted small">
              You are on the web version. The Android app is on the <a className="link" href={RELEASES_PAGE}>releases page</a>.
            </p>
          )}
        </section>

        <section className="panel">
          <h2 className="panel-title">Animations</h2>
          <label className="switch-row">
            <span>Bouncy animations and confetti</span>
            <input type="checkbox" checked={s.motion} onChange={(e) => setSetting("motion", e.target.checked)} />
          </label>
          <button className="btn" onClick={() => { setSetting("introDone", false); window.location.hash = href(); }}>Watch the welcome tour again</button>
        </section>

        <section className="panel">
          <h2 className="panel-title">Save your progress</h2>
          <p className="muted">Your progress lives on this device. Copy the code to keep a backup, or paste a code to restore it.</p>
          <textarea className="fill-input backup" rows={3} value={backup} onChange={(e) => setBackup(e.target.value)} placeholder="Backup code" />
          <div className="panel-row">
            <button className="btn" onClick={() => { setBackup(exportProgress()); setNote("Code ready. Select it and copy."); }}>Make code</button>
            <button className="btn" onClick={() => setNote(importProgress(backup) ? "Progress restored." : "That code does not look right.")}>Restore</button>
          </div>
          {note && <p className="panel-note">{note}</p>}
        </section>

        <section className="panel">
          <h2 className="panel-title">Start over</h2>
          {confirmReset ? (
            <>
              <p className="panel-note bad">This erases all XP, streaks and finished lessons.</p>
              <div className="panel-row">
                <button className="btn" onClick={() => setConfirmReset(false)}>Keep it</button>
                <button className="btn danger" onClick={() => { resetProgress(); setConfirmReset(false); setNote("Progress erased."); }}>Erase</button>
              </div>
            </>
          ) : (
            <button className="btn" onClick={() => setConfirmReset(true)}>Reset progress</button>
          )}
        </section>

        <p className="muted small center">
          Concode {APP_VERSION}. Made by{" "}
          <a className="link" href="https://github.com/Mahi902" target="_blank" rel="noopener noreferrer">Mahi902</a>.
        </p>
      </main>
    </>
  );
}
