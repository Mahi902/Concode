import { useState } from "react";
import Icon from "./Icon";
import BuyButton from "./BuyButton";
import {
  FREE_ENVS, MAX_ENVS, PRICES, balance, buyEnv, buyPlayground, buyShield, envAllowance, shieldWait, useProgress,
  type BuyResult,
} from "../engine/progress";
import { useEnvs } from "../engine/playground";

const WORDS: Record<BuyResult, string> = {
  ok: "",
  poor: "Not enough XP yet. Finish a lesson to earn more.",
  wait: "You can only buy one streak protection a week.",
  owned: "You already have that.",
  locked: "Unlock the Playground first.",
  max: "You have the most environments there can be.",
};

/** The shop in the Inventory: streak protection, the Playground, and extra environments. */
export default function Store() {
  const p = useProgress();
  const envs = useEnvs();
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const bal = balance(p);
  const wait = shieldWait(p);
  const limit = envAllowance(p);

  const run = (buy: () => BuyResult, thanks: string) => {
    const r = buy();
    setNote(r === "ok" ? { good: true, text: thanks } : { good: false, text: WORDS[r] });
  };

  return (
    <section className="store" aria-label="Store">
      <div className="store-head">
        <h2 className="panel-title">Spend your XP</h2>
        <span className="store-bal"><Icon name="bolt" size={18} /> {bal} XP to spend</span>
      </div>
      <p className="muted small">Spending XP never lowers your level, and badges you have earned stay yours.</p>

      <article className="store-item">
        <span className="store-icon shield"><Icon name="shield" size={28} /></span>
        <div className="store-text">
          <strong>Streak protection</strong>
          <span>Covers one missed day so your streak survives. You have {p.shields}. One purchase a week.</span>
        </div>
        <BuyButton
          cost={PRICES.shield}
          disabledText={wait > 0 ? `In ${wait} ${wait === 1 ? "day" : "days"}` : bal < PRICES.shield ? `Need ${PRICES.shield} XP` : undefined}
          onBuy={() => run(buyShield, "Streak protection added. It shows next to your streak.")}
        />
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
          <BuyButton
            cost={PRICES.playground}
            disabledText={bal < PRICES.playground ? `Need ${PRICES.playground} XP` : undefined}
            onBuy={() => run(buyPlayground, `Playground unlocked with ${FREE_ENVS} environments.`)}
          />
        )}
      </article>

      <article className="store-item">
        <span className="store-icon env"><Icon name="puzzle" size={28} /></span>
        <div className="store-text">
          <strong>Extra environment</strong>
          <span>{p.playground ? `One more place for your programs. You have room for ${limit}.` : "Unlock the Playground first."}</span>
        </div>
        <BuyButton
          cost={PRICES.env}
          disabledText={!p.playground ? "Locked" : limit >= MAX_ENVS ? "Maximum" : bal < PRICES.env ? `Need ${PRICES.env} XP` : undefined}
          onBuy={() => run(buyEnv, "Extra environment added.")}
        />
      </article>

      {note && <p className={`panel-note ${note.good ? "good" : "bad"}`} role="status">{note.text}</p>}
    </section>
  );
}
