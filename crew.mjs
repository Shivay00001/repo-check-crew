// Repo Check Crew — Night Shift entry.
// Two agents on Omega: Link Scout checks public pages/repos for dead links,
// Report Writer keeps the morning report + checkpoint so a crash resumes clean.
import { execFile } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const OMEGA = join(here, "..", "tools", "omega-npm", "node_modules", ".bin", "omega");
const LOG_JSONL = join(here, "run-log.jsonl");
const LOG_MD = join(here, "RUN-LOG.md");
const CHECKPOINT = join(here, "checkpoint.json");
const REPORT = join(here, "morning-report.md");
const CYCLE_MS = 10 * 60 * 1000;
const RUN_MS = 6.25 * 60 * 60 * 1000;

const TARGETS = [
  "https://visionquantech.com/",
  "https://visionquantech.com/apps",
  "https://apps.visionquantech.com/",
  "https://github.com/Shivay00001/reverse-otp",
  "https://www.wemakedevs.org/hackathons/nightshift",
  "https://www.wemakedevs.org/hackathons/nightshift/rules",
  "https://docs.futureagi.com/docs/omega",
  "https://github.com/tirioncode/tirion",
  "https://sonarcloud.io/",
  "https://visionquantech.com/blog/",
  "https://directory.visionquantech.com/",
  "https://demo.visionquantech.com/nidhi-realtors/",
];

const ist = (d = new Date()) =>
  d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: false }) + " IST";

function loadCheckpoint() {
  if (existsSync(CHECKPOINT)) {
    try {
      const c = JSON.parse(readFileSync(CHECKPOINT, "utf8"));
      c.resumed = (c.resumed || 0) + 1;
      return c;
    } catch { /* fall through to fresh state */ }
  }
  return { started_at: new Date().toISOString(), cycle: 0, checks: 0, failures: 0, resumed: 0 };
}

function omegaStep(agent, input) {
  return new Promise((resolve) => {
    execFile(OMEGA, ["run", "--spec", join(here, "omega.agent.json"), "--input", `[${agent}] ${input}`],
      { timeout: 120000 }, (err, stdout) => resolve(err ? `omega-error: ${err.message}` : stdout.trim().split("\n")[0]));
  });
}

async function checkUrl(url) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "RepoCheckCrew/1.0 (Night Shift)" } });
    return { url, status: res.status, ms: Date.now() - t0, ok: res.status < 400 };
  } catch (e) {
    return { url, status: 0, ms: Date.now() - t0, ok: false, error: String(e.cause?.code || e.message) };
  }
}

const state = loadCheckpoint();
const startMs = Date.parse(state.started_at);
appendFileSync(LOG_MD, `\n## Crew ${state.cycle === 0 ? "clocked in" : "resumed after restart"} — ${ist()}\n`);

while (Date.now() - startMs < RUN_MS) {
  state.cycle += 1;
  const cycleStart = new Date();
  // Agent 1 — Link Scout: rotate through targets, 4 per cycle.
  const batch = [0, 1, 2, 3].map((i) => TARGETS[(state.cycle * 4 + i) % TARGETS.length]);
  const scoutNote = await omegaStep("Link Scout", `Cycle ${state.cycle}: checking ${batch.length} links for dead pages.`);
  const results = [];
  for (const url of batch) results.push(await checkUrl(url));
  const bad = results.filter((r) => !r.ok);
  state.checks += results.length;
  state.failures += bad.length;
  state.last_cycle_at = cycleStart.toISOString();

  // Agent 2 — Report Writer: checkpoint + morning report, crash-safe.
  const writerNote = await omegaStep("Report Writer", `Cycle ${state.cycle}: ${results.length} checked, ${bad.length} failing. Updating morning report.`);
  writeFileSync(CHECKPOINT, JSON.stringify(state, null, 2));
  const entry = { cycle: state.cycle, at: cycleStart.toISOString(), at_ist: ist(cycleStart), elapsed_min: Math.round((Date.now() - startMs) / 60000), results, scout: scoutNote, writer: writerNote };
  appendFileSync(LOG_JSONL, JSON.stringify(entry) + "\n");
  appendFileSync(LOG_MD, `- Cycle ${state.cycle} · ${ist(cycleStart)} · elapsed ${entry.elapsed_min}m · ` +
    results.map((r) => `${new URL(r.url).hostname}${new URL(r.url).pathname} → ${r.status || r.error} (${r.ms}ms)`).join(" · ") + "\n");
  writeFileSync(REPORT, `# Morning Report — Repo Check Crew\n\n` +
    `- Shift started: ${ist(new Date(startMs))}\n- Last cycle: ${state.cycle} at ${ist(cycleStart)} (elapsed ${entry.elapsed_min} min)\n` +
    `- Links checked so far: ${state.checks} · failing: ${state.failures}\n- Restarts survived: ${state.resumed}\n\n` +
    (bad.length ? `## Needs your attention\n${bad.map((r) => `- ${r.url} → ${r.status || r.error}`).join("\n")}\n` : `## Needs your attention\n- Nothing broken in the last cycle. Sleep well.\n`));

  const wait = CYCLE_MS - (Date.now() - cycleStart.getTime());
  if (wait > 0 && Date.now() - startMs + wait < RUN_MS + CYCLE_MS) {
    await new Promise((r) => setTimeout(r, wait));
  }
}
appendFileSync(LOG_MD, `\n## Shift complete — ${ist()} · ${state.cycle} cycles · ${state.checks} checks · ${state.failures} failures\n`);
console.log("shift complete", state);
