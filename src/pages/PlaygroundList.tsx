import { useState } from "react";
import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import Icon from "../components/Icon";
import { createEnv, deleteEnv, templatesFor, useEnvs } from "../engine/playground";
import BuyButton from "../components/BuyButton";
import { MAX_ENVS, PRICES, balance, buyEnv, envAllowance, useProgress } from "../engine/progress";
import { playgroundById } from "../engine/playgrounds";
import { go, href } from "../router";

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.round(h / 24);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

export default function PlaygroundList({ lang }: { lang: string }) {
  const all = useEnvs();
  const info = playgroundById(lang);
  const envs = all.filter((e) => e.lang === lang);
  const prog = useProgress();
  const limit = envAllowance(prog);
  const bal = balance(prog);
  const full = all.length >= limit;
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [tpl, setTpl] = useState("hello");
  const [confirm, setConfirm] = useState<string | null>(null);
  const showForm = !full && (creating || envs.length === 0);

  const create = () => {
    const id = createEnv(name, tpl, lang);
    if (id) go("playground", lang, id);
    // null means the limit was reached; the page then shows the limit message instead of the form.
  };

  return (
    <>
      <TopBar back={{ to: href("playground"), label: "Playground" }} />
      <main className="page">
        <section className="hero pg-hero">
          <Conny emotion="excited" size={96} />
          <div className="hero-text">
            <div className="greet">{info?.name ?? "Playground"} playground</div>
            <div className="bubble">Write real {info?.name ?? "code"} and run it right here. No setup, and it works offline.</div>
          </div>
        </section>

        {showForm ? (
          <section className="panel pg-new">
            <h2 className="panel-title">New environment</h2>
            <label className="field">
              <span>Name</span>
              <input className="fill-input" value={name} maxLength={30} placeholder="My program" onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="field">
              <span>Start from</span>
              <div className="tpl-grid" role="radiogroup" aria-label="Starting point">
                {templatesFor(lang).map((t) => (
                  <button key={t.id} role="radio" aria-checked={tpl === t.id} className={`tpl ${tpl === t.id ? "on" : ""}`} onClick={() => setTpl(t.id)}>
                    <strong>{t.label}</strong>
                    <small>{t.blurb}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="panel-row">
              {envs.length > 0 && <button className="btn" onClick={() => setCreating(false)}>Cancel</button>}
              <button className="btn primary" onClick={create}>Create and open</button>
            </div>
          </section>
        ) : full ? (
          <div className="pg-limit" role="alert">
            <strong>All {limit} environments are in use</strong>
            <p>Delete one to make room, or buy another for {PRICES.env} XP. You have {bal} XP.</p>
            {limit < MAX_ENVS && (
              <BuyButton cost={PRICES.env} disabledText={bal < PRICES.env ? `Need ${PRICES.env} XP` : undefined} onBuy={() => buyEnv()} />
            )}
          </div>
        ) : (
          <button className="btn primary pg-add" onClick={() => setCreating(true)}>
            <Icon name="code" size={22} /> New environment
          </button>
        )}

        <p className="muted small pg-count">{all.length} of {limit} environments used</p>
        {envs.length > 0 && <h2 className="panel-title pg-title">Your environments</h2>}
        <div className="pg-list">
          {envs.map((e, i) => (
            <article key={e.id} className="pg-card" style={{ ["--i" as string]: i }}>
              <a className="pg-open" href={href("playground", lang, e.id)}>
                <span className="pg-icon"><Icon name="code" size={26} /></span>
                <span className="pg-text">
                  <strong>{e.name}</strong>
                  <code>{e.code.split("\n").find((l) => l.trim() && !l.trim().startsWith("#")) ?? "Empty"}</code>
                  <small>Edited {ago(e.updated)}</small>
                </span>
              </a>
              {confirm === e.id ? (
                <span className="pg-confirm">
                  <button className="btn" onClick={() => setConfirm(null)}>Keep</button>
                  <button className="btn danger" onClick={() => (deleteEnv(e.id), setConfirm(null))}>Delete</button>
                </span>
              ) : (
                <button className="pg-del" aria-label={`Delete ${e.name}`} onClick={() => setConfirm(e.id)}><Icon name="close" size={18} /></button>
              )}
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
