import { useEffect, useRef, useState } from "react";
import { href } from "../router";
import Icon from "./Icon";
import { liveStreak, useProgress } from "../engine/progress";

/** Returns a number that changes whenever `v` changes, so a `key` can replay a bump animation. */
function useBump(v: number) {
  const prev = useRef(v);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (prev.current !== v) {
      prev.current = v;
      setN((x) => x + 1);
    }
  }, [v]);
  return n;
}

export default function TopBar({ back }: { back?: { to: string; label: string } }) {
  const p = useProgress();
  const streak = liveStreak(p);
  const sBump = useBump(streak);
  const xBump = useBump(p.xp);
  return (
    <header className="topbar">
      {back ? (
        <a className="back" href={back.to}><Icon name="back" size={18} /> {back.label}</a>
      ) : (
        <a className="brand" href={href()}>Concode</a>
      )}
      <div className="stats">
        <a className={`stat stat-streak ${streak > 0 ? "lit" : ""}`} href={href("inventory")} title="Day streak">
          <Icon name="flame" /> <span key={sBump} className={sBump ? "bump" : ""}>{streak}</span>
        </a>
        <a className="stat stat-xp" href={href("inventory")} title="Total XP">
          <Icon name="bolt" /> <span key={xBump} className={xBump ? "bump" : ""}>{p.xp}</span>
        </a>
      </div>
    </header>
  );
}
