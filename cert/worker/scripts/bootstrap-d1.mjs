// Finds the D1 database called "concode-cert" (creating it if missing) and writes its id into wrangler.toml.
// Used by the deploy workflow so nobody has to copy ids around. It edits wrangler.toml in the checkout only.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const NAME = "concode-cert";
const wrangler = (args) => execFileSync("npx", ["wrangler", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

function listDatabases() {
  const out = wrangler(["d1", "list", "--json"]);
  const json = out.slice(out.indexOf("["), out.lastIndexOf("]") + 1);
  return JSON.parse(json);
}
const findId = () => {
  const hit = listDatabases().find((d) => d.name === NAME);
  return hit ? (hit.uuid ?? hit.id) : undefined;
};

let id = findId();
if (!id) {
  console.log(`Creating D1 database ${NAME}`);
  wrangler(["d1", "create", NAME]);
  id = findId();
}
if (!id) { console.error("Could not find or create the D1 database."); process.exit(1); }

const toml = readFileSync("wrangler.toml", "utf8");
const line = /database_id\s*=\s*"[^"]*"/;
if (!line.test(toml)) { console.error("wrangler.toml has no database_id line."); process.exit(1); }
const updated = toml.replace(line, `database_id = "${id}"`);
if (!updated.includes(`database_id = "${id}"`)) { console.error("Could not write the database id."); process.exit(1); }
writeFileSync("wrangler.toml", updated);
console.log(`D1 database ${NAME} is ${id}`);
