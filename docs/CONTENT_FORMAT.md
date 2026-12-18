# Content format

## `course.json`

```json
{
  "title": "Python",
  "description": "Start from zero.",
  "icon": "🐍",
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
  "icon": "👋",
  "xp": 20,
  "steps": [ ... ]
}
```

`icon` and `xp` are optional. A lesson is an ordered list of **steps**.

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
