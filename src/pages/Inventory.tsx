import { useState } from "react";
import TopBar from "../components/TopBar";
import BadgeArt from "../components/BadgeArt";
import CountUp from "../components/CountUp";
import Icon from "../components/Icon";
import Store from "../components/Store";
import { BADGES, GROUP_TITLES, MASTER_LESSON, levelInfo, type BadgeGroup, type Stats } from "../engine/badges";
import { liveStreak, useProgress } from "../engine/progress";

const GROUPS: BadgeGroup[] = ["xp", "streak", "lessons", "master"];

export default function Inventory() {
  const p = useProgress();
  const [tab, setTab] = useState<"badges" | "store">("badges");
  const lvl = levelInfo(p.xp);
  const stats: Stats = {
    xp: p.xp,
    longestStreak: p.longestStreak,
    lessons: Object.keys(p.completed).length,
    perfect: Object.values(p.completed).filter((r) => r.bestAccuracy >= 1).length,
    pythonMaster: p.completed[MASTER_LESSON] ? 1 : 0,
  };
  const earned = BADGES.filter((b) => p.badges[b.id]).length;

  return (
    <>
      <TopBar />
      <main className="page inv">

        <section className="level-card">
          <div className="level-num"><span>Level</span><strong><CountUp to={lvl.level} ms={600} /></strong></div>
          <div className="level-main">
            <div className="level-bar"><span style={{ width: `${Math.round(lvl.pct * 100)}%` }} /></div>
            <p className="muted small">{lvl.need - lvl.into} XP to level {lvl.level + 1}</p>
          </div>
        </section>

        <div className="summary inv-summary">
          <div><strong><CountUp to={p.xp} /></strong><span>total XP</span></div>
          <div><strong><CountUp to={liveStreak(p)} ms={600} /></strong><span>day streak</span></div>
          <div><strong><CountUp to={p.longestStreak} ms={600} /></strong><span>best streak</span></div>
        </div>

        <div className="seg" role="tablist" aria-label="Inventory">
          <button role="tab" aria-selected={tab === "badges"} className={tab === "badges" ? "on" : ""} onClick={() => setTab("badges")}>Badges <small>{earned}/{BADGES.length}</small></button>
          <button role="tab" aria-selected={tab === "store"} className={tab === "store" ? "on" : ""} onClick={() => setTab("store")}>Store</button>
        </div>

        {tab === "store" && <Store />}

        {tab === "badges" && GROUPS.map((g) => (
          <section key={g} className="badge-group">
            <h2 className="panel-title">{GROUP_TITLES[g]}</h2>
            <div className="badge-grid">
              {BADGES.filter((b) => b.group === g).map((b, i) => {
                const rec = p.badges[b.id];
                const have = Math.min(b.value(stats), b.target);
                return (
                  <article key={b.id} className={`badge-card ${rec ? "earned" : "locked"}`} style={{ ["--i" as string]: i }}>
                    <BadgeArt icon={b.icon} tier={b.tier} locked={!rec} />
                    <strong>{rec ? b.name : "Locked"}</strong>
                    <span className="badge-how">{b.how}</span>
                    {rec ? (
                      <em className="badge-date"><Icon name="check" size={14} /> {new Date(rec.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</em>
                    ) : (
                      <span className="badge-progress" aria-label={`${have} of ${b.target}`}>
                        <span className="bar"><span style={{ width: `${(have / b.target) * 100}%` }} /></span>
                        <small>{have} / {b.target}</small>
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
