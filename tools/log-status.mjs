// Adds one check of one way in to the status log (run by .github/workflows/status-log.yml every
// 15 minutes). For each way in the log keeps daily counts for 90 days and the last 50 changes.
//   node tools/log-status.mjs <path to log.json> <public|private> <health URL>
// The private URL is a Tailscale address; it comes from a repository secret and is never written
// to the log.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const [file, id, url] = process.argv.slice(2);
if (!file || !["public", "private"].includes(id) || !url) {
  console.error("Usage: node tools/log-status.mjs <log.json> <public|private> <health URL>");
  process.exit(1);
}

async function check() {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    if (body.status === "ok") return "up";
    if (body.status === "degraded") return "slow";
    return "down";
  } catch {
    return "down";
  }
}

const log = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
// Older logs held one service (the public address) at the top level.
if (!log.services) {
  log.services = log.days ? { public: { days: log.days, events: log.events ?? [], last: log.last } } : {};
  delete log.days; delete log.events; delete log.last;
}
const svc = (log.services[id] ??= {});
svc.days ??= {};
svc.events ??= [];

const now = new Date(), at = now.toISOString(), day = at.slice(0, 10);
const state = await check();

const d = (svc.days[day] ??= { checks: 0, up: 0, slow: 0 });
d.checks += 1;
if (state === "up") d.up += 1;
if (state === "slow") d.slow += 1;

if (svc.last?.state !== state) svc.events.unshift({ at, state, ...(svc.last ? { from: svc.last.state } : {}) });
svc.events = svc.events.slice(0, 50);
svc.last = { at, state };

const keep = new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const k of Object.keys(svc.days)) if (k < keep) delete svc.days[k];

writeFileSync(file, JSON.stringify(log) + "\n");
console.log(`${id}: ${state}`);
