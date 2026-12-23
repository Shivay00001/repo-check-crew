# Honest run status — Night Shift, 23 Dec 2026
Continuous 6h unattended run: NOT achieved. Interruptions disclosed:
- Attempt 1: 22 Dec 10:48–12:58 IST, 14 cycles/56 checks, died silently
- Attempt 2: 22 Dec 20:17–23 Dec 00:01 IST, 4 cycles/16 checks, 3h24 gap
- Attempt 3: 23 Dec 02:45 IST, 1 cycle/4 checks, died
- Attempt 4/5: 23 Dec 05:51–12:28 IST, 18 cycles/72 checks (longest), gaps 09:28–10:27, 11:27–12:28, 3 failures cycle 18
- Attempt 6: 23 Dec 14:20 IST, 1 cycle/4 checks, died after cycle 1
Root pattern: background process killed between cycles (VM restarts), no watchdog after final restart. Checkpoint/resume itself works (pull-the-plug resume verified in logs). Time not faked.
