import { useState } from "react";
import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import Icon from "../components/Icon";
import BuyButton from "../components/BuyButton";
import { FREE_ENVS, PRICES, balance, buyPlayground, useProgress } from "../engine/progress";
import { href } from "../router";

/** Shown instead of the Playground until it is bought with XP. */
export default function PlaygroundLocked() {
  const p = useProgress();
  const bal = balance(p);
  const [bad, setBad] = useState(false);
  const pct = Math.min(100, Math.round((bal / PRICES.playground) * 100));
  const can = bal >= PRICES.playground;

  return (
    <>
      <TopBar back={{ to: href(), label: "Home" }} />
      <main className="page">
        <section className="hero pg-hero">
          <Conny emotion={can ? "excited" : "curious"} size={96} />
          <div className="hero-text">
            <div className="greet">Playground</div>
            <div className="bubble">{can ? "You have enough XP. Want to unlock it?" : "Earn a little more XP from lessons to unlock this."}</div>
          </div>
        </section>

        <section className="panel locked-card">
          <div className="locked-title"><span className="store-icon play"><Icon name="lock" size={28} /></span><h2 className="panel-title">Unlock the Playground</h2></div>
          <p className="panel-note">Write and run your own Python, forever. You get {FREE_ENVS} environments to start, and can buy more later.</p>
          <div className="course-meter" aria-label={`${bal} of ${PRICES.playground} XP`}>
            <div className="course-meter-bar"><span style={{ width: `${pct}%` }} /></div>
            <span className="course-meter-text">{Math.min(bal, PRICES.playground)} / {PRICES.playground} XP</span>
          </div>
          <BuyButton
            cost={PRICES.playground}
            disabledText={can ? undefined : `Need ${PRICES.playground - bal} more XP`}
            onBuy={() => setBad(buyPlayground() !== "ok")}
          />
          {bad && <p className="panel-note bad">That did not work. Check your XP and try again.</p>}
          {!can && <a className="btn primary" href={href()}>Go earn XP</a>}
        </section>
      </main>
    </>
  );
}
