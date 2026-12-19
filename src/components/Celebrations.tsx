import { useEffect, useState } from "react";
import { badgeById } from "../engine/badges";
import { markBadgeSeen, unseenBadges, useProgress } from "../engine/progress";
import { useSettings } from "../engine/settings";
import BadgeArt from "./BadgeArt";
import Confetti from "./Confetti";
import Conny from "../mascot/Conny";
import { href } from "../router";

/** Pops up each newly earned badge, one at a time. Mounted once, above every page. */
export default function Celebrations() {
  const p = useProgress();
  const { introDone } = useSettings();
  const id = unseenBadges(p)[0];
  const [ready, setReady] = useState<string | null>(null);

  // Give the lesson summary a moment before the badge arrives.
  useEffect(() => {
    if (!id) return setReady(null);
    const t = setTimeout(() => setReady(id), 1100);
    return () => clearTimeout(t);
  }, [id]);

  const badge = ready ? badgeById(ready) : undefined;
  if (!introDone || !badge || !ready) return null;

  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label="New badge">
      <Confetti key={ready} />
      <div className="modal badge-modal">
        <div className="rays" aria-hidden="true" />
        <BadgeArt icon={badge.icon} tier={badge.tier} size={132} fresh />
        <h2 className="modal-title">New badge!</h2>
        <p className="badge-name">{badge.name}</p>
        <p className="muted">{badge.how}</p>
        <div className="modal-actions">
          <a className="btn" href={href("inventory")} onClick={() => markBadgeSeen(ready)}>See inventory</a>
          <button className="btn primary" onClick={() => markBadgeSeen(ready)}>Nice!</button>
        </div>
        <div className="modal-conny"><Conny emotion="love" size={64} /></div>
      </div>
    </div>
  );
}
