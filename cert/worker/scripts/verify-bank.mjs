// Checks a question bank file: shape, duplicates, and (for "output" questions) runs the code in Python
// and confirms the marked correct answer is what the program really prints.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const file = process.argv[2];
if (!file) { console.error("usage: node scripts/verify-bank.mjs <bank.json>"); process.exit(2); }
const bank = JSON.parse(readFileSync(file, "utf8"));
const errors = [];
const ids = new Set();
const EMOJI = /\p{Extended_Pictographic}/u;

for (const q of bank) {
  const where = q.id ?? "(no id)";
  const bad = (m) => errors.push(`${where}: ${m}`);
  if (!q.id || ids.has(q.id)) bad("missing or duplicate id");
  ids.add(q.id);
  for (const k of ["topic", "qtype", "stem", "correct"]) if (typeof q[k] !== "string" || !q[k]) bad(`missing ${k}`);
  if (!["concept", "output", "gapfill"].includes(q.qtype)) bad("qtype must be concept, output or gapfill");
  if (!Array.isArray(q.distractors) || q.distractors.length < 2) bad("needs 2 or more distractors");
  else {
    const all = [q.correct, ...q.distractors];
    if (new Set(all).size !== all.length) bad("options must all be different");
  }
  if (!Number.isInteger(q.timer_seconds) || q.timer_seconds < 10 || q.timer_seconds > 120) bad("timer_seconds must be 10 to 120");
  if (EMOJI.test(JSON.stringify(q))) bad("contains an emoji");
  if (q.qtype === "output") {
    if (!q.code) { bad("output question needs code"); continue; }
    const r = spawnSync("python3", ["-c", q.code], { encoding: "utf8", timeout: 5000 });
    if (r.status !== 0) bad(`code failed: ${r.stderr.trim().split("\n").pop()}`);
    else if (r.stdout.trim() !== q.correct.trim()) bad(`prints ${JSON.stringify(r.stdout.trim())} but correct is ${JSON.stringify(q.correct)}`);
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`Bank OK: ${bank.length} questions`);
