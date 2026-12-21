/** Build number of this app. The Android workflow sets it; it is 0 on the web. */
declare const __APP_BUILD__: number;
declare const __APP_RELEASE__: string;
/** The feature release, from package.json. It goes up with every update that is pushed. */
export const APP_RELEASE: string = __APP_RELEASE__;
export const APP_BUILD: number = __APP_BUILD__;
export const APP_VERSION = APP_BUILD > 0 ? `1.0.${APP_BUILD}` : "web";

const REPO = "Mahi902/Concode";
export const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`;

export type UpdateResult =
  | { kind: "latest"; build: number }
  | { kind: "available"; build: number; version: string; apkUrl: string }
  | { kind: "error"; message: string };

/** Looks at the newest GitHub release and compares its build number with this app's. */
export async function checkForUpdate(): Promise<UpdateResult> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (res.status === 404) return { kind: "latest", build: APP_BUILD };
    if (!res.ok) return { kind: "error", message: "Could not reach GitHub. Try again later." };
    const rel = await res.json();
    const build = Number(String(rel.tag_name ?? "").split(".").pop());
    const apk = (rel.assets ?? []).find((a: { name: string }) => a.name.endsWith(".apk"));
    if (!build || !apk) return { kind: "latest", build: APP_BUILD };
    if (build > APP_BUILD) {
      return { kind: "available", build, version: `1.0.${build}`, apkUrl: apk.browser_download_url };
    }
    return { kind: "latest", build: APP_BUILD };
  } catch {
    return { kind: "error", message: "No internet connection." };
  }
}
