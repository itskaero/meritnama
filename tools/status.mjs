// Writes status.json, which index.html shows as "Site status".
//
// The members' site is private, so GitHub Pages cannot check it. Run this from a
// machine that can reach the site, then commit and push status.json.
//
//   MN_HEALTH_URL=<health address> node tools/status.mjs          check and write
//   node tools/status.mjs maintenance "Back by 10 pm"              set by hand
//   node tools/status.mjs up | down | degraded [note]              set by hand
//
// The health address is never written into this repo.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const STATES = ["up", "degraded", "down", "maintenance"];
const out = fileURLToPath(new URL("../status.json", import.meta.url));
const [given, ...words] = process.argv.slice(2);

async function check(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (res.ok) return "up";
    return res.status === 503 ? "degraded" : "down";
  } catch {
    return "down";
  }
}

let state, note = words.join(" ").trim();
if (given) {
  if (!STATES.includes(given)) { console.error(`State must be one of: ${STATES.join(", ")}`); process.exit(1); }
  state = given;
} else {
  const url = process.env.MN_HEALTH_URL;
  if (!url) { console.error("Set MN_HEALTH_URL, or give a state by hand."); process.exit(1); }
  state = await check(url);
}

const status = { state, checked: new Date().toISOString(), ...(note ? { note } : {}) };
writeFileSync(out, JSON.stringify(status, null, 2) + "\n");
console.log(`status.json: ${state}${note ? ` (${note})` : ""}`);
