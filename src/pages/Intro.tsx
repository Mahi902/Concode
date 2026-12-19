import { useState } from "react";
import Conny from "../mascot/Conny";
import type { Emotion } from "../mascot/emotions";
import Icon from "../components/Icon";
import Confetti from "../components/Confetti";
import ReminderEditor from "../components/ReminderEditor";
import { getSettings, setSetting, updateReminders } from "../engine/settings";
import { enableReminders, remindersSupported } from "../engine/reminders";
import { courses } from "../content/loader";
import { go, href } from "../router";

const GOALS = [
  { xp: 30, name: "Relaxed", note: "About half a lesson a day" },
  { xp: 60, name: "Steady", note: "About one lesson a day" },
  { xp: 120, name: "Serious", note: "About two lessons a day" },
];

const PAGES = ["welcome", "try", "how", "you", ...(remindersSupported ? ["remind"] : []), "ready"] as const;
type Page = (typeof PAGES)[number];

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (h: number, m: number) => `${h % 12 || 12}:${pad(m)} ${h < 12 ? "am" : "pm"}`;

/** The welcome tour shown the first time the app opens. */
export default function Intro() {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [name, setName] = useState(getSettings().name);
  const [goal, setGoal] = useState(getSettings().dailyGoal);
  const [pick, setPick] = useState<number | null>(null);
  const [remindMsg, setRemindMsg] = useState("");
  const [remindOn, setRemindOn] = useState(false);

  const page: Page = PAGES[i];
  const last = i === PAGES.length - 1;
  const solved = pick === 0;

  const go2 = (n: number) => {
    setDir(n > i ? "fwd" : "back");
    setI(n);
  };
  const finish = (toCourse: boolean) => {
    setSetting("name", name.trim());
    setSetting("dailyGoal", goal);
    setSetting("introDone", true);
    if (toCourse && courses[0]) go("course", courses[0].id);
    else window.location.hash = href();
  };

  const turnOnReminders = async () => {
    const r = await enableReminders();
    if (r === "granted") {
      updateReminders({ enabled: true });
      setRemindOn(true);
      setRemindMsg("Done. I'll nudge you even when the app is closed.");
      setTimeout(() => go2(i + 1), 900);
    } else {
      setRemindMsg("Notifications are blocked right now. You can turn them on later in Settings.");
    }
  };

  const emotion: Emotion =
    page === "welcome" ? "excited"
    : page === "try" ? (pick === null ? "curious" : solved ? "celebrate" : "oops")
    : page === "how" ? "happy"
    : page === "you" ? "wink"
    : page === "remind" ? (remindOn ? "love" : "sleepy")
    : "celebrate";

  const who = name.trim();

  return (
    <div className="intro">
      <header className="intro-top">
        <div className="dots" aria-label={`Step ${i + 1} of ${PAGES.length}`}>
          {PAGES.map((_, k) => <span key={k} className={k === i ? "on" : k < i ? "past" : ""} />)}
        </div>
        {!last && <button className="skip" onClick={() => finish(false)}>Skip</button>}
      </header>

      <div key={page} className={`slide slide-${dir}`}>
        <div className="slide-conny"><Conny emotion={emotion} size={page === "welcome" || last ? 190 : 130} key={`${page}-${emotion}`} /></div>

        {page === "welcome" && (
          <>
            <h1 className="intro-title">Hi, I'm Conny!</h1>
            <p className="intro-text">I'll help you learn to code, one tiny step at a time. You don't need any experience. If you can tap a screen, you can start.</p>
            <ul className="perks">
              <li style={{ ["--i" as string]: 0 }}><Icon name="check" size={20} /> Short lessons that fit in your pocket</li>
              <li style={{ ["--i" as string]: 1 }}><Icon name="check" size={20} /> Every new word explained</li>
              <li style={{ ["--i" as string]: 2 }}><Icon name="check" size={20} /> Mistakes are part of learning</li>
            </ul>
          </>
        )}

        {page === "try" && (
          <>
            <h1 className="intro-title">Try some real code</h1>
            <p className="intro-text">This line tells the computer to show a message. Can you guess what it shows?</p>
            <pre className="code"><code>{'print("Hello!")'}</code></pre>
            <div className="choices">
              {["Hello!", "print", '"Hello!" with the quotes'].map((o, k) => (
                <button key={k} className={`choice ${pick === k ? (k === 0 ? "right" : "wrong") : ""}`} disabled={solved} onClick={() => setPick(k)}>
                  <span className="choice-key">{k + 1}</span><span>{o}</span>
                </button>
              ))}
            </div>
            <p className={`try-note ${pick === null ? "" : solved ? "good" : "bad"}`} aria-live="polite">
              {pick === null ? "Tap an answer. There's no penalty." : solved ? "Yes! The quotes just mark the text. You just read your first line of code." : "Not quite. Look at what's inside the quotes, then try again."}
            </p>
          </>
        )}

        {page === "how" && (
          <>
            <h1 className="intro-title">How Concode works</h1>
            <div className="how">
              <div className="how-card" style={{ ["--i" as string]: 0 }}>
                <span className="how-icon" style={{ background: "var(--sky)" }}><Icon name="code" size={30} /></span>
                <div><strong>Learn by doing</strong><span>Tap, type and drag to answer. You get feedback right away.</span></div>
              </div>
              <div className="how-card" style={{ ["--i" as string]: 1 }}>
                <span className="how-icon" style={{ background: "var(--sun)" }}><Icon name="bolt" size={30} /></span>
                <div><strong>Earn XP and level up</strong><span>Every lesson gives XP. Hit your daily goal for a big cheer.</span></div>
              </div>
              <div className="how-card" style={{ ["--i" as string]: 2 }}>
                <span className="how-icon" style={{ background: "var(--fox)" }}><Icon name="flame" size={30} /></span>
                <div><strong>Keep your streak</strong><span>Learn a little every day. Miss a whole day and the streak starts again.</span></div>
              </div>
              <div className="how-card" style={{ ["--i" as string]: 3 }}>
                <span className="how-icon" style={{ background: "var(--grape)" }}><Icon name="trophy" size={30} /></span>
                <div><strong>Collect badges</strong><span>Unlock badges for XP and streaks. They live in your inventory.</span></div>
              </div>
            </div>
          </>
        )}

        {page === "you" && (
          <>
            <h1 className="intro-title">Let's make it yours</h1>
            <label className="field">
              <span>What should I call you?</span>
              <input className="fill-input" value={name} maxLength={20} placeholder="Your name (optional)" onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
            </label>
            <div className="field">
              <span>Pick a daily goal</span>
              <div className="goals" role="radiogroup" aria-label="Daily goal">
                {GOALS.map((g) => (
                  <button key={g.xp} role="radio" aria-checked={goal === g.xp} className={`goal ${goal === g.xp ? "on" : ""}`} onClick={() => setGoal(g.xp)}>
                    <strong>{g.name}</strong>
                    <span>{g.xp} XP</span>
                    <small>{g.note}</small>
                  </button>
                ))}
              </div>
              <p className="muted small">You can change this any time in Settings.</p>
            </div>
          </>
        )}

        {page === "remind" && (
          <>
            <h1 className="intro-title">Want a daily nudge?</h1>
            <p className="intro-text">I can remind you to practise, even when the app is closed. Pick what suits you.</p>
            <div className="panel flat"><ReminderEditor /></div>
            {remindMsg && <p className={`try-note ${remindOn ? "good" : "bad"}`}>{remindMsg}</p>}
          </>
        )}

        {page === "ready" && (
          <>
            <Confetti />
            <h1 className="intro-title">{who ? `You're all set, ${who}!` : "You're all set!"}</h1>
            <p className="intro-text">Your first lesson takes about three minutes. Ready?</p>
            <ul className="recap">
              <li><Icon name="target" size={20} /> Daily goal: {goal} XP</li>
              {remindOn && <li><Icon name="bell" size={20} /> Reminder at {clock(getSettings().reminders.hour, getSettings().reminders.minute)}</li>}
            </ul>
          </>
        )}
      </div>

      <footer className="intro-bar">
        {i > 0 && <button className="btn" onClick={() => go2(i - 1)} aria-label="Back"><Icon name="back" size={20} /></button>}
        {page === "remind" ? (
          <>
            <button className="btn" onClick={() => go2(i + 1)}>Not now</button>
            <button className="btn primary grow" onClick={() => void turnOnReminders()}>Remind me</button>
          </>
        ) : last ? (
          <button className="btn primary grow" onClick={() => finish(true)}>Start my first lesson</button>
        ) : (
          <button className="btn primary grow" disabled={page === "try" && !solved} onClick={() => go2(i + 1)}>
            {page === "welcome" ? "Let's go" : "Continue"}
          </button>
        )}
      </footer>
    </div>
  );
}
