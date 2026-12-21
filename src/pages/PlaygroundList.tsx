import { useState } from "react";
import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import Icon from "../components/Icon";
import { fromJson, readPicked } from "../engine/transfer";
import { createEnv, deleteEnv, updateEnv, templatesFor, useEnvs } from "../engine/playground";
import { confirmDialog } from "../engine/dialog";
import { askEnv } from "../engine/shop";
import { envAllowance, useProgress } from "../engine/progress";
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
  const limit = envAllowance(useProgress());
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [tpl, setTpl] = useState("hello");
  const showForm = creating || envs.length === 0;

  // The button is always there. If every slot is used, Conny explains instead of the form opening.
  const wantNew = () => {
    if (all.length >= limit) askEnv({ full: true, onBought: () => setCreating(true) });
    else setCreating(true);
  };

  const create = () => {
    const id = createEnv(name, tpl, lang);
    if (id) go("playground", lang, id);
    else askEnv({ full: true });
  };

  const importProject = async (file?: File) => {
    if (!file) return;
    const p = fromJson((await readPicked(file)) ?? "");
    if (!p) return window.alert("That is not an exported Concode project.");
    const id = createEnv(p.name, "blank", lang);
    if (!id) return askEnv({ full: true });
    updateEnv(id, { code: p.code, files: p.files });
    go("playground", lang, id);
  };

  const remove = (id: string, label: string) =>
    confirmDialog({
      title: `Delete "${label}"?`,
      body: "The code in it will be gone for good. This cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
      emotion: "oops",
      cancelLabel: "Keep it",
      onConfirm: () => deleteEnv(id),
    });

  return (
    <>
      <TopBar back={{ to: href("playground"), label: "Playground" }} />
      <main className="page">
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
        ) : (
          <>
            <section className="hero pg-hero">
              <Conny emotion="excited" size={96} />
              <div className="hero-text">
                <div className="bubble">Write real {info?.name ?? "code"} and run it right here. No setup, and it works offline.</div>
              </div>
            </section>

            <button className="btn primary pg-add" onClick={wantNew}>
              <Icon name="code" size={22} /> New environment
            </button>

            <label className="link-btn">
              Import a project
              <input type="file" accept=".json,application/json" hidden onChange={(e) => (void importProject(e.target.files?.[0]), (e.target.value = ""))} />
            </label>

            <p className="muted small pg-count">{all.length} of {limit} environments used</p>
            <h2 className="panel-title pg-title">Your environments</h2>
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
                  <button className="pg-del" aria-label={`Delete ${e.name}`} onClick={() => remove(e.id, e.name)}><Icon name="close" size={18} /></button>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
