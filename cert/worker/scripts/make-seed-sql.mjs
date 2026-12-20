// Turns a bank JSON file into SQL for `wrangler d1 execute --file`. Prints to stdout.
import { readFileSync } from "node:fs";

const bank = JSON.parse(readFileSync(process.argv[2], "utf8"));
const esc = (s) => `'${String(s).replaceAll("'", "''")}'`;
const lines = bank.map((q) =>
  `INSERT OR REPLACE INTO questions (id, topic, difficulty, qtype, stem, code, correct, distractors, timer_seconds, active) VALUES (` +
  [esc(q.id), esc(q.topic), q.difficulty ?? 2, esc(q.qtype), esc(q.stem), q.code ? esc(q.code) : "NULL", esc(q.correct),
   esc(JSON.stringify(q.distractors)), q.timer_seconds ?? 30, q.active === false ? 0 : 1].join(", ") + `);`);
console.log(lines.join("\n"));
