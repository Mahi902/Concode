import Icon from "./Icon";

export const MAIN = "main.py";
export type Files = Record<string, string>; // path -> text. A path ending in "/" is an empty folder.

/** Tidies a typed path, or returns "" when it cannot be used. */
export function cleanPath(raw: string) {
  const folder = raw.trim().endsWith("/");
  const parts = raw.split("/").map((p) => p.trim()).filter(Boolean);
  if (!parts.length || parts.some((p) => p === "." || p === ".." || p.length > 60)) return "";
  return parts.join("/") + (folder ? "/" : "");
}

interface Props {
  files: Files;
  active: string;
  onOpen: (path: string) => void;
  onAdd: (path: string) => void;
  onDelete: (path: string) => void;
  onImport: (list: File[]) => void;
  onExportFile: () => void;
  onExportProject: () => void;
  onShare: () => void;
}

export default function FilePanel({ files, active, onOpen, onAdd, onDelete, onImport, onExportFile, onExportProject, onShare }: Props) {
  // Every file, plus every folder on the way to it.
  const all = new Set<string>([MAIN]);
  for (const path of Object.keys(files)) {
    const parts = path.split("/");
    for (let i = 1; i < parts.length; i++) all.add(parts.slice(0, i).join("/") + "/");
    all.add(path);
  }
  const rows = [...all].sort((a, b) => (a === MAIN ? -1 : b === MAIN ? 1 : a.localeCompare(b)));

  const ask = (folder: boolean) => {
    const raw = window.prompt(folder ? "Folder name" : "File name, like helper.py or data/scores.txt");
    if (!raw) return;
    const path = cleanPath(folder ? raw + "/" : raw);
    if (path && !all.has(path) && !all.has(path + "/") && !all.has(path.replace(/\/$/, ""))) onAdd(path);
    else window.alert("That name is taken or cannot be used.");
  };

  return (
    <div className="ide-files">
      <div className="ide-files-bar">
        <button className="link-btn" onClick={() => ask(false)}>+ File</button>
        <button className="link-btn" onClick={() => ask(true)}>+ Folder</button>
        <label className="link-btn">
          Import
          <input type="file" multiple hidden onChange={(e) => (onImport([...(e.target.files ?? [])]), (e.target.value = ""))} />
        </label>
        <button className="link-btn" onClick={onExportFile}>Export file</button>
        <button className="link-btn" onClick={onExportProject}>Export project</button>
        <button className="link-btn" onClick={onShare}>Share link</button>
      </div>
      {rows.map((p) => {
        const folder = p.endsWith("/");
        const parts = p.replace(/\/$/, "").split("/");
        const name = parts[parts.length - 1] + (folder ? "/" : "");
        return (
          <div key={p} className={`ide-file${p === active ? " on" : ""}`} style={{ paddingLeft: 8 + (parts.length - 1) * 16 }}>
            <button onClick={() => !folder && onOpen(p)}>{name}</button>
            {p !== MAIN && (
              <button aria-label={`Delete ${p}`} onClick={() => window.confirm(`Delete ${p}?`) && onDelete(p)}>
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
