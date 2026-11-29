#!/usr/bin/env node
/*
 * One status check of meritnama.online, run by GitHub every 10 minutes
 * (.github/workflows/status.yml). Updates the JSON file given as the argument:
 *   last       the latest check: state (up | partial | down), and the site's own coarse status
 *   days       per Pakistan day, how many checks found it up, partly working or down (90 days)
 *   incidents  stretches of partly working or down, newest first (start, end, state), 50 kept
 * Runs on GitHub, so it records outages the home server cannot record itself.
 */
import { readFileSync, writeFileSync } from "node:fs";

const URL = process.env.STATUS_URL || "https://meritnama.online/api/status";
const file = process.argv[2] || "status.json";
const now = new Date();
const pkDay = (d) => new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10);

let data = { days: {}, incidents: [], last: null };
try { data = { ...data, ...JSON.parse(readFileSync(file, "utf8")) }; } catch { /* first run */ }

async function check() {
  try {
    const r = await fetch(URL, { signal: AbortSignal.timeout(20_000), headers: { "user-agent": "meritnama-status-check" } });
    let body = null;
    try { body = await r.json(); } catch { /* not JSON: a proxy error page */ }
    if (r.status === 200 && body?.status === "ok") return { state: "up", http: r.status, body };
    if ((r.status === 200 || r.status === 503) && body) return { state: "partial", http: r.status, body };
    return { state: "down", http: r.status, body: null };
  } catch {
    return { state: "down", http: null, body: null };
  }
}

// A single miss can be a blip: check again once before calling the site down.
let res = await check();
if (res.state === "down") { await new Promise((r) => setTimeout(r, 15_000)); res = await check(); }

const b = res.body ?? {};
data.last = {
  at: now.toISOString(), state: res.state, http: res.http,
  database: b.database ?? null, lastPull: b.lastPull ?? null, next: b.next ?? null, offer: b.offer ?? null,
};

const key = pkDay(now);
const day = data.days[key] ?? { up: 0, partial: 0, down: 0 };
day[res.state] += 1;
data.days[key] = day;
const keep = new Set(Array.from({ length: 90 }, (_, i) => pkDay(new Date(now.getTime() - i * 86_400_000))));
for (const k of Object.keys(data.days)) if (!keep.has(k)) delete data.days[k];

const open = data.incidents[0] && !data.incidents[0].end ? data.incidents[0] : null;
if (res.state === "up") {
  if (open) open.end = now.toISOString();
} else if (!open) {
  data.incidents.unshift({ start: now.toISOString(), end: null, state: res.state });
} else if (res.state === "down") {
  open.state = "down"; // the worse of the two
}
data.incidents = data.incidents.slice(0, 50);
data.updatedAt = now.toISOString();

writeFileSync(file, JSON.stringify(data, null, 1) + "\n");
console.log(`${now.toISOString()} ${res.state} (${res.http ?? "no answer"})`);
