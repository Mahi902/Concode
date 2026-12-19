import { href } from "../router";
import Icon from "./Icon";
import { liveStreak, useProgress } from "../engine/progress";

export default function TopBar({ back }: { back?: { to: string; label: string } }) {
  const p = useProgress();
  return (
    <header className="topbar">
      {back ? (
        <a className="back" href={back.to}><Icon name="back" size={18} /> {back.label}</a>
      ) : (
        <a className="brand" href={href()}>Concode</a>
      )}
      <div className="stats">
        <span className="stat stat-streak" title="Day streak"><Icon name="flame" /> {liveStreak(p)}</span>
        <span className="stat stat-xp" title="Total XP"><Icon name="bolt" /> {p.xp}</span>
        <a className="stat stat-gear" href={href("settings")} aria-label="Settings"><Icon name="gear" /></a>
      </div>
    </header>
  );
}
