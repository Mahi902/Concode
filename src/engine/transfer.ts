import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { cleanPath, MAIN } from "../components/FilePanel";

export interface Project {
  name: string;
  code: string;
  files: Record<string, string>;
}

const MAX_SIZE = 1_000_000;
const WEB_APP = "https://mahi902.github.io/Concode/app/";

export const toJson = (p: Project) => JSON.stringify({ concode: 1, name: p.name, code: p.code, files: p.files }, null, 1);

/** Reads an exported project. Returns null when the text is not one. */
export function fromJson(text: string): Project | null {
  try {
    const d = JSON.parse(text);
    if (d?.concode !== 1 || typeof d.code !== "string") return null;
    const files: Record<string, string> = {};
    for (const [k, v] of Object.entries(d.files ?? {})) {
      const path = cleanPath(k);
      if (path && path !== MAIN && typeof v === "string") files[path] = v;
    }
    return { name: String(d.name ?? "").slice(0, 30), code: d.code, files };
  } catch {
    return null;
  }
}

/** Saves a text file: the share sheet in the Android app, a download on the web. */
export async function saveFile(name: string, text: string) {
  const safe = name.replace(/[^\w. -]/g, "_");
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: safe, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: safe, files: [uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = safe;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readPicked(file: File) {
  if (file.size > MAX_SIZE) return null;
  const text = await file.text();
  return text.includes("\u0000") ? null : text;
}

/** A link that carries the whole project in the address, so no server is needed. */
export function shareLink(p: Project) {
  const bytes = new TextEncoder().encode(toJson(p));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  const data = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${WEB_APP}#/playground/shared/${data}`;
}

export function fromLink(data: string) {
  try {
    const bin = atob(data.replace(/-/g, "+").replace(/_/g, "/"));
    return fromJson(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

/** Returns a message to show, or "" when the system share sheet handled it. */
export async function shareProject(p: Project) {
  const url = shareLink(p);
  if (url.length > 30_000) return "This project is too big for a link. Use Export project instead.";
  try {
    if (Capacitor.isNativePlatform()) await Share.share({ title: p.name, url });
    else if (navigator.share) await navigator.share({ title: p.name, url });
    else {
      await navigator.clipboard.writeText(url);
      return "Link copied.";
    }
    return "";
  } catch (e) {
    return (e as Error).name === "AbortError" || /cancel/i.test((e as Error).message) ? "" : "Could not share here.";
  }
}
