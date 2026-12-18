# Concode

A code-learning platform in the spirit of Duolingo and Mimo. Short lessons, instant feedback, and Conny the fox cheering you on.

```bash
npm install
npm run dev        # start the app
npm run validate   # check content files
npm run mascot     # redraw Conny's emotion SVGs
npm run build
```

- Content lives in `content/` as JSON: [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md)
- Content shape: [docs/CONTENT_FORMAT.md](docs/CONTENT_FORMAT.md)
- Mascot: [docs/MASCOT.md](docs/MASCOT.md)
- Deploying: [docs/DEPLOY.md](docs/DEPLOY.md)

## Style rules

- No emoji anywhere (app, content, docs). Use the built-in SVG icons in `src/components/Icon.tsx`.
- Teach as if the learner knows nothing. Explain every new word before using it, walk through code step by step, and never assume earlier knowledge beyond what a previous lesson taught.
- Keep it bright, chunky and friendly for kids. Colours and radii live at the top of the polish block in `src/styles.css`.
