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

`icon`, `unit` and `xp` are optional. `unit` puts a banner with that title above the lesson on the roadmap, starting a new section. A lesson is an ordered list of **steps**.

Lessons unlock one by one in file-name order: the course screen is a roadmap that shows every lesson, and a lesson stays locked until every lesson above it is finished.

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

A course can also have an optional `"logo"`, the picture shown on its box and page. Use the name of a built-in dotted logo (for example `"python"`), or the path of an image inside `public/` (for example `"logos/my-course.png"`). To add a new built-in logo, add a row in `src/components/CourseLogo.tsx`. With no `logo`, the `icon` on a coloured tile is used.

Built-in names: flame, bolt, check, close, back, star, code, puzzle, flask, book, rocket, trophy, globe. Add more in `src/components/Icon.tsx`.
