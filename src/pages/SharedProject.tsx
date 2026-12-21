import TopBar from "../components/TopBar";
import { createEnv, updateEnv, useEnvs } from "../engine/playground";
import { fromLink } from "../engine/transfer";
import { askEnv } from "../engine/shop";
import { envAllowance, useProgress } from "../engine/progress";
import { go, href } from "../router";

/** What a share link opens. Nothing is saved or run until you choose to add it. */
export default function SharedProject({ data }: { data: string }) {
  const project = fromLink(data);
  const full = useEnvs().length >= envAllowance(useProgress());
  const add = () => {
    if (!project) return;
    const id = createEnv(project.name, "blank", "python");
    if (!id) return askEnv({ full: true });
    updateEnv(id, { code: project.code, files: project.files });
    go("playground", "python", id);
  };
  return (
    <>
      <TopBar back={{ to: href("playground"), label: "Playground" }} />
      <main className="page">
        <section className="panel">
          {project ? (
            <>
              <h2 className="panel-title">{project.name || "Shared program"}</h2>
              <p>Someone shared this with you. Read the code before you run it.</p>
              <pre className="console shared-code">{project.code}</pre>
              {Object.keys(project.files).length > 0 && <p className="muted small">Also includes: {Object.keys(project.files).join(", ")}</p>}
              <button className="btn primary" onClick={add}>{full ? "No free slot" : "Add to my Playground"}</button>
            </>
          ) : (
            <p>This link is broken or incomplete.</p>
          )}
        </section>
      </main>
    </>
  );
}
