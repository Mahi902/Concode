# Content format

## `course.json`

```json
{
  "title": "Python",
  "description": "Start from zero.",
  "icon": "code",
  "color": "#3776AB",
  "order": 1
}
```

`order` is optional (lower shows first).

## Lesson file (`01-hello.json`)

```json
{
  "title": "Hello, world",
  "description": "optional",
  "icon": "star",
  "xp": 20,
  "steps": [ ... ]
}
```

`icon` and `xp` are optional. A lesson is an ordered list of **steps**.

Lessons unlock one by one in file-name order: a lesson only appears (and only opens) once every lesson above it is finished.

## Step types

Every scored step may also have `"explanation"` (shown after answering) and `"code"` (a code block shown with the prompt).

| type        | fields                                                    |
|-------------|-----------------------------------------------------------|
| `info`      | `body`, optional `title`, `code`. Not scored.             |
| `mcq`       | `prompt`, `options: string[]`, `answer: number` (index)   |
| `truefalse` | `prompt`, `answer: boolean`                               |
| `fill`      | `prompt`, `answers: string[]`, optional `caseSensitive`; mark the blank with `___` in `code` |
| `order`     | `prompt`, `tokens: string[]` (correct order), optional `distractors: string[]` |

The canonical definitions are in `src/types.ts`. A full working example is `content/courses/_template/01-example-lesson.json`.

## Icons

`icon` is a built-in icon name or 1-2 letters of plain text (for example `"Py"`). **Emoji are not allowed** and `npm run validate` fails on them.

Built-in names: flame, bolt, check, close, back, star, code, puzzle, flask, book, rocket, trophy, globe. Add more in `src/components/Icon.tsx`.
