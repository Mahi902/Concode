import { href } from "../router";
import { liveStreak, useProgress } from "../engine/progress";

export default function TopBar({ back }: { back?: { to: string; label: string } }) {
  const p = useProgress();
  return (
    <header className="topbar">
      {back ? (
        <a className="back" href={back.to}>← {back.label}</a>
      ) : (
        <a className="brand" href={href()}>Concode</a>
      )}
      <div className="stats">
        <span className="stat" title="Day streak">🔥 {liveStreak(p)}</span>
        <span className="stat" title="Total XP">⚡ {p.xp}</span>
      </div>
    </header>
  );
}
