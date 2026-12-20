import Icon from "./Icon";
import { FREE_ENVS, PRICES, envAllowance, useProgress } from "../engine/progress";
import { useEnvs } from "../engine/playground";
import { askEnv, askPlayground, askShield } from "../engine/shop";

/** The shop in the Inventory: streak protection, the Playground, and extra environments. */
export default function Store() {
  const p = useProgress();
  const envs = useEnvs();
  const limit = envAllowance(p);

  const price = (xp: number) => <><Icon name="bolt" size={16} /> {xp} XP</>;

  return (
    <section className="store" aria-label="Store">
      <p className="muted small">Spending XP never lowers your level, and badges you have earned stay yours.</p>

      <article className="store-item">
        <span className="store-icon shield"><Icon name="shield" size={28} /></span>
        <div className="store-text">
          <strong>Streak protection</strong>
          <span>Covers one missed day so your streak survives. You have {p.shields}. One purchase a week.</span>
        </div>
        <button className="btn primary buy" onClick={askShield}>{price(PRICES.shield)}</button>
      </article>

      <article className="store-item">
        <span className="store-icon play"><Icon name={p.playground ? "code" : "lock"} size={28} /></span>
        <div className="store-text">
          <strong>Playground</strong>
          <span>{p.playground ? `Unlocked forever. ${envs.length} of ${limit} environments used.` : `Unlock it forever, with ${FREE_ENVS} environments included.`}</span>
        </div>
        {p.playground ? (
          <span className="store-owned"><Icon name="check" size={16} /> Owned</span>
        ) : (
          <button className="btn primary buy" onClick={askPlayground}>{price(PRICES.playground)}</button>
        )}
      </article>

      <article className="store-item">
        <span className="store-icon env"><Icon name="puzzle" size={28} /></span>
        <div className="store-text">
          <strong>Extra environment</strong>
          <span>{p.playground ? `One more place for your programs. You have room for ${limit}.` : "Unlock the Playground first."}</span>
        </div>
        <button className="btn primary buy" onClick={() => askEnv()}>{price(PRICES.env)}</button>
      </article>
    </section>
  );
}
