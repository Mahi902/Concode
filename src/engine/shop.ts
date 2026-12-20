import { confirmDialog, notice } from "./dialog";
import { MAX_ENVS, PRICES, balance, buyEnv, buyPlayground, buyShield, envAllowance, getProgress, shieldWait, type BuyResult } from "./progress";

const WORDS: Record<BuyResult, string> = {
  ok: "",
  poor: "You do not have enough XP for that right now.",
  wait: "You can only buy one streak protection a week.",
  owned: "You already have that.",
  locked: "Unlock the Playground first.",
  max: "You already have the most environments there can be.",
};
const report = (r: BuyResult) => { if (r !== "ok") notice("That did not work", WORDS[r], "oops"); };
const short = (cost: number, bal: number) => `It costs ${cost} XP and you have ${bal}. Finish a lesson to earn more.`;

export function askShield() {
  const p = getProgress();
  const bal = balance(p);
  const wait = shieldWait(p);
  if (wait > 0) return notice("One a week", `You can buy one streak protection each week. The next one is ready in ${wait} ${wait === 1 ? "day" : "days"}.`, "curious");
  if (bal < PRICES.shield) return notice("Not enough XP yet", `Streak protection needs ${PRICES.shield} XP. You have ${bal}. Finish a lesson to earn more.`, "oops");
  confirmDialog({
    title: "Buy streak protection?",
    body: `It covers one missed day so your streak survives. It costs ${PRICES.shield} XP, and you will have ${bal - PRICES.shield} left.`,
    confirmLabel: `Buy for ${PRICES.shield} XP`,
    emotion: "happy",
    onConfirm: () => report(buyShield()),
  });
}

export function askPlayground() {
  const p = getProgress();
  const bal = balance(p);
  if (p.playground) return notice("Already yours", "The Playground is unlocked forever.", "happy");
  if (bal < PRICES.playground) return notice("Not enough XP yet", `The Playground ${short(PRICES.playground, bal).toLowerCase().replace("it costs", "costs")}`, "oops");
  confirmDialog({
    title: "Unlock the Playground?",
    body: `It is yours forever and comes with 5 environments. It costs ${PRICES.playground} XP, and you will have ${bal - PRICES.playground} left.`,
    confirmLabel: `Unlock for ${PRICES.playground} XP`,
    emotion: "excited",
    onConfirm: () => report(buyPlayground()),
  });
}

/** Buy one more environment. `full` is true when you tried to make one but every slot is in use. */
export function askEnv(o: { full?: boolean; onBought?: () => void } = {}) {
  const p = getProgress();
  const bal = balance(p);
  const limit = envAllowance(p);
  if (!p.playground) return notice("Playground is locked", "Unlock the Playground first, then you can buy more environments.", "curious");
  const lead = o.full ? `All ${limit} of your environments are in use. ` : "";
  if (limit >= MAX_ENVS)
    return notice(o.full ? "Your environments are full" : "That is the maximum", `${lead}You have the most environments there can be${o.full ? ", so delete one to make room." : "."}`, "oops");
  if (bal < PRICES.env)
    return notice(
      o.full ? "Your environments are full" : "Not enough XP yet",
      `${lead}${o.full ? "Delete one to make room, or earn " : "You need "}${PRICES.env} XP to buy another${o.full ? "" : ""}. You have ${bal}.`,
      "oops",
    );
  confirmDialog({
    title: o.full ? "Your environments are full" : "Buy an extra environment?",
    body: `${lead}${o.full ? "Delete one to make room, or buy another" : "It adds one more place for your programs"} for ${PRICES.env} XP. You have ${bal}.`,
    confirmLabel: `Buy for ${PRICES.env} XP`,
    cancelLabel: o.full ? "Not now" : "Cancel",
    emotion: o.full ? "oops" : "happy",
    onConfirm: () => { const r = buyEnv(); if (r === "ok") o.onBought?.(); else report(r); },
  });
}
