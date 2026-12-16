// Adds one check of meritnama.online to the status log (run by .github/workflows/status-log.yml
// every 15 minutes). The log keeps daily counts for 90 days and the last 50 changes.
//   node tools/log-status.mjs <path to log.json>
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const SITE = "https://meritnama.online/api/health";
const file = process.argv[2];
if (!file) { console.error("Give the path to log.json"); process.exit(1); }

async function check() {
  try {
    const res = await fetch(SITE, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    if (body.status === "ok") return "up";
    if (body.status === "degraded") return "slow";
    return "down";
  } catch {
    return "down";
  }
}

const log = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
log.days ??= {};
log.events ??= [];
const now = new Date(), at = now.toISOString(), day = at.slice(0, 10);
const state = await check();

const d = (log.days[day] ??= { checks: 0, up: 0, slow: 0 });
d.checks += 1;
if (state === "up") d.up += 1;
if (state === "slow") d.slow += 1;

if (log.last?.state !== state) log.events.unshift({ at, state, ...(log.last ? { from: log.last.state } : {}) });
log.events = log.events.slice(0, 50);
log.last = { at, state };

const keep = new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const k of Object.keys(log.days)) if (k < keep) delete log.days[k];

writeFileSync(file, JSON.stringify(log) + "\n");
console.log(`${at} ${state}`);
