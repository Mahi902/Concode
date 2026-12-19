import TopBar from "../components/TopBar";
import Conny from "../mascot/Conny";
import Icon from "../components/Icon";
import { PLAYGROUNDS } from "../engine/playgrounds";
import { useEnvs } from "../engine/playground";
import { href } from "../router";

/** Step one: choose which playground to open. Python is the only one for now. */
export default function PlaygroundPicker() {
  const envs = useEnvs();
  return (
    <>
      <TopBar back={{ to: href(), label: "Home" }} />
      <main className="page">
        <section className="hero pg-hero">
          <Conny emotion="excited" size={96} />
          <div className="hero-text">
            <div className="greet">Playground</div>
            <div className="bubble">Pick a playground, make an environment, and try your own code.</div>
          </div>
        </section>

        <h2 className="panel-title pg-title">Choose a playground</h2>
        <div className="pg-list">
          {PLAYGROUNDS.map((p, i) => {
            const n = envs.filter((e) => e.lang === p.id).length;
            return (
              <a key={p.id} className="pg-card pg-pick" href={href("playground", p.id)} style={{ ["--i" as string]: i }}>
                <span className="pg-icon" style={{ background: p.color }}><Icon name={p.icon} size={26} /></span>
                <span className="pg-text">
                  <strong>{p.name}</strong>
                  <small>{p.blurb}</small>
                  <small>{n === 0 ? "No environments yet" : `${n} ${n === 1 ? "environment" : "environments"}`}</small>
                </span>
              </a>
            );
          })}
        </div>
      </main>
    </>
  );
}
