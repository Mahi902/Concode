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
      <TopBar />
      <main className="page">
        <section className="hero pg-hero">
          <Conny emotion="excited" size={96} />
          <div className="hero-text">
            <div className="bubble">Pick a playground, make an environment, and try your own code.</div>
          </div>
        </section>

        <h2 className="panel-title pg-title">Choose a playground</h2>
        <div className="box-grid">
          {PLAYGROUNDS.map((p, i) => {
            const n = envs.filter((e) => e.lang === p.id).length;
            return (
              <a key={p.id} className="box" href={href("playground", p.id)} style={{ ["--i" as string]: i }}>
                <span className="course-icon" style={{ background: p.color, color: "#fff", width: 76, height: 76 }}><Icon name={p.icon} size={38} /></span>
                <strong>{p.name}</strong>
                <small>{n === 0 ? "No environments yet" : `${n} ${n === 1 ? "environment" : "environments"}`}</small>
              </a>
            );
          })}
        </div>
      </main>
    </>
  );
}
