# Folder structure

```
Concode/
├── content/                    ← ALL learning material lives here (JSON only)
│   └── courses/
│       ├── _template/          ← copy me to start a course (folders starting with "_" only show in dev)
│       │   ├── course.json
│       │   └── 01-example-lesson.json
│       └── python/             ← one folder per course (folder name = course id)
│           ├── course.json     ← title, description, icon, color, order
│           ├── 01-hello.json   ← one file per lesson, sorted by file name
│           └── 02-variables.json
├── docs/                       ← you are here
├── scripts/
│   └── validate-content.mjs    ← `npm run validate` checks every JSON file
├── src/                        ← the app (no content in here)
│   ├── content/loader.ts       ← auto-discovers /content, no registration needed
│   ├── engine/                 ← lesson session logic + saved progress
│   ├── components/steps/       ← one component per step type + registry.tsx
│   ├── mascot/                 ← Conny the fox
│   ├── pages/                  ← Home, Course, Lesson, Mascot gallery
│   ├── types.ts                ← the content schema (source of truth)
│   └── styles.css
└── index.html
```

## Rules

- **Add a course** → make `content/courses/<id>/` with a `course.json`. It appears automatically.
- **Add a lesson** → drop `<nn>-<name>.json` in that course folder. Order = file name order, so prefix with numbers (`01-`, `02-`, ...).
- **No code changes** are needed for new courses or lessons.
- A folder or file's name is its ID and is used to store progress. Renaming a lesson resets its saved progress.
- Run `npm run validate` before pushing content.

See [CONTENT_FORMAT.md](./CONTENT_FORMAT.md) for the JSON shape and [ADDING_STEP_TYPES.md](./ADDING_STEP_TYPES.md) for new kinds of questions.
