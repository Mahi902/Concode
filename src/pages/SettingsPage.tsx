import { useState } from "react";
import TopBar from "../components/TopBar";
import ReminderEditor from "../components/ReminderEditor";
import { href } from "../router";
import { exportProgress, importProgress } from "../engine/progress";
import { setSetting, useSettings } from "../engine/settings";
import { confirmDialog } from "../engine/dialog";
import { APP_BUILD, APP_RELEASE, APP_VERSION, RELEASES_PAGE, checkForUpdate, type UpdateResult } from "../engine/update";

const GOALS = [
  { xp: 30, label: "Relaxed" },
  { xp: 60, label: "Steady" },
  { xp: 120, label: "Serious" },
];

/** Settings, top to bottom: you, reminders, look and feel, your data, then about and updates. */
export default function SettingsPage() {
  const s = useSettings();
  const [update, setUpdate] = useState<UpdateResult | "checking" | null>(null);
  const [backup, setBackup] = useState("");
  const [note, setNote] = useState("");

  const check = async () => {
    setUpdate("checking");
    setUpdate(await checkForUpdate());
  };

  return (
    <>
      <TopBar />
      <main className="page settings">
        <h1 className="h1">Settings</h1>

        <section className="panel">
          <h2 className="panel-title">Profile</h2>
          <label className="field">
            <span>Your name</span>
            <input className="fill-input" value={s.name} maxLength={20} placeholder="What should Conny call you?" onChange={(e) => setSetting("name", e.target.value)} />
          </label>
          <div className="field">
            <span>Daily goal</span>
            <div className="chips" role="radiogroup" aria-label="Daily goal">
              {GOALS.map((g) => (
                <button key={g.xp} role="radio" aria-checked={s.dailyGoal === g.xp} className={`chip ${s.dailyGoal === g.xp ? "on" : ""}`} onClick={() => setSetting("dailyGoal", g.xp)}>
                  {g.label}, {g.xp} XP
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2 className="panel-title">Reminders</h2>
          <ReminderEditor withSwitch />
        </section>

        <section className="panel">
          <h2 className="panel-title">Playground</h2>
          <label className="switch-row">
            <span>Long lines of code</span>
            <select value={s.codeWrap ? "wrap" : "flex"} onChange={(e) => setSetting("codeWrap", e.target.value === "wrap")}>
              <option value="flex">Flex (scroll sideways)</option>
              <option value="wrap">Wrap</option>
            </select>
          </label>
          <label className="switch-row">
            <span>Code suggestions</span>
            <input type="checkbox" checked={s.autocomplete} onChange={(e) => {
                if (!e.target.checked) return setSetting("autocomplete", false);
                confirmDialog({
                  title: "Turn on code suggestions?",
                  body: "Words you can tap will show above the keyboard while you type. It is best to keep this off while you are learning, so you remember the words yourself.",
                  confirmLabel: "Turn on",
                  cancelLabel: "Keep it off",
                  emotion: "curious",
                  onConfirm: () => setSetting("autocomplete", true),
                });
              }} />
          </label>
          <label className="switch-row">
            <span>Pro editor tools</span>
            <input type="checkbox" checked={s.proTools} onChange={(e) => {
                if (!e.target.checked) return setSetting("proTools", false);
                confirmDialog({
                  title: "Turn on pro editor tools?",
                  body: "Brackets and quotes close by themselves and light up in pairs, and you get find and replace and a comment key. It is best to keep this off while you are learning, so you practise typing and checking code yourself.",
                  confirmLabel: "Turn on",
                  cancelLabel: "Keep it off",
                  emotion: "curious",
                  onConfirm: () => setSetting("proTools", true),
                });
              }} />
          </label>
        </section>

        <section className="panel">
          <h2 className="panel-title">Look and feel</h2>
          <label className="switch-row">
            <span>Bouncy animations and confetti</span>
            <input type="checkbox" checked={s.motion} onChange={(e) => setSetting("motion", e.target.checked)} />
          </label>
          <button className="btn" onClick={() => { setSetting("introDone", false); window.location.hash = href(); }}>Watch the welcome tour again</button>
        </section>

        <section className="panel">
          <h2 className="panel-title">Your progress</h2>
          <p className="muted">Your progress lives on this device. Make a code to keep a backup, or paste a code to restore it.</p>
          <textarea className="fill-input backup" rows={3} value={backup} onChange={(e) => setBackup(e.target.value)} placeholder="Backup code" />
          <div className="panel-row">
            <button className="btn" onClick={() => { setBackup(exportProgress()); setNote("Code ready. Select it and copy."); }}>Make code</button>
            <button className="btn" onClick={() => setNote(importProgress(backup) ? "Progress restored." : "That code does not look right.")}>Restore</button>
          </div>
          {note && <p className="panel-note">{note}</p>}
        </section>

        <section className="panel">
          <h2 className="panel-title">About and updates</h2>
          <p className="muted">Version {APP_VERSION} (release {APP_RELEASE})</p>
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

        <p className="muted small center">
          Concode {APP_VERSION} (release {APP_RELEASE}). Made by{" "}
          <a className="link" href="https://github.com/Mahi902" target="_blank" rel="noopener noreferrer">Mahi902</a>.
        </p>
      </main>
    </>
  );
}
