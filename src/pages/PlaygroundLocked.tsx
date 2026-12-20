import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import Icon from "../components/Icon";
import { askPlayground } from "../engine/shop";
import { FREE_ENVS, PRICES, balance, useProgress } from "../engine/progress";
import { href } from "../router";

/** Shown instead of the Playground until it is bought with XP. */
export default function PlaygroundLocked() {
  const p = useProgress();
  const bal = balance(p);
  const pct = Math.min(100, Math.round((bal / PRICES.playground) * 100));
  const can = bal >= PRICES.playground;

  return (
    <>
      <TopBar />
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
          <button className="btn primary" onClick={askPlayground}><Icon name="bolt" size={18} /> Unlock for {PRICES.playground} XP</button>
          {!can && <a className="btn" href={href()}>Go earn XP</a>}
        </section>
      </main>
    </>
  );
}
