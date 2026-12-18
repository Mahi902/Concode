# Deploying to GitHub Pages

The site is fully static: build with `npm run build`, publish `dist/`.

## One-time setup

1. Repo → Settings → Pages → Source: **GitHub Actions**.
2. Create `.github/workflows/deploy.yml` in the repo (via the GitHub web UI or a token with the `workflow` scope) with the contents of [`deploy.yml.txt`](./deploy.yml.txt).

After that, every push to `main` builds and deploys to `https://<user>.github.io/Concode/`. CI runs `npm run validate` first, so a broken lesson file fails the deploy instead of shipping.

## Why it works on a sub-path with no server

- `vite.config.ts` uses `base: "./"`, so assets load from any path.
- Routing uses the URL hash (`#/course/python`), so refreshes never hit a missing page.
- Mascot images load via `import.meta.env.BASE_URL`.
- Progress is saved in the browser's `localStorage` (per device, no backend).
