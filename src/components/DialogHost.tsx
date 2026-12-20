import { useEffect } from "react";
import Conny from "../mascot/Conny";
import { closeDialog, useDialog } from "../engine/dialog";

export default function DialogHost() {
  const d = useDialog();
  useEffect(() => {
    if (!d) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && closeDialog();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [d]);
  if (!d) return null;
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={d.title} onClick={closeDialog}>
      <div className="modal dialog" onClick={(e) => e.stopPropagation()}>
        <Conny emotion={d.emotion ?? "curious"} size={104} />
        <h2 className="modal-title">{d.title}</h2>
        <p className="muted dialog-body">{d.body}</p>
        <div className="modal-actions">
          {d.actions.map((a, i) => (
            <button
              key={i}
              className={`btn${a.kind === "primary" ? " primary" : a.kind === "danger" ? " danger" : ""}`}
              onClick={() => { closeDialog(); a.run?.(); }}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
