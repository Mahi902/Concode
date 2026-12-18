// Checks every course/lesson JSON in /content. Run: npm run validate
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../content/courses", import.meta.url).pathname;
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const EMOJI = /\p{Extended_Pictographic}/u;
const read = (p) => {
  try {
    const text = readFileSync(p, "utf8");
    if (EMOJI.test(text)) err(p, "contains an emoji (not allowed)");
    return JSON.parse(text);
  }
  catch (e) { err(p, `invalid JSON (${e.message})`); return null; }
};

function checkStep(where, s) {
  const need = (cond, msg) => cond || err(where, msg);
  switch (s?.type) {
    case "info": need(typeof s.body === "string", "info needs body"); break;
    case "mcq":
      need(typeof s.prompt === "string", "mcq needs prompt");
      need(Array.isArray(s.options) && s.options.length >= 2, "mcq needs 2+ options");
      need(Number.isInteger(s.answer) && s.answer >= 0 && s.answer < (s.options?.length ?? 0), "mcq answer must be a valid option index");
      break;
    case "truefalse":
      need(typeof s.prompt === "string", "truefalse needs prompt");
      need(typeof s.answer === "boolean", "truefalse answer must be true/false");
      break;
    case "fill":
      need(typeof s.prompt === "string", "fill needs prompt");
      need(Array.isArray(s.answers) && s.answers.length > 0, "fill needs answers[]");
      break;
    case "order":
      need(typeof s.prompt === "string", "order needs prompt");
      need(Array.isArray(s.tokens) && s.tokens.length >= 2, "order needs 2+ tokens");
      break;
    default: err(where, `unknown step type "${s?.type}"`);
  }
}

for (const course of readdirSync(root)) {
  const dir = join(root, course);
  if (!statSync(dir).isDirectory()) continue;
  const meta = read(join(dir, "course.json"));
  if (meta) for (const k of ["title", "description", "icon", "color"])
    if (typeof meta[k] !== "string") err(`${course}/course.json`, `missing "${k}"`);
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "course.json")) {
    const lesson = read(join(dir, f));
    if (!lesson) continue;
    const where = `${course}/${f}`;
    if (typeof lesson.title !== "string") err(where, 'missing "title"');
    if (!Array.isArray(lesson.steps) || !lesson.steps.length) { err(where, "needs steps[]"); continue; }
    lesson.steps.forEach((s, i) => checkStep(`${where} step ${i + 1}`, s));
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("Content OK");
