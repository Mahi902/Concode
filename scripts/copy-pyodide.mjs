// Copies the Python-in-the-browser runtime (Pyodide) into public/pyodide so it is bundled with the
// app and the Playground works offline. Runs automatically before `dev` and `build`.
import { cpSync, mkdirSync, existsSync } from "node:fs";

const from = "node_modules/pyodide";
const to = "public/pyodide";
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

if (!existsSync(from)) {
  console.error("pyodide is not installed. Run `npm install` first.");
  process.exit(1);
}
mkdirSync(to, { recursive: true });
for (const f of files) cpSync(`${from}/${f}`, `${to}/${f}`);
console.log(`Copied Pyodide (${files.length} files) to ${to}`);
