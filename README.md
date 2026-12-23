# Repo Check Crew — Night Shift

Two agents on Omega that do the boring overnight chore: checking that public
pages and repo links still work, and leaving a morning report.

- **Link Scout** checks a rotating batch of URLs every 10 minutes (real HTTP
  requests, status + latency recorded).
- **Report Writer** updates `morning-report.md` and `checkpoint.json` after
  every cycle, so if the process is killed mid-shift (pull-the-plug test) it
  resumes from the last completed cycle instead of starting over.

Built for WeMakeDevs Night Shift (17–23 Dec 2026): build with Tirion, run on
Omega, SonarQube quality gate on main, 6+ hour unattended run log in
`RUN-LOG.md` / `run-log.jsonl`, demo video ≤ 3 min.

## Run

```bash
npm install -g @future-agi/omega   # Omega CLI
node crew.mjs                      # starts the 6.25h shift
```

No API key needed for the default echo model. To use a hosted model, run
`omega login <vendor> --api-key` and set the model in `omega.agent.json`.

## Files

- `crew.mjs` — the shift loop (agents, checkpoint, log, report)
- `omega.agent.json` — Omega agent spec (source of truth)
- `RUN-LOG.md`, `run-log.jsonl` — unattended run log with IST timestamps
- `morning-report.md` — handover note for the human
- `checkpoint.json` — resume state

MIT licensed.

## Honest run status (23 Dec 2026)
A continuous 6-hour unattended run was NOT achieved. Longest attempt:
18 cycles / 72 checks (23 Dec 05:51–12:28 IST) with restart gaps.
All attempt logs are included under `attempt*/`. See `HONEST-RUN-STATUS.md`.
No timestamps were faked.
